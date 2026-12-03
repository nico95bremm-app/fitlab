import type { Exercise, Muscle } from '../data/exercises.ts';
import { MUSCLES, activationOf } from '../data/exercises.ts';
import { estimated1RM, roundTo, workingSets, type SetLog } from './progression.ts';

interface WorkoutLike {
  id: string;
  startedAt: string;
  finishedAt?: string;
  entries: { exerciseId: string; sets: SetLog[] }[];
}

const DAY = 24 * 60 * 60 * 1000;

/** Start der aktuellen Woche (Montag 00:00, lokale Zeit). */
export function startOfWeek(d = new Date()): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  const diff = (x.getDay() + 6) % 7;
  x.setDate(x.getDate() - diff);
  return x;
}

/**
 * Harte Sätze pro Muskel ab `since`. Hauptmuskel zählt 1, mitarbeitende Muskeln 0,5
 * (fraktionale Zählung wie in aktuellen Meta-Regressionen zum Trainingsvolumen).
 */
export function muscleSets(workouts: WorkoutLike[], exercises: Exercise[], since: Date): Record<Muscle, number> {
  const out = Object.fromEntries(MUSCLES.map((m) => [m, 0])) as Record<Muscle, number>;
  const byId = new Map(exercises.map((e) => [e.id, e]));
  for (const w of workouts) {
    if (!w.finishedAt || new Date(w.startedAt) < since) continue;
    for (const e of w.entries) {
      const ex = byId.get(e.exerciseId);
      if (!ex?.primary) continue;
      const n = workingSets(e.sets).length;
      out[ex.primary] += n;
      ex.secondary?.forEach((m) => (out[m] += n * 0.5));
    }
  }
  return out;
}

/**
 * Wie nah am Muskelversagen? Sätze mit mehr Wiederholungen im Tank setzen einen
 * schwächeren Reiz (vgl. Refalo et al. 2023). Ohne Angabe wird ~2 RIR angenommen.
 */
export function effortFactor(rir: number | null): number {
  if (rir == null) return 0.85;
  if (rir <= 1) return 1;
  if (rir === 2) return 0.9;
  if (rir === 3) return 0.75;
  return 0.5;
}

export interface MuscleLoad {
  /** effektive Sätze pro Muskel */
  total: Record<Muscle, number>;
  /** Beitrag je Übung (exerciseId → effektive Sätze) */
  byExercise: Record<Muscle, Record<string, number>>;
}

/**
 * Belastung je Muskel: Summe über alle Arbeitssätze von
 * Beanspruchung der Übung für diesen Muskel × Anstrengung des Satzes.
 */
export function muscleLoad(workouts: WorkoutLike[], exercises: Exercise[], since?: Date, onlyWorkoutId?: string): MuscleLoad {
  const total = Object.fromEntries(MUSCLES.map((m) => [m, 0])) as Record<Muscle, number>;
  const byExercise = Object.fromEntries(MUSCLES.map((m) => [m, {}])) as Record<Muscle, Record<string, number>>;
  const byId = new Map(exercises.map((e) => [e.id, e]));
  for (const w of workouts) {
    if (onlyWorkoutId ? w.id !== onlyWorkoutId : !w.finishedAt || (since && new Date(w.startedAt) < since)) continue;
    for (const e of w.entries) {
      const ex = byId.get(e.exerciseId);
      if (!ex) continue;
      const act = activationOf(ex);
      const effort = workingSets(e.sets).reduce((a, s) => a + effortFactor(s.rir), 0);
      if (!effort) continue;
      for (const [m, f] of Object.entries(act) as [Muscle, number][]) {
        const v = effort * f;
        total[m] += v;
        byExercise[m][ex.id] = (byExercise[m][ex.id] ?? 0) + v;
      }
    }
  }
  return { total, byExercise };
}

export interface WorkoutTotals {
  sets: number;
  reps: number;
  volume: number;
  minutes: number | null;
}

export function workoutTotals(w: WorkoutLike): WorkoutTotals {
  const sets = w.entries.flatMap((e) => workingSets(e.sets));
  return {
    sets: sets.length,
    reps: sets.reduce((a, s) => a + s.reps, 0),
    volume: sets.reduce((a, s) => a + s.weight * s.reps, 0),
    minutes: w.finishedAt ? Math.round((+new Date(w.finishedAt) - +new Date(w.startedAt)) / 60000) : null,
  };
}

export interface PR {
  exerciseId: string;
  e1rm: number;
  previous: number;
  weight: number;
  reps: number;
}

/** Neue Bestwerte (geschätztes 1RM) in einer Einheit im Vergleich zu allen früheren Einheiten. */
export function personalRecords(workouts: WorkoutLike[], workoutId: string): PR[] {
  const w = workouts.find((x) => x.id === workoutId);
  if (!w) return [];
  const earlier = workouts.filter((x) => x.finishedAt && x.id !== workoutId && x.startedAt < w.startedAt);
  const prs: PR[] = [];
  for (const e of w.entries) {
    const sets = workingSets(e.sets);
    if (!sets.length) continue;
    const best = sets.reduce((a, s) => (estimated1RM(s.weight, s.reps, s.rir) > estimated1RM(a.weight, a.reps, a.rir) ? s : a));
    const e1rm = estimated1RM(best.weight, best.reps, best.rir);
    const prevSets = earlier.flatMap((x) => x.entries.filter((y) => y.exerciseId === e.exerciseId).flatMap((y) => workingSets(y.sets)));
    if (!prevSets.length) continue; // erste Einheit ist kein Rekord
    const previous = Math.max(...prevSets.map((s) => estimated1RM(s.weight, s.reps, s.rir)));
    if (e1rm > previous + 0.01) prs.push({ exerciseId: e.exerciseId, e1rm, previous, weight: best.weight, reps: best.reps });
  }
  return prs;
}

/** Wochen in Folge (bis heute) mit mindestens einer Einheit. */
export function weekStreak(workouts: WorkoutLike[], now = new Date()): number {
  const weeks = new Set(workouts.filter((w) => w.finishedAt).map((w) => +startOfWeek(new Date(w.startedAt))));
  let cur = startOfWeek(now);
  // Laufende Woche zählt mit, wenn schon trainiert; sonst ab letzter Woche zählen.
  if (!weeks.has(+cur)) cur = new Date(+cur - 7 * DAY);
  let n = 0;
  while (weeks.has(+cur)) {
    n++;
    cur = startOfWeek(new Date(+cur - 3 * DAY));
  }
  return n;
}

/** Aufwärmsätze für Grundübungen: 40 % × 8, 60 % × 5, 80 % × 3 (gerundet). */
export function warmupSets(workWeight: number, increment: number, minWeight = 20): { weight: number; reps: number }[] {
  if (workWeight < minWeight * 1.5) return [];
  const step = Math.max(increment, 2.5);
  return [
    { pct: 0.4, reps: 8 },
    { pct: 0.6, reps: 5 },
    { pct: 0.8, reps: 3 },
  ]
    .map(({ pct, reps }) => ({ weight: Math.max(minWeight, roundTo(workWeight * pct, step)), reps }))
    .filter((s, idx, arr) => idx === 0 || s.weight > arr[idx - 1].weight);
}

export const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];

/** Scheiben pro Seite für eine Langhantel. */
export function platesPerSide(total: number, bar = 20, plates = PLATES): { plates: number[]; rest: number } {
  let side = (total - bar) / 2;
  const out: number[] = [];
  if (side <= 0) return { plates: [], rest: 0 };
  for (const p of plates) {
    while (side >= p - 1e-9) {
      out.push(p);
      side -= p;
    }
  }
  return { plates: out, rest: Math.round(side * 100) / 100 };
}

export interface DatedValue {
  date: string;
  value: number;
}

/** Gleitender Mittelwert über `days` Tage (glättet Wasserschwankungen beim Gewicht). */
export function movingAverage(values: DatedValue[], days = 7): DatedValue[] {
  const sorted = [...values].sort((a, b) => a.date.localeCompare(b.date));
  return sorted.map((v) => {
    const t = +new Date(v.date);
    const win = sorted.filter((x) => +new Date(x.date) <= t && +new Date(x.date) > t - days * DAY);
    return { date: v.date, value: win.reduce((a, x) => a + x.value, 0) / win.length };
  });
}

/** Steigung in kg pro Woche (lineare Regression über die letzten `days` Tage). */
export function weeklyRate(values: DatedValue[], days = 28, now = new Date()): number | null {
  const pts = values.filter((v) => +new Date(v.date) > +now - days * DAY);
  if (pts.length < 3) return null;
  const xs = pts.map((p) => +new Date(p.date) / DAY);
  const ys = pts.map((p) => p.value);
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const my = ys.reduce((a, b) => a + b, 0) / ys.length;
  const num = xs.reduce((a, x, k) => a + (x - mx) * (ys[k] - my), 0);
  const den = xs.reduce((a, x) => a + (x - mx) ** 2, 0);
  if (den === 0) return null;
  return (num / den) * 7;
}

/** Bereich für harte Sätze pro Muskel und Woche (vgl. Schoenfeld 2017, Baz-Valle 2022). */
export const VOLUME_TARGET = { min: 10, max: 20 };
