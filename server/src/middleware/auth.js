// Автентифікація ведучих за допомогою JWT (JSON Web Token).
import jwt from 'jsonwebtoken';

export const JWT_SECRET = process.env.JWT_SECRET || 'quizlive-dev-secret-change-me';
const TOKEN_TTL = '7d';

export function signToken(user) {
  return jwt.sign({ sub: user.id, name: user.name }, JWT_SECRET, { expiresIn: TOKEN_TTL });
}

export function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
}

// Express-middleware: пропускає запит лише з дійсним токеном у заголовку Authorization.
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const payload = token && verifyToken(token);
  if (!payload) return res.status(401).json({ error: 'Потрібна авторизація' });
  req.userId = payload.sub;
  next();
}
