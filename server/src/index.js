// Точка входу серверної частини QuizLive.
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { Server } from 'socket.io';

import { JsonDB } from './storage/db.js';
import { GameManager } from './game/GameManager.js';
import { authRouter } from './routes/auth.js';
import { quizzesRouter } from './routes/quizzes.js';
import { gamesRouter } from './routes/games.js';
import { registerSockets, createNotifyFactory } from './sockets.js';
import { seed, DEMO_EMAIL, DEMO_PASSWORD } from './seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, '..', 'data', 'db.json');
const CLIENT_DIST = path.join(__dirname, '..', '..', 'client', 'dist');
const FINISHED_GAME_TTL_MS = 15 * 60 * 1000; // завершена гра зберігається в пам'яті 15 хв

export function createApp({ dataFile = DATA_FILE } = {}) {
  const db = new JsonDB(dataFile);
  if (seed(db)) console.log(`Створено демо-акаунт: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);

  const app = express();
  const server = http.createServer(app);
  const io = new Server(server, { cors: { origin: '*' } });

  const manager = new GameManager({
    notifyFactory: createNotifyFactory(io),
    onFinish: (summary) => {
      db.insert('games', summary);
      setTimeout(() => manager.close(summary.pin), FINISHED_GAME_TTL_MS).unref();
    },
  });

  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => res.json({ status: 'ok', activeGames: manager.activeCount() }));
  app.use('/api/auth', authRouter(db));
  app.use('/api/quizzes', quizzesRouter(db));
  app.use('/api/games', gamesRouter(db, manager));
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Маршрут не знайдено' }));

  // У продакшн-режимі сервер віддає зібраний фронтенд (SPA).
  if (fs.existsSync(CLIENT_DIST)) {
    app.use(express.static(CLIENT_DIST));
    app.get('*', (_req, res) => res.sendFile(path.join(CLIENT_DIST, 'index.html')));
  }

  // Обробник непередбачених помилок
  app.use((err, _req, res, _next) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Некоректний JSON' });
    console.error(err);
    res.status(500).json({ error: 'Внутрішня помилка сервера' });
  });

  registerSockets(io, { db, manager });
  // Раз на 10 хвилин прибираємо покинуті ігри з пам'яті сервера.
  setInterval(() => manager.cleanup(), 10 * 60 * 1000).unref();
  return { app, server, io, db, manager };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { server } = createApp();
  server.listen(PORT, () => console.log(`QuizLive працює на http://localhost:${PORT}`));
}
