// Генерація унікального 6-значного PIN-коду гри.
// Код вибирається випадково з діапазону 100000..999999 і перевіряється на
// унікальність серед активних ігор. Імовірність колізії при n активних іграх
// дорівнює n / 900000, тож кількох спроб достатньо навіть при сотнях ігор.
import crypto from 'node:crypto';

export const PIN_MIN = 100000;
export const PIN_MAX = 999999;

export function generatePin(isTaken, maxAttempts = 50) {
  for (let i = 0; i < maxAttempts; i++) {
    const pin = String(crypto.randomInt(PIN_MIN, PIN_MAX + 1));
    if (!isTaken(pin)) return pin;
  }
  throw new Error('Не вдалося згенерувати унікальний PIN-код');
}
