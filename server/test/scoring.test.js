import { test } from 'node:test';
import assert from 'node:assert/strict';
import { basePoints, streakBonus, scoreAnswer } from '../src/game/scoring.js';

test('миттєва відповідь дає максимум балів', () => {
  assert.equal(basePoints(0, 20), 1000);
});

test('відповідь в останню секунду дає половину балів', () => {
  assert.equal(basePoints(20, 20), 500);
});

test('відповідь на середині часу дає 750 балів', () => {
  assert.equal(basePoints(10, 20), 750);
});

test('подвійний множник подвоює бали', () => {
  assert.equal(basePoints(0, 20, 2), 2000);
});

test('час поза межами обрізається', () => {
  assert.equal(basePoints(-5, 20), 1000);
  assert.equal(basePoints(99, 20), 500);
});

test('бонус за серію зростає і обмежений', () => {
  assert.deepEqual([1, 2, 3, 6, 7, 20].map(streakBonus), [0, 100, 200, 500, 500, 500]);
});

test('неправильна відповідь обнуляє серію', () => {
  assert.deepEqual(scoreAnswer({ correct: false, timeSec: 1, limitSec: 10, prevStreak: 4 }), { points: 0, bonus: 0, total: 0, streak: 0 });
});

test('правильна відповідь з серією', () => {
  const r = scoreAnswer({ correct: true, timeSec: 0, limitSec: 10, prevStreak: 2 });
  assert.equal(r.streak, 3);
  assert.equal(r.total, 1000 + 200);
});
