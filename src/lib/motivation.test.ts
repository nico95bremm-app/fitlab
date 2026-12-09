import { test } from 'node:test';
import assert from 'node:assert/strict';
import { goalStreak, levelFor, longestWeekStreak, prsPerWorkout, totalPoints, volumeComparison, weekReview, yearStats } from './motivation.ts';
import { DEFAULT_EXERCISES } from '../data/exercises.ts';

const set = (weight: number, reps: number) => ({ weight, reps, rir: 0, done: true });
const w = (id: string, date: string, entries: { exerciseId: string; sets: ReturnType<typeof set>[] }[]) => ({ id, startedAt: date, finishedAt: date, entries });

const hist = [
  w('1', '2026-03-02T18:00:00', [{ exerciseId: 'bench', sets: [set(80, 8)] }]),
  w('2', '2026-03-09T18:00:00', [{ exerciseId: 'bench', sets: [set(85, 8)] }, { exerciseId: 'squat', sets: [set(100, 5)] }]),
  w('3', '2026-03-11T18:00:00', [{ exerciseId: 'bench', sets: [set(80, 5)] }]),
  w('4', '2026-03-23T18:00:00', [{ exerciseId: 'bench', sets: [set(90, 6)] }]),
];

test('Rekorde je Einheit: erste Einheit zählt nicht', () => {
  assert.deepEqual(prsPerWorkout(hist), { '1': 0, '2': 1, '3': 0, '4': 1 });
});

test('Längste Serie und Wochenziel-Serie', () => {
  assert.equal(longestWeekStreak(hist), 2);
  assert.equal(longestWeekStreak(hist, 2), 1);
  assert.equal(goalStreak(hist, 1, new Date('2026-03-25T12:00:00')), 1);
  assert.equal(goalStreak(hist, 1, new Date('2026-03-12T12:00:00')), 2);
});

test('Punkte und Level', () => {
  // 4 Einheiten à 100 + Sätze (1+2+1+1)·2 + 2 Rekorde·50
  assert.equal(totalPoints(hist), 400 + 10 + 100);
  assert.equal(levelFor(0).name, 'Rookie');
  const l = levelFor(1000);
  assert.equal(l.name, 'Starter');
  assert.equal(l.nextName, 'Aufsteiger');
  assert.equal(l.progress, 0.5);
  assert.equal(levelFor(99999).next, null);
});

test('Wochenrückblick', () => {
  const r = weekReview(hist, DEFAULT_EXERCISES, new Date('2026-03-09T00:00:00'), 2);
  assert.equal(r.workouts, 2);
  assert.equal(r.prs, 1);
  assert.equal(r.volumeChange, Math.round(((85 * 8 + 500 + 400 - 640) / 640) * 100));
  assert.match(r.message, /Wochenziel geschafft/);
});

test('Jahresrückblick', () => {
  const y = yearStats(hist, DEFAULT_EXERCISES, 2026);
  assert.equal(y.workouts, 4);
  assert.equal(y.bestMonth, 2);
  assert.equal(y.favorite?.exerciseId, 'bench');
  assert.equal(y.prs, 2);
  assert.equal(yearStats(hist, DEFAULT_EXERCISES, 2025).workouts, 0);
  assert.match(volumeComparison(3000), /2 Autos/);
});
