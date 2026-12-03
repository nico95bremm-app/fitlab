import { test } from 'node:test';
import assert from 'node:assert/strict';
import { achievements, bestByExercise, percentTable, periodReport, strengthLevel } from './progress.ts';
import { DEFAULT_EXERCISES } from '../data/exercises.ts';

const set = (weight: number, reps: number) => ({ weight, reps, rir: 0, done: true });
const w = (id: string, date: string, entries: { exerciseId: string; sets: ReturnType<typeof set>[] }[]) => ({
  id,
  startedAt: date,
  finishedAt: date,
  entries,
});

const hist = [
  w('3', '2026-03-10T18:00:00Z', [{ exerciseId: 'bench', sets: [set(100, 5)] }]),
  w('2', '2026-03-03T18:00:00Z', [{ exerciseId: 'bench', sets: [set(90, 8), set(95, 3)] }]),
  w('1', '2026-02-20T18:00:00Z', [{ exerciseId: 'squat', sets: [set(120, 5)] }]),
];

test('Bestleistungen je Übung', () => {
  const b = bestByExercise(hist);
  assert.equal(Math.round(b.bench.e1rm), Math.round(100 * (1 + 5 / 30)));
  assert.equal(b.bench.weight, 100);
  assert.equal(b.bench.maxReps, 8);
  assert.equal(b.bench.sessions, 2);
  assert.equal(b.squat.maxWeight, 120);
});

test('Kraftstufe und Fortschritt zur nächsten', () => {
  const th = [0.5, 0.75, 1.25, 1.75, 2.0];
  assert.equal(strengthLevel(0.4, th).level, -1);
  const r = strengthLevel(1.0, th);
  assert.equal(r.level, 1);
  assert.equal(r.next, 1.25);
  assert.equal(r.toNext, 0.5);
  assert.equal(strengthLevel(2.5, th).level, 4);
});

test('Prozenttabelle rundet auf Scheibenschritte', () => {
  const t = percentTable(100, 2.5);
  assert.deepEqual(t[0], { pct: 100, weight: 100, reps: 1 });
  assert.equal(t.find((x) => x.pct === 85)!.weight, 85);
  assert.equal(percentTable(101, 2.5).find((x) => x.pct === 90)!.weight, 90);
  assert.equal(t.find((x) => x.pct === 75)!.reps, 10);
});

test('Bericht zählt Rekorde nur gegenüber früheren Einheiten', () => {
  const r = periodReport(hist, DEFAULT_EXERCISES, new Date('2026-03-09T00:00:00Z'), new Date('2026-03-16T00:00:00Z'));
  assert.equal(r.workouts, 1);
  assert.equal(r.sets, 1);
  assert.equal(r.volume, 500);
  assert.equal(r.prs, 1);
  assert.ok(r.pushPull.push > 0 && r.pushPull.pull === 0);
});

test('Erfolge', () => {
  const a = achievements(hist, bestByExercise(hist), 80);
  assert.equal(a.find((x) => x.id === 'first')!.done, true);
  assert.equal(a.find((x) => x.id === 'ten')!.done, false);
  assert.equal(a.find((x) => x.id === 'bench1')!.done, true); // e1RM ~117 ≥ 80
  assert.equal(a.find((x) => x.id === 'dead2')!.done, false);
});

test('Kraftstandards: alle Übungen existieren, Stufen steigen an', async () => {
  const { STANDARDS } = await import('./progress.ts');
  const ids = new Set(DEFAULT_EXERCISES.map((e) => e.id));
  for (const st of STANDARDS) {
    for (const id of st.ids) assert.ok(ids.has(id), `${st.key}: ${id} fehlt`);
    for (const arr of [st.m, st.w]) {
      assert.equal(arr.length, 5);
      for (let i = 1; i < 5; i++) assert.ok(arr[i] > arr[i - 1], `${st.key} nicht aufsteigend`);
    }
  }
});

test('Programme: Übungen existieren, Supersätze und Wochenplan passen', async () => {
  const { PLAN_LIBRARY } = await import('../data/exercises.ts');
  const ids = new Set(DEFAULT_EXERCISES.map((e) => e.id));
  for (const p of PLAN_LIBRARY) {
    assert.equal(p.schedule.length, 7, p.name);
    assert.equal(p.schedule.filter(Boolean).length, p.perWeek, `${p.name}: Wochenplan ≠ Einheiten pro Woche`);
    for (const pl of p.plans) {
      for (const id of pl.exerciseIds) assert.ok(ids.has(id), `${p.name}: ${id} fehlt`);
      for (const l of pl.links ?? []) assert.ok(l >= 0 && l < pl.exerciseIds.length - 1, `${pl.name}: Kopplung ${l}`);
    }
  }
});
