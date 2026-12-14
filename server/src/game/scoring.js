// Математична модель нарахування балів.
//
// Базові бали за правильну відповідь залежать від швидкості:
//   P = round( Pmax * (1 - t / (2T)) ) * k
// де  Pmax — максимальна кількість балів за питання (1000),
//     t    — час відповіді гравця, с (0 <= t <= T),
//     T    — ліміт часу на питання, с,
//     k    — множник питання (1 — звичайне, 2 — подвійні бали).
// Миттєва відповідь дає Pmax*k, відповідь в останню мить — Pmax*k/2.
//
// Бонус за серію правильних відповідей підряд:
//   B = Bstep * min(s - 1, Smax)
// де  s — довжина серії з урахуванням поточної відповіді,
//     Bstep = 100, Smax = 5 (бонус не більше 500).
// За неправильну відповідь або її відсутність гравець отримує 0, серія обнуляється.

export const MAX_POINTS = 1000;
export const STREAK_STEP = 100;
export const STREAK_CAP = 5;

export function basePoints(timeSec, limitSec, multiplier = 1) {
  if (limitSec <= 0) throw new Error('Ліміт часу має бути додатним');
  const t = Math.min(Math.max(timeSec, 0), limitSec);
  return Math.round(MAX_POINTS * (1 - t / (2 * limitSec))) * multiplier;
}

export function streakBonus(streak) {
  if (streak <= 1) return 0;
  return STREAK_STEP * Math.min(streak - 1, STREAK_CAP);
}

// Повертає { points, bonus, total, streak } для однієї відповіді.
export function scoreAnswer({ correct, timeSec, limitSec, multiplier = 1, prevStreak = 0 }) {
  if (!correct) return { points: 0, bonus: 0, total: 0, streak: 0 };
  const streak = prevStreak + 1;
  const points = basePoints(timeSec, limitSec, multiplier);
  const bonus = streakBonus(streak);
  return { points, bonus, total: points + bonus, streak };
}
