// Маршрути реєстрації та входу ведучих.
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { signToken, requireAuth } from '../middleware/auth.js';
import { validateCredentials } from '../validation.js';

const publicUser = ({ id, name, email, createdAt }) => ({ id, name, email, createdAt });

export function authRouter(db) {
  const r = Router();

  r.post('/register', async (req, res) => {
    const { value, errors } = validateCredentials(req.body || {}, { requireName: true });
    if (errors.length) return res.status(400).json({ error: errors[0], errors });
    if (db.findOne('users', (u) => u.email === value.email)) {
      return res.status(409).json({ error: 'Користувач з такою адресою вже існує' });
    }
    const passwordHash = await bcrypt.hash(value.password, 10);
    const user = db.insert('users', { name: value.name, email: value.email, passwordHash });
    res.status(201).json({ token: signToken(user), user: publicUser(user) });
  });

  r.post('/login', async (req, res) => {
    const { value, errors } = validateCredentials(req.body || {});
    if (errors.length) return res.status(400).json({ error: errors[0], errors });
    const user = db.findOne('users', (u) => u.email === value.email);
    if (!user || !(await bcrypt.compare(value.password, user.passwordHash))) {
      return res.status(401).json({ error: 'Невірна адреса або пароль' });
    }
    res.json({ token: signToken(user), user: publicUser(user) });
  });

  r.get('/me', requireAuth, (req, res) => {
    const user = db.findOne('users', (u) => u.id === req.userId);
    if (!user) return res.status(404).json({ error: 'Користувача не знайдено' });
    res.json({ user: publicUser(user) });
  });

  return r;
}
