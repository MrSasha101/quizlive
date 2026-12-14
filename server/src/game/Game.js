// Модель однієї ігрової сесії — скінченний автомат станів:
//
//   LOBBY ──start──▶ QUESTION ──(усі відповіли | час вийшов)──▶ REVEAL
//                       ▲                                         │ next
//                       └──────────── next ◀── LEADERBOARD ◀──────┘
//   LEADERBOARD ──next (питань більше немає)──▶ FINISHED
//
// Клас не знає про Socket.IO: про всі зміни він повідомляє через колбек
// notify(event, payload, target), де target — 'host', 'players', 'all'
// або id конкретного гравця. Це дає змогу тестувати логіку без мережі.
import { scoreAnswer } from './scoring.js';

export const STATES = Object.freeze({
  LOBBY: 'LOBBY',
  QUESTION: 'QUESTION',
  REVEAL: 'REVEAL',
  LEADERBOARD: 'LEADERBOARD',
  FINISHED: 'FINISHED',
});

export const MAX_PLAYERS = 100;
export const NICK_MIN = 2;
export const NICK_MAX = 20;

export class GameError extends Error {}

export class Game {
  constructor({ pin, quiz, hostId, notify = () => {}, now = () => Date.now(), timers = { setTimeout, clearTimeout } }) {
    this.pin = pin;
    this.quiz = quiz;
    this.hostId = hostId;
    this.notify = notify;
    this.now = now;
    this.timers = timers;

    this.state = STATES.LOBBY;
    this.players = new Map(); // playerId -> { id, nickname, score, streak, connected, answers: [] }
    this.questionIndex = -1;
    this.questionStartedAt = 0;
    this.currentAnswers = new Map(); // playerId -> { option, timeSec }
    this.timer = null;
    this.startedAt = null;
    this.finishedAt = null;
    this.lastReveal = null; // дані останнього показу відповіді (для відновлення екрана ведучого)
    this.lastActivity = now();
  }

  touch() {
    this.lastActivity = this.now();
  }

  get currentQuestion() {
    return this.quiz.questions[this.questionIndex] || null;
  }

  get isLastQuestion() {
    return this.questionIndex >= this.quiz.questions.length - 1;
  }

  // ---------- Гравці ----------
  addPlayer(id, rawNickname) {
    if (this.state !== STATES.LOBBY) throw new GameError('Гра вже розпочалася');
    if (this.players.size >= MAX_PLAYERS) throw new GameError('Досягнуто максимальної кількості гравців');
    const nickname = String(rawNickname || '').trim();
    if (nickname.length < NICK_MIN || nickname.length > NICK_MAX) {
      throw new GameError(`Нікнейм має містити від ${NICK_MIN} до ${NICK_MAX} символів`);
    }
    const lower = nickname.toLowerCase();
    for (const p of this.players.values()) {
      if (p.nickname.toLowerCase() === lower) throw new GameError('Такий нікнейм уже зайнятий');
    }
    const player = { id, nickname, score: 0, streak: 0, connected: true, answers: [] };
    this.players.set(id, player);
    this.notify('lobby:players', this.publicPlayers(), 'host');
    return player;
  }

  removePlayer(id) {
    const removed = this.players.delete(id);
    if (!removed) return false;
    this.currentAnswers.delete(id);
    this.notify('lobby:players', this.publicPlayers(), 'host');
    // Якщо вилучили останнього гравця, який ще не відповів, — питання закривається одразу.
    if (this.state === STATES.QUESTION) this.checkAllAnswered();
    return true;
  }

  setConnected(id, connected) {
    const p = this.players.get(id);
    if (!p) return;
    p.connected = connected;
    this.notify('lobby:players', this.publicPlayers(), 'host');
    // Якщо відключився останній гравець, що ще не відповів, — питання закривається раніше.
    if (this.state === STATES.QUESTION) this.checkAllAnswered();
  }

  publicPlayers() {
    return [...this.players.values()].map(({ id, nickname, score, connected }) => ({ id, nickname, score, connected }));
  }

  // ---------- Перебіг гри ----------
  start() {
    if (this.state !== STATES.LOBBY) throw new GameError('Гру вже розпочато');
    if (this.players.size === 0) throw new GameError('Потрібен хоча б один гравець');
    if (!this.quiz.questions.length) throw new GameError('У вікторині немає питань');
    this.startedAt = new Date(this.now()).toISOString();
    this.nextQuestion();
  }

  // Універсальна дія ведучого «далі»: залежить від поточного стану.
  next() {
    switch (this.state) {
      case STATES.QUESTION:
        return this.endQuestion();
      case STATES.REVEAL:
        return this.showLeaderboard();
      case STATES.LEADERBOARD:
        return this.isLastQuestion ? this.finish() : this.nextQuestion();
      default:
        throw new GameError(`Дія недоступна у стані ${this.state}`);
    }
  }

  nextQuestion() {
    this.questionIndex += 1;
    this.currentAnswers.clear();
    this.state = STATES.QUESTION;
    this.questionStartedAt = this.now();
    const q = this.currentQuestion;

    const payload = {
      index: this.questionIndex,
      total: this.quiz.questions.length,
      text: q.text,
      options: q.options.map((o) => o.text),
      timeLimit: q.timeLimit,
      multiplier: q.multiplier || 1,
      imageUrl: q.imageUrl || null,
    };
    this.notify('question:start', payload, 'all');

    this.timers.clearTimeout(this.timer);
    this.timer = this.timers.setTimeout(() => this.endQuestion(), q.timeLimit * 1000);
  }

  submitAnswer(playerId, option) {
    if (this.state !== STATES.QUESTION) throw new GameError('Зараз не можна відповідати');
    const player = this.players.get(playerId);
    if (!player) throw new GameError('Гравця не знайдено');
    if (this.currentAnswers.has(playerId)) throw new GameError('Відповідь уже надіслано');
    const q = this.currentQuestion;
    if (!Number.isInteger(option) || option < 0 || option >= q.options.length) {
      throw new GameError('Некоректний варіант відповіді');
    }
    const timeSec = Math.min((this.now() - this.questionStartedAt) / 1000, q.timeLimit);
    this.currentAnswers.set(playerId, { option, timeSec });

    this.notify('question:answers-count', { count: this.currentAnswers.size, total: this.connectedCount() }, 'host');
    this.checkAllAnswered();
    return { accepted: true };
  }

  connectedCount() {
    let n = 0;
    for (const p of this.players.values()) if (p.connected) n++;
    return n;
  }

  checkAllAnswered() {
    let pending = 0;
    for (const p of this.players.values()) {
      if (p.connected && !this.currentAnswers.has(p.id)) pending++;
    }
    if (pending === 0 && this.currentAnswers.size > 0) this.endQuestion();
  }

  endQuestion() {
    if (this.state !== STATES.QUESTION) return;
    this.timers.clearTimeout(this.timer);
    this.timer = null;
    this.state = STATES.REVEAL;

    const q = this.currentQuestion;
    const correctSet = new Set(q.options.map((o, i) => (o.correct ? i : -1)).filter((i) => i >= 0));
    const distribution = q.options.map(() => 0);
    const results = new Map();

    for (const player of this.players.values()) {
      const answer = this.currentAnswers.get(player.id);
      if (answer) distribution[answer.option] += 1;
      const correct = Boolean(answer && correctSet.has(answer.option));
      const result = scoreAnswer({
        correct,
        timeSec: answer ? answer.timeSec : q.timeLimit,
        limitSec: q.timeLimit,
        multiplier: q.multiplier || 1,
        prevStreak: player.streak,
      });
      player.score += result.total;
      player.streak = result.streak;
      player.answers.push({
        question: this.questionIndex,
        option: answer ? answer.option : null,
        correct,
        timeSec: answer ? Number(answer.timeSec.toFixed(2)) : null,
        points: result.total,
      });
      results.set(player.id, { correct, answered: Boolean(answer), ...result });
    }

    // Після підрахунку кожен гравець отримує свій результат і місце в рейтингу.
    const ranking = this.ranking();
    for (const r of ranking) {
      const res = results.get(r.id);
      this.notify('answer:result', {
        correct: res.correct,
        answered: res.answered,
        points: res.points,
        bonus: res.bonus,
        streak: res.streak,
        score: r.score,
        rank: r.rank,
        totalPlayers: ranking.length,
      }, r.id);
    }

    this.lastReveal = {
      index: this.questionIndex,
      correct: [...correctSet],
      distribution,
      explanation: q.explanation || null,
    };
    this.notify('question:reveal', this.lastReveal, 'host');
  }

  showLeaderboard() {
    this.state = STATES.LEADERBOARD;
    this.notify('leaderboard', { ranking: this.ranking().slice(0, 10), isLast: this.isLastQuestion }, 'host');
  }

  finish() {
    this.timers.clearTimeout(this.timer);
    this.state = STATES.FINISHED;
    this.finishedAt = new Date(this.now()).toISOString();
    const ranking = this.ranking();
    this.notify('game:finished', { ranking }, 'all');
    return this.summary();
  }

  // Рейтинг: за спаданням балів; при рівності вище той, у кого більше правильних
  // відповідей, далі — менший сумарний час правильних відповідей.
  ranking() {
    const rows = [...this.players.values()].map((p) => {
      const correctAnswers = p.answers.filter((a) => a.correct);
      return {
        id: p.id,
        nickname: p.nickname,
        score: p.score,
        correctCount: correctAnswers.length,
        totalTime: correctAnswers.reduce((s, a) => s + (a.timeSec || 0), 0),
      };
    });
    rows.sort((a, b) => b.score - a.score || b.correctCount - a.correctCount || a.totalTime - b.totalTime);
    return rows.map((r, i) => ({ rank: i + 1, ...r, totalTime: Number(r.totalTime.toFixed(2)) }));
  }

  // Підсумок для збереження в БД (історія ігор).
  summary() {
    const ranking = this.ranking();
    const questions = this.quiz.questions.map((q, qi) => {
      const answers = [...this.players.values()].map((p) => p.answers.find((a) => a.question === qi)).filter(Boolean);
      const answered = answers.filter((a) => a.option !== null);
      const correct = answers.filter((a) => a.correct).length;
      return {
        text: q.text,
        correctRate: answers.length ? Number((correct / answers.length).toFixed(3)) : 0,
        avgTime: answered.length ? Number((answered.reduce((s, a) => s + a.timeSec, 0) / answered.length).toFixed(2)) : null,
      };
    });
    return {
      pin: this.pin,
      quizId: this.quiz.id,
      quizTitle: this.quiz.title,
      hostId: this.hostId,
      startedAt: this.startedAt,
      finishedAt: this.finishedAt,
      playersCount: this.players.size,
      ranking,
      questions,
    };
  }

  // Знімок стану — для відновлення клієнта після перепідключення.
  snapshot(forPlayerId = null) {
    const base = {
      pin: this.pin,
      state: this.state,
      quizTitle: this.quiz.title,
      questionIndex: this.questionIndex,
      totalQuestions: this.quiz.questions.length,
    };
    if (forPlayerId) {
      const p = this.players.get(forPlayerId);
      base.me = p ? { nickname: p.nickname, score: p.score, streak: p.streak } : null;
      base.answered = this.currentAnswers.has(forPlayerId);
    } else {
      // Для ведучого — усе, що потрібно, щоб відновити екран у будь-якому стані.
      base.players = this.publicPlayers();
      base.answersCount = this.currentAnswers.size;
      base.isLast = this.isLastQuestion;
      if (this.state === STATES.REVEAL) base.reveal = this.lastReveal;
      if (this.state === STATES.LEADERBOARD) base.ranking = this.ranking().slice(0, 10);
    }
    if (this.state === STATES.FINISHED) base.ranking = this.ranking();
    if (this.state === STATES.QUESTION || (this.state === STATES.REVEAL && !forPlayerId)) {
      const q = this.currentQuestion;
      base.question = {
        index: this.questionIndex,
        total: this.quiz.questions.length,
        text: q.text,
        options: q.options.map((o) => o.text),
        timeLimit: q.timeLimit,
        multiplier: q.multiplier || 1,
        remaining: Math.max(0, q.timeLimit - (this.now() - this.questionStartedAt) / 1000),
      };
    }
    return base;
  }

  dispose() {
    this.timers.clearTimeout(this.timer);
    this.timer = null;
  }
}
