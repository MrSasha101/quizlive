// Сховище даних на основі локального JSON-файлу.
// Дані тримаються в пам'яті й після кожної зміни атомарно записуються на диск
// (спочатку у тимчасовий файл, потім rename), щоб файл не пошкодився при збої.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const EMPTY_DB = { users: [], quizzes: [], games: [] };

export class JsonDB {
  constructor(filePath) {
    this.filePath = filePath;
    this.data = structuredClone(EMPTY_DB);
    this.load();
  }

  load() {
    if (!this.filePath) return; // режим у пам'яті (для тестів)
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    if (fs.existsSync(this.filePath)) {
      const raw = fs.readFileSync(this.filePath, 'utf8');
      this.data = { ...structuredClone(EMPTY_DB), ...JSON.parse(raw || '{}') };
    } else {
      this.save();
    }
  }

  save() {
    if (!this.filePath) return;
    const tmp = `${this.filePath}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2), 'utf8');
    fs.renameSync(tmp, this.filePath);
  }

  static id() {
    return crypto.randomUUID();
  }

  // --- Узагальнені CRUD-операції над колекцією ---
  all(collection) {
    return this.data[collection];
  }

  find(collection, predicate) {
    return this.data[collection].filter(predicate);
  }

  findOne(collection, predicate) {
    return this.data[collection].find(predicate) || null;
  }

  insert(collection, doc) {
    const now = new Date().toISOString();
    const record = { id: JsonDB.id(), createdAt: now, updatedAt: now, ...doc };
    this.data[collection].push(record);
    this.save();
    return record;
  }

  update(collection, id, patch) {
    const item = this.findOne(collection, (x) => x.id === id);
    if (!item) return null;
    Object.assign(item, patch, { updatedAt: new Date().toISOString() });
    this.save();
    return item;
  }

  remove(collection, id) {
    const before = this.data[collection].length;
    this.data[collection] = this.data[collection].filter((x) => x.id !== id);
    const removed = this.data[collection].length !== before;
    if (removed) this.save();
    return removed;
  }
}
