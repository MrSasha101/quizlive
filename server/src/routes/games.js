// Маршрути історії проведених ігор і перевірки PIN-коду.
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';

export function gamesRouter(db, manager) {
  const r = Router();

  // Публічна перевірка: чи існує гра з таким PIN і чи можна до неї приєднатися.
  r.get('/check/:pin', (req, res) => {
    const game = manager.get(req.params.pin);
    if (!game) return res.status(404).json({ error: 'Гру з таким PIN-кодом не знайдено' });
    res.json({ pin: game.pin, title: game.quiz.title, joinable: game.state === 'LOBBY' });
  });

  r.get('/', requireAuth, (req, res) => {
    const list = db
      .find('games', (g) => g.hostId === req.userId)
      .sort((a, b) => b.finishedAt.localeCompare(a.finishedAt))
      .map(({ id, quizTitle, finishedAt, playersCount, ranking, questions }) => ({
        id,
        quizTitle,
        finishedAt,
        playersCount,
        winner: ranking[0]?.nickname || null,
        avgCorrectRate: questions.length
          ? Number((questions.reduce((s, q) => s + q.correctRate, 0) / questions.length).toFixed(3))
          : 0,
      }));
    res.json({ games: list });
  });

  r.get('/:id', requireAuth, (req, res) => {
    const game = db.findOne('games', (g) => g.id === req.params.id && g.hostId === req.userId);
    if (!game) return res.status(404).json({ error: 'Гру не знайдено' });
    res.json({ game });
  });

  r.get('/:id/export.csv', requireAuth, (req, res) => {
    const game = db.findOne('games', (g) => g.id === req.params.id && g.hostId === req.userId);
    if (!game) return res.status(404).json({ error: 'Гру не знайдено' });
    const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;
    const lines = [
      ['Місце', 'Нікнейм', 'Бали', 'Правильних відповідей', 'Час правильних відповідей, с'].map(esc).join(';'),
      ...game.ranking.map((p) => [p.rank, p.nickname, p.score, p.correctCount, p.totalTime].map(esc).join(';')),
    ];
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="results-${game.pin}.csv"`);
    res.send('﻿' + lines.join('\r\n'));
  });

  r.delete('/:id', requireAuth, (req, res) => {
    const game = db.findOne('games', (g) => g.id === req.params.id && g.hostId === req.userId);
    if (!game) return res.status(404).json({ error: 'Гру не знайдено' });
    db.remove('games', game.id);
    res.status(204).end();
  });

  return r;
}
