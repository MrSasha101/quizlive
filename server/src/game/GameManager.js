// Реєстр активних ігрових сесій (у пам'яті сервера).
import { Game, GameError } from './Game.js';
import { generatePin } from './pin.js';

export class GameManager {
  constructor({ onFinish = () => {}, notifyFactory } = {}) {
    this.games = new Map(); // pin -> Game
    this.onFinish = onFinish;
    this.notifyFactory = notifyFactory; // (pin) => notify(event, payload, target)
  }

  create(quiz, hostId) {
    if (!quiz.questions?.length) throw new GameError('У вікторині немає питань');
    const pin = generatePin((p) => this.games.has(p));
    const game = new Game({
      pin,
      quiz: structuredClone(quiz),
      hostId,
      notify: this.notifyFactory ? this.notifyFactory(pin) : () => {},
    });
    this.games.set(pin, game);
    return game;
  }

  get(pin) {
    return this.games.get(String(pin)) || null;
  }

  require(pin) {
    const game = this.get(pin);
    if (!game) throw new GameError('Гру з таким PIN-кодом не знайдено');
    return game;
  }

  // Виконує дію ведучого «далі» і, якщо гра завершилась, зберігає підсумок.
  advance(pin) {
    const game = this.require(pin);
    game.touch();
    const summary = game.next();
    if (summary) this.onFinish(summary);
    return game;
  }

  close(pin) {
    const game = this.get(pin);
    if (!game) return false;
    game.dispose();
    this.games.delete(String(pin));
    return true;
  }

  // Видаляє ігри, у яких довго не було жодної дії (ведучий закрив вкладку й не повернувся).
  cleanup(maxIdleMs = 3 * 60 * 60 * 1000, now = Date.now()) {
    let removed = 0;
    for (const [pin, game] of this.games) {
      if (now - game.lastActivity > maxIdleMs) {
        this.close(pin);
        removed += 1;
      }
    }
    return removed;
  }

  activeCount() {
    return this.games.size;
  }
}
