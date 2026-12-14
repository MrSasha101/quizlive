import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MongoStore } from '../src/storage/mongo.js';
import { seed } from '../src/seed.js';

// Імітація колекції MongoDB у пам'яті — перевіряємо, що кожна зміна доходить до бази.
function fakeCollection() {
  const docs = new Map();
  return {
    docs,
    find: () => ({ toArray: async () => [...docs.values()].map((d) => structuredClone(d)) }),
    insertOne: async (d) => { if (docs.has(d._id)) throw new Error('dup'); docs.set(d._id, structuredClone(d)); },
    replaceOne: async (q, d) => { docs.set(q._id, structuredClone(d)); },
    deleteOne: async (q) => { docs.delete(q._id); },
    createIndex: async () => {},
  };
}
const fakeCollections = () => ({ users: fakeCollection(), quizzes: fakeCollection(), games: fakeCollection() });

test('зміни записуються в MongoDB і читаються після перезапуску', async () => {
  const cols = fakeCollections();
  const a = new MongoStore(cols);
  await a.loadAll();
  const u = a.insert('users', { name: 'А', email: 'a@a.ua' });
  const q = a.insert('quizzes', { ownerId: u.id, title: 'Т', questions: [] });
  a.update('quizzes', q.id, { title: 'Нова назва' });
  const tmp = a.insert('games', { hostId: u.id });
  a.remove('games', tmp.id);
  await a.flush();

  // «Перезапуск сервера»: нове сховище над тими самими колекціями
  const b = new MongoStore(cols);
  await b.loadAll();
  assert.equal(b.findOne('users', (x) => x.email === 'a@a.ua').id, u.id);
  assert.equal(b.findOne('quizzes', (x) => x.id === q.id).title, 'Нова назва');
  assert.equal(b.all('games').length, 0);
});

test('демо-дані не дублюються після перезапуску', async () => {
  const cols = fakeCollections();
  const a = new MongoStore(cols); await a.loadAll();
  assert.equal(seed(a), true);
  await a.flush();
  const b = new MongoStore(cols); await b.loadAll();
  assert.equal(seed(b), false);
  assert.equal(b.all('quizzes').length, 2);
});

test('помилка запису в базу не ламає роботу', async () => {
  const cols = fakeCollections();
  cols.quizzes.insertOne = async () => { throw new Error('network'); };
  const s = new MongoStore(cols); await s.loadAll();
  const orig = console.error; console.error = () => {};
  const q = s.insert('quizzes', { title: 'X' });
  await s.flush();
  console.error = orig;
  assert.equal(s.findOne('quizzes', (x) => x.id === q.id).title, 'X');
});
