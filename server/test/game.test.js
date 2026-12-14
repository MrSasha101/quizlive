import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game, STATES, GameError } from '../src/game/Game.js';
import { generatePin } from '../src/game/pin.js';
import { validateQuiz } from '../src/validation.js';

const quiz = {
  id: 'q1',
  title: 'Тест',
  questions: [
    { text: '2+2', timeLimit: 10, multiplier: 1, options: [{ text: '3' }, { text: '4', correct: true }] },
    { text: '3+3', timeLimit: 10, multiplier: 2, options: [{ text: '6', correct: true }, { text: '7' }] },
  ],
};

// Керований годинник і таймери для детермінованих тестів.
function makeGame() {
  let clock = 0;
  const events = [];
  const pending = [];
  const game = new Game({
    pin: '123456',
    quiz,
    hostId: 'h',
    notify: (event, payload, target) => events.push({ event, payload, target }),
    now: () => clock,
    timers: {
      setTimeout: (fn, ms) => { const t = { fn, at: clock + ms }; pending.push(t); return t; },
      clearTimeout: (t) => { const i = pending.indexOf(t); if (i >= 0) pending.splice(i, 1); },
    },
  });
  return {
    game,
    events,
    tick: (ms) => {
      clock += ms;
      for (const t of [...pending]) if (t.at <= clock) { pending.splice(pending.indexOf(t), 1); t.fn(); }
    },
  };
}

test('повний цикл гри проходить усі стани', () => {
  const { game, tick } = makeGame();
  game.addPlayer('a', 'Аня');
  game.addPlayer('b', 'Богдан');
  assert.equal(game.state, STATES.LOBBY);

  game.start();
  assert.equal(game.state, STATES.QUESTION);
  tick(2000);
  game.submitAnswer('a', 1); // правильно за 2 с
  tick(3000);
  game.submitAnswer('b', 0); // неправильно → усі відповіли
  assert.equal(game.state, STATES.REVEAL);
  assert.equal(game.players.get('a').score, 900);
  assert.equal(game.players.get('b').score, 0);

  game.next();
  assert.equal(game.state, STATES.LEADERBOARD);
  game.next();
  assert.equal(game.state, STATES.QUESTION);
  tick(10000); // час вийшов, ніхто не відповів
  assert.equal(game.state, STATES.REVEAL);

  game.next();
  const summary = game.next();
  assert.equal(game.state, STATES.FINISHED);
  assert.equal(summary.ranking[0].nickname, 'Аня');
  assert.equal(summary.questions[0].correctRate, 0.5);
});

test('бонус за серію та подвійні бали', () => {
  const { game, tick } = makeGame();
  game.addPlayer('a', 'Аня');
  game.start();
  game.submitAnswer('a', 1); // 1000
  game.next(); game.next();
  tick(0);
  game.submitAnswer('a', 0); // 1000*2 + бонус 100
  assert.equal(game.players.get('a').score, 1000 + 2100);
});

test('нікнейми мають бути унікальними та коректної довжини', () => {
  const { game } = makeGame();
  game.addPlayer('a', 'Олег');
  assert.throws(() => game.addPlayer('b', 'олег'), GameError);
  assert.throws(() => game.addPlayer('c', 'x'), GameError);
});

test('не можна приєднатися після старту і відповісти двічі', () => {
  const { game } = makeGame();
  game.addPlayer('a', 'Аня');
  game.addPlayer('b', 'Богдан');
  game.start();
  assert.throws(() => game.addPlayer('c', 'Віра'), GameError);
  game.submitAnswer('a', 1);
  assert.throws(() => game.submitAnswer('a', 0), GameError);
  assert.throws(() => game.submitAnswer('b', 5), GameError);
});

test('гравцю надсилається результат і місце', () => {
  const { game, events } = makeGame();
  game.addPlayer('a', 'Аня');
  game.start();
  game.submitAnswer('a', 1);
  const res = events.find((e) => e.event === 'answer:result' && e.target === 'a');
  assert.equal(res.payload.correct, true);
  assert.equal(res.payload.rank, 1);
});

test('PIN-код шестизначний і унікальний', () => {
  const taken = new Set();
  for (let i = 0; i < 500; i++) {
    const pin = generatePin((p) => taken.has(p));
    assert.match(pin, /^\d{6}$/);
    assert.ok(!taken.has(pin));
    taken.add(pin);
  }
  assert.throws(() => generatePin(() => true, 5));
});

test('валідація вікторини', () => {
  assert.equal(validateQuiz({ title: 'А', questions: [] }).errors.length > 0, true);
  const ok = validateQuiz({ title: 'А', questions: [{ text: 'П', timeLimit: 20, options: [{ text: '1', correct: true }, { text: '2' }] }] });
  assert.deepEqual(ok.errors, []);
  const noCorrect = validateQuiz({ title: 'А', questions: [{ text: 'П', options: [{ text: '1' }, { text: '2' }] }] });
  assert.ok(noCorrect.errors.some((e) => e.includes('правильну')));
});

test('вилучення останнього гравця, що не відповів, завершує питання', () => {
  const { game } = makeGame();
  game.addPlayer('a', 'Аня');
  game.addPlayer('b', 'Богдан');
  game.start();
  game.submitAnswer('a', 1);
  assert.equal(game.state, STATES.QUESTION);
  game.removePlayer('b');
  assert.equal(game.state, STATES.REVEAL);
});

test('знімок для ведучого відновлює показ відповіді та рейтинг', () => {
  const { game } = makeGame();
  game.addPlayer('a', 'Аня');
  game.start();
  game.submitAnswer('a', 1);
  const s1 = game.snapshot();
  assert.equal(s1.state, STATES.REVEAL);
  assert.deepEqual(s1.reveal.correct, [1]);
  assert.equal(s1.question.text, '2+2');
  game.next();
  const s2 = game.snapshot();
  assert.equal(s2.ranking[0].nickname, 'Аня');
  assert.equal(s2.isLast, false);
  // гравцеві правильні відповіді не передаються
  assert.equal(game.snapshot('a').reveal, undefined);
});

test('покинуті ігри прибираються з пам\'яті', async () => {
  const { GameManager } = await import('../src/game/GameManager.js');
  const m = new GameManager();
  const g = m.create({ id: 'q', title: 'T', questions: quiz.questions }, 'h');
  assert.equal(m.cleanup(1000, g.lastActivity + 500), 0);
  assert.equal(m.cleanup(1000, g.lastActivity + 5000), 1);
  assert.equal(m.activeCount(), 0);
});
