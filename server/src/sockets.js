// Обробка подій Socket.IO: зв'язок ведучого й гравців з ігровими сесіями.
//
// Кімнати Socket.IO:
//   game:<pin>            — усі учасники гри (ведучий + гравці)
//   host:<pin>            — ведучий
//   players:<pin>         — усі гравці
//   player:<pin>:<id>     — конкретний гравець (усі його вкладки)
import crypto from 'node:crypto';
import { GameError } from './game/Game.js';
import { verifyToken } from './middleware/auth.js';

export function createNotifyFactory(io) {
  return (pin) => (event, payload, target) => {
    let room;
    if (target === 'host') room = `host:${pin}`;
    else if (target === 'players') room = `players:${pin}`;
    else if (target === 'all') room = `game:${pin}`;
    else room = `player:${pin}:${target}`;
    io.to(room).emit(event, payload);
  };
}

// Обгортка, що перетворює виняток на відповідь { error } для колбека (ack).
const handle = (fn) => async (data, ack = () => {}) => {
  try {
    ack({ ok: true, ...(await fn(data || {})) });
  } catch (err) {
    ack({ ok: false, error: err instanceof GameError ? err.message : 'Внутрішня помилка сервера' });
    if (!(err instanceof GameError)) console.error(err);
  }
};

export function registerSockets(io, { db, manager }) {
  io.on('connection', (socket) => {
    const session = { role: null, pin: null, playerId: null, userId: null };

    // ---------------- Ведучий ----------------
    const requireHost = () => {
      if (session.role !== 'host') throw new GameError('Дія доступна лише ведучому');
      return manager.require(session.pin);
    };

    socket.on('host:create', handle(({ token, quizId }) => {
      const auth = verifyToken(token);
      if (!auth) throw new GameError('Потрібна авторизація');
      const quiz = db.findOne('quizzes', (q) => q.id === quizId && q.ownerId === auth.sub);
      if (!quiz) throw new GameError('Вікторину не знайдено');
      const game = manager.create(quiz, auth.sub);
      Object.assign(session, { role: 'host', pin: game.pin, userId: auth.sub });
      socket.join([`game:${game.pin}`, `host:${game.pin}`]);
      return { pin: game.pin, snapshot: game.snapshot() };
    }));

    socket.on('host:reconnect', handle(({ token, pin }) => {
      const auth = verifyToken(token);
      const game = manager.require(pin);
      if (!auth || game.hostId !== auth.sub) throw new GameError('Немає доступу до цієї гри');
      game.touch();
      Object.assign(session, { role: 'host', pin: game.pin, userId: auth.sub });
      socket.join([`game:${game.pin}`, `host:${game.pin}`]);
      return { snapshot: game.snapshot() };
    }));

    socket.on('host:start', handle(() => {
      const game = requireHost();
      game.touch();
      game.start();
      return {};
    }));

    socket.on('host:next', handle(() => {
      manager.advance(session.pin);
      return {};
    }));

    socket.on('host:kick', handle(({ playerId }) => {
      const game = requireHost();
      if (game.removePlayer(playerId)) {
        io.to(`player:${game.pin}:${playerId}`).emit('player:kicked');
        io.in(`player:${game.pin}:${playerId}`).socketsLeave([`game:${game.pin}`, `players:${game.pin}`]);
      }
      return {};
    }));

    socket.on('host:close', handle(() => {
      const game = requireHost();
      io.to(`game:${game.pin}`).emit('game:closed');
      manager.close(game.pin);
      return {};
    }));

    // ---------------- Гравець ----------------
    socket.on('player:join', handle(({ pin, nickname }) => {
      const game = manager.require(pin);
      const playerId = crypto.randomUUID();
      const player = game.addPlayer(playerId, nickname);
      game.touch();
      Object.assign(session, { role: 'player', pin: game.pin, playerId });
      socket.join([`game:${game.pin}`, `players:${game.pin}`, `player:${game.pin}:${playerId}`]);
      return { playerId, nickname: player.nickname, snapshot: game.snapshot(playerId) };
    }));

    socket.on('player:rejoin', handle(({ pin, playerId }) => {
      const game = manager.require(pin);
      if (!game.players.has(playerId)) throw new GameError('Сесію гравця не знайдено');
      Object.assign(session, { role: 'player', pin: game.pin, playerId });
      socket.join([`game:${game.pin}`, `players:${game.pin}`, `player:${game.pin}:${playerId}`]);
      game.setConnected(playerId, true);
      return { snapshot: game.snapshot(playerId) };
    }));

    socket.on('player:answer', handle(({ option }) => {
      if (session.role !== 'player') throw new GameError('Ви не є учасником гри');
      const game = manager.require(session.pin);
      game.touch();
      return game.submitAnswer(session.playerId, option);
    }));

    socket.on('disconnect', () => {
      if (session.role === 'player') {
        const game = manager.get(session.pin);
        // Гравець може мати кілька вкладок — вважаємо його відключеним, лише якщо не лишилось жодної.
        const room = io.sockets.adapter.rooms.get(`player:${session.pin}:${session.playerId}`);
        if (game && !room?.size) game.setConnected(session.playerId, false);
      }
    });
  });
}
