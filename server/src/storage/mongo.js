// Сховище даних у хмарній базі MongoDB (наприклад, MongoDB Atlas).
//
// Щоб решта коду лишилася синхронною і простою, дані тримаються в пам'яті
// (як і в JsonDB), а кожна зміна одразу записується в MongoDB. Під час запуску
// сервер один раз завантажує всі колекції з бази. Обсяг даних застосунку малий
// (облікові записи, вікторини, підсумки ігор), тому такий підхід надійний і швидкий.
import { JsonDB } from './db.js';

const COLLECTIONS = ['users', 'quizzes', 'games'];

// Документ у MongoDB зберігається з _id = id нашого запису.
const toDoc = (record) => ({ _id: record.id, ...record });
const fromDoc = ({ _id, ...rest }) => ({ id: _id, ...rest });

export class MongoStore extends JsonDB {
  // collections — об'єкт { users, quizzes, games } з колекціями драйвера MongoDB
  // (або сумісними об'єктами в тестах).
  constructor(collections) {
    super(null); // режим «у пам'яті» без файлу
    this.collections = collections;
    this.pending = new Set(); // незавершені записи — щоб дочекатися їх у тестах і при зупинці
  }

  static async connect(uri, { dbName = 'quizlive', MongoClient } = {}) {
    const Client = MongoClient || (await import('mongodb')).MongoClient;
    const client = new Client(uri, { serverSelectionTimeoutMS: 15000 });
    await client.connect();
    const db = client.db(dbName);
    const collections = Object.fromEntries(COLLECTIONS.map((c) => [c, db.collection(c)]));
    await collections.users.createIndex({ email: 1 }, { unique: true });
    const store = new MongoStore(collections);
    store.client = client;
    await store.loadAll();
    return store;
  }

  async loadAll() {
    for (const name of COLLECTIONS) {
      const docs = await this.collections[name].find({}).toArray();
      this.data[name] = docs.map(fromDoc);
    }
  }

  // Запис у базу виконується у фоні, але строго по черзі: наступна операція
  // починається лише після завершення попередньої. Інакше, наприклад, видалення
  // могло б дійти до бази раніше за створення, і запис «воскрес» би.
  // Помилки логуються, а не ламають запит користувача.
  track(operation) {
    const p = (this.queue || Promise.resolve())
      .then(operation)
      .catch((err) => console.error('MongoDB write failed:', err.message))
      .finally(() => this.pending.delete(p));
    this.queue = p;
    this.pending.add(p);
    return p;
  }

  async flush() {
    await Promise.all([...this.pending]);
  }

  insert(collection, doc) {
    const record = super.insert(collection, doc);
    const saved = toDoc(structuredClone(record));
    this.track(() => this.collections[collection].insertOne(saved));
    return record;
  }

  update(collection, id, patch) {
    const item = super.update(collection, id, patch);
    if (item) {
      const doc = toDoc(structuredClone(item)); // знімок стану на момент зміни
      this.track(() => this.collections[collection].replaceOne({ _id: id }, doc, { upsert: true }));
    }
    return item;
  }

  remove(collection, id) {
    const removed = super.remove(collection, id);
    if (removed) this.track(() => this.collections[collection].deleteOne({ _id: id }));
    return removed;
  }

  async close() {
    await this.flush();
    await this.client?.close();
  }
}
