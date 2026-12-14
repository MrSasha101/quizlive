// CRUD-маршрути для вікторин поточного ведучого.
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validateQuiz } from '../validation.js';

const summary = (q) => ({
  id: q.id,
  title: q.title,
  description: q.description,
  questionsCount: q.questions.length,
  createdAt: q.createdAt,
  updatedAt: q.updatedAt,
});

export function quizzesRouter(db) {
  const r = Router();
  r.use(requireAuth);

  const own = (req) => db.findOne('quizzes', (q) => q.id === req.params.id && q.ownerId === req.userId);

  r.get('/', (req, res) => {
    const search = String(req.query.search || '').trim().toLowerCase();
    let list = db.find('quizzes', (q) => q.ownerId === req.userId);
    if (search) list = list.filter((q) => q.title.toLowerCase().includes(search));
    list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    res.json({ quizzes: list.map(summary) });
  });

  r.get('/:id', (req, res) => {
    const quiz = own(req);
    if (!quiz) return res.status(404).json({ error: 'Вікторину не знайдено' });
    res.json({ quiz });
  });

  r.post('/', (req, res) => {
    const { value, errors } = validateQuiz(req.body);
    if (errors.length) return res.status(400).json({ error: errors[0], errors });
    const quiz = db.insert('quizzes', { ...value, ownerId: req.userId });
    res.status(201).json({ quiz });
  });

  r.put('/:id', (req, res) => {
    if (!own(req)) return res.status(404).json({ error: 'Вікторину не знайдено' });
    const { value, errors } = validateQuiz(req.body);
    if (errors.length) return res.status(400).json({ error: errors[0], errors });
    res.json({ quiz: db.update('quizzes', req.params.id, value) });
  });

  r.post('/:id/duplicate', (req, res) => {
    const quiz = own(req);
    if (!quiz) return res.status(404).json({ error: 'Вікторину не знайдено' });
    const { title, description, questions } = quiz;
    const copy = db.insert('quizzes', {
      title: `${title} (копія)`.slice(0, 120),
      description,
      questions: structuredClone(questions),
      ownerId: req.userId,
    });
    res.status(201).json({ quiz: copy });
  });

  r.delete('/:id', (req, res) => {
    if (!own(req)) return res.status(404).json({ error: 'Вікторину не знайдено' });
    db.remove('quizzes', req.params.id);
    res.status(204).end();
  });

  return r;
}
