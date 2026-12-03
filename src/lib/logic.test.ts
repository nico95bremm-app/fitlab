import { test } from 'node:test';
import assert from 'node:assert/strict';
import { suggestNext, estimated1RM, type SetLog } from './progression.ts';
import { bmrMifflin, bmrKatchMcArdle, energyExpenditure } from './calories.ts';

const cfg = { repMin: 6, repMax: 10, targetRir: 2, increment: 2.5 };
const s = (weight: number, reps: number, rir: number | null = 2): SetLog => ({ weight, reps, rir, done: true });

test('keine Historie -> kein Vorschlag', () => {
  assert.equal(suggestNext([], cfg), null);
});

test('alle Sätze am oberen Ende -> Steigerung', () => {
  const r = suggestNext([[s(80, 10), s(80, 10), s(80, 10)]], cfg)!;
  assert.equal(r.action, 'increase');
  assert.equal(r.weight, 82.5);
  assert.equal(r.targetReps, 6);
});

test('viel Luft -> doppelte Steigerung', () => {
  const r = suggestNext([[s(80, 10, 5), s(80, 10, 5)]], cfg)!;
  assert.equal(r.action, 'increase-big');
  assert.equal(r.weight, 85);
});

test('oberes Ende aber bis zum Versagen gequält -> halten', () => {
  const r = suggestNext([[s(80, 10, 0), s(80, 10, 0)]], cfg)!;
  assert.equal(r.action, 'hold');
});

test('im Bereich -> halten, eine Wdh. mehr', () => {
  const r = suggestNext([[s(80, 8), s(80, 7)]], cfg)!;
  assert.equal(r.action, 'hold');
  assert.equal(r.weight, 80);
  assert.equal(r.targetReps, 8);
});

test('zweimal unter Minimum -> Deload', () => {
  const r = suggestNext([[s(100, 4), s(100, 5)], [s(100, 5), s(100, 6)]], cfg)!;
  assert.equal(r.action, 'deload');
  assert.equal(r.weight, 90);
});

test('nicht abgehakte Sätze zählen nicht', () => {
  const r = suggestNext([[s(80, 10), { weight: 80, reps: 3, rir: 0, done: false }]], cfg)!;
  assert.equal(r.action, 'increase');
});

test('e1RM Epley mit RIR', () => {
  assert.equal(Math.round(estimated1RM(100, 8, 2)), 133);
  assert.equal(estimated1RM(100, 1, 0), 100);
});

test('Mifflin-St Jeor', () => {
  assert.equal(bmrMifflin('m', 80, 180, 30), 1780);
  assert.equal(bmrMifflin('w', 60, 165, 30), 1320.25);
});

test('Katch-McArdle', () => {
  assert.equal(Math.round(bmrKatchMcArdle(80, 15)), 1839);
});

test('Gesamtumsatz', () => {
  const r = energyExpenditure({ sex: 'm', weightKg: 80, heightCm: 180, ageYears: 30, pal: 1.4, sessionsPerWeek: 4, sessionMinutes: 60 });
  assert.equal(r.bmr, 1780);
  assert.equal(r.everyday, 2492);
  assert.equal(r.trainingPerDay, 183);
  assert.equal(r.tdee, 2675);
});

import { muscleLoad, effortFactor, muscleSets, personalRecords, platesPerSide, warmupSets, weeklyRate, weekStreak, movingAverage } from './stats.ts';
import { DEFAULT_EXERCISES } from '../data/exercises.ts';

const W = (id: string, date: string, entries: { exerciseId: string; sets: SetLog[] }[]) => ({
  id, startedAt: date, finishedAt: date, entries,
});

test('Aufwärmsätze zählen nicht für die Progression', () => {
  const r = suggestNext([[{ weight: 40, reps: 3, rir: 5, done: true, warmup: true }, s(80, 10), s(80, 10)]], cfg)!;
  assert.equal(r.action, 'increase');
  assert.equal(r.weight, 82.5);
});

test('Wochenvolumen: Hauptmuskel 1, Nebenmuskel 0,5', () => {
  const ws = [W('a', '2026-12-01T10:00:00Z', [{ exerciseId: 'bench', sets: [s(80, 8), s(80, 8), s(80, 8)] }])];
  const r = muscleSets(ws, DEFAULT_EXERCISES, new Date('2026-11-30'));
  assert.equal(r.Brust, 3);
  assert.equal(r.Trizeps, 1.5);
  assert.equal(r.Rücken, 0);
});

test('Rekord erkannt, erste Einheit nicht', () => {
  const ws = [
    W('b', '2026-12-02T10:00:00Z', [{ exerciseId: 'bench', sets: [s(85, 8)] }]),
    W('a', '2026-11-28T10:00:00Z', [{ exerciseId: 'bench', sets: [s(80, 8)] }]),
  ];
  assert.equal(personalRecords(ws, 'a').length, 0);
  const pr = personalRecords(ws, 'b');
  assert.equal(pr.length, 1);
  assert.equal(pr[0].weight, 85);
});

test('Scheibenrechner', () => {
  assert.deepEqual(platesPerSide(100).plates, [25, 15]);
  assert.deepEqual(platesPerSide(62.5).plates, [20, 1.25]);
  assert.deepEqual(platesPerSide(20).plates, []);
});

test('Aufwärmsätze', () => {
  assert.deepEqual(warmupSets(100, 2.5), [
    { weight: 40, reps: 8 },
    { weight: 60, reps: 5 },
    { weight: 80, reps: 3 },
  ]);
  assert.deepEqual(warmupSets(25, 2.5), []);
});

test('Gewichtstrend kg/Woche', () => {
  const now = new Date('2026-12-29T08:00:00Z');
  const vals = [0, 7, 14, 21].map((d, k) => ({ date: new Date(+now - (21 - d) * 86400000).toISOString(), value: 80 - k * 0.5 }));
  assert.equal(Math.round(weeklyRate(vals, 28, now)! * 100) / 100, -0.5);
  assert.equal(movingAverage([{ date: '2026-12-01', value: 80 }, { date: '2026-12-02', value: 82 }])[1].value, 81);
});

test('Wochen-Serie', () => {
  const now = new Date('2026-12-02T12:00:00');
  const ws = [W('a', '2026-12-01T10:00:00', []), W('b', '2026-11-25T10:00:00', []), W('c', '2026-11-11T10:00:00', [])];
  assert.equal(weekStreak(ws, now), 2);
});

test('Muskelbelastung: Übung beansprucht mehrere Muskeln unterschiedlich stark', () => {
  const ws = [W('a', '2026-12-01T10:00:00Z', [{ exerciseId: 'bench', sets: [s(80, 8, 1), s(80, 8, 1), s(80, 8, 3), { ...s(40, 8, 5), warmup: true }] }])];
  const r = muscleLoad(ws, DEFAULT_EXERCISES, new Date('2026-11-30'));
  // Anstrengung: 1 + 1 + 0,75 = 2,75 (Aufwärmsatz zählt nicht)
  assert.equal(r.total.Brust, 2.75);
  assert.equal(Math.round(r.total.Trizeps * 100) / 100, 1.65);
  assert.equal(Math.round(r.total.Schultern * 1000) / 1000, 1.375);
  assert.equal(r.total.Rücken, 0);
  assert.equal(r.byExercise.Brust.bench, 2.75);
  assert.equal(effortFactor(null), 0.85);
});

test('Übungskatalog: eindeutige IDs, Beanspruchung und Gym-Kategorie für jede Übung', () => {
  const ids = DEFAULT_EXERCISES.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const e of DEFAULT_EXERCISES) {
    assert.ok(e.activation && Object.keys(e.activation).length, `Beanspruchung fehlt: ${e.id}`);
    assert.ok(e.gym === 'standard' || e.gym === 'spezial', `Kategorie fehlt: ${e.id}`);
  }
  assert.ok(DEFAULT_EXERCISES.filter((e) => e.gym === 'spezial').length >= 20);
});

import { energyExpenditurePlus, goalCalories, macrosFor } from './calories.ts';

test('Kalorien: Schritte und Ausdauer genauer, Ziele und Makros', () => {
  const base = { sex: 'm' as const, weightKg: 80, heightCm: 180, ageYears: 30, pal: 1.4, sessionsPerWeek: 4, sessionMinutes: 60 };
  const plain = energyExpenditurePlus(base);
  assert.equal(plain.tdee, 2675);
  const steps = energyExpenditurePlus({ ...base, steps: 10000, cardioMinutesPerWeek: 70, cardioMet: 8 });
  // 1780 × 1,25 + 400 = 2625; Training 183; Cardio 7 × 80 × 70/60 / 7 = 93
  assert.equal(steps.everyday, 2625);
  assert.equal(steps.cardioPerDay, 93);
  assert.equal(steps.tdee, 2901);
  const cut = goalCalories(2675, 'cut', 80, 0.5);
  assert.equal(cut.delta, -440);
  assert.equal(goalCalories(2675, 'bulk', 80).kcal, 2925);
  const m = macrosFor(2235, 'cut', 80, 180);
  assert.equal(m.proteinG, 176);
  assert.equal(m.fatG, 62);
  assert.equal(m.proteinG * 4 + m.fatG * 9 + m.carbsG * 4 <= 2235 + 2, true);
});
