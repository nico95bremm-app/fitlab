// Motivation: Rekord-Zählung, Serien, Punkte/Level, Wochen- und Jahresrückblick.
// Alles wird aus den gespeicherten Einheiten berechnet, es wird nichts extra gespeichert.
import type { Exercise, Muscle } from '../data/exercises.ts';
import { estimated1RM, workingSets, type SetLog } from './progression.ts';
import { muscleLoad, startOfWeek, workoutTotals } from './stats.ts';

interface W {
  id: string;
  name?: string;
  startedAt: string;
  finishedAt?: string;
  entries: { exerciseId: string; sets: SetLog[] }[];
}

const DAY = 86400000;
const finishedAsc = (ws: W[]) => ws.filter((w) => w.finishedAt).sort((a, b) => a.startedAt.localeCompare(b.startedAt));

/** Anzahl neuer Rekorde (bestes e1RM einer Übung übertroffen) je Einheit. Die erste Einheit einer Übung zählt nicht. */
export function prsPerWorkout(workouts: W[]): Record<string, number> {
  const best: Record<string, number> = {};
  const out: Record<string, number> = {};
  for (const w of finishedAsc(workouts)) {
    let n = 0;
    for (const e of w.entries) {
      const sets = workingSets(e.sets);
      if (!sets.length) continue;
      const top = Math.max(...sets.map((s) => estimated1RM(s.weight, s.reps, s.rir)));
      const prev = best[e.exerciseId];
      if (prev != null && top > prev + 0.01) n++;
      if (prev == null || top > prev) best[e.exerciseId] = top;
    }
    out[w.id] = n;
  }
  return out;
}

/** Längste Serie an Wochen in Folge mit mindestens `min` Einheiten. */
export function longestWeekStreak(workouts: W[], min = 1): number {
  const count = new Map<number, number>();
  for (const w of workouts) if (w.finishedAt) {
    const k = +startOfWeek(new Date(w.startedAt));
    count.set(k, (count.get(k) ?? 0) + 1);
  }
  const weeks = [...count.entries()].filter(([, n]) => n >= min).map(([k]) => k).sort((a, b) => a - b);
  let best = 0;
  let cur = 0;
  let prev: number | null = null;
  for (const k of weeks) {
    // Zeitumstellung: Abstand ist 6,96 bis 7,04 Tage
    cur = prev != null && Math.abs(k - prev - 7 * DAY) < 2 * 3600000 ? cur + 1 : 1;
    best = Math.max(best, cur);
    prev = k;
  }
  return best;
}

/** Wochen in Folge (bis jetzt), in denen das Wochenziel erreicht wurde. Laufende Woche zählt, sobald erreicht. */
export function goalStreak(workouts: W[], perWeek: number, now = new Date()): number {
  if (perWeek <= 0) return 0;
  const count = new Map<number, number>();
  for (const w of workouts) if (w.finishedAt) {
    const k = +startOfWeek(new Date(w.startedAt));
    count.set(k, (count.get(k) ?? 0) + 1);
  }
  let cur = startOfWeek(now);
  if ((count.get(+cur) ?? 0) < perWeek) cur = startOfWeek(new Date(+cur - 3 * DAY));
  let n = 0;
  while ((count.get(+cur) ?? 0) >= perWeek) {
    n++;
    cur = startOfWeek(new Date(+cur - 3 * DAY));
  }
  return n;
}

// ---------- Punkte & Level ----------

export const POINTS = { workout: 100, set: 2, pr: 50 } as const;

export const LEVEL_NAMES = ['Rookie', 'Starter', 'Aufsteiger', 'Stammgast', 'Athlet', 'Kraftpaket', 'Experte', 'Profi'] as const;
export const LEVEL_POINTS = [0, 500, 1500, 3500, 7000, 12000, 20000, 32000];

/** Punkte für eine Einheit: 100 fürs Training, 2 je Arbeitssatz, 50 je Rekord. */
export function workoutPoints(w: W, prs: number): number {
  if (!w.finishedAt) return 0;
  const sets = w.entries.reduce((a, e) => a + workingSets(e.sets).length, 0);
  if (!sets) return 0;
  return POINTS.workout + Math.min(sets, 40) * POINTS.set + prs * POINTS.pr;
}

export function totalPoints(workouts: W[]): number {
  const prs = prsPerWorkout(workouts);
  return workouts.reduce((a, w) => a + workoutPoints(w, prs[w.id] ?? 0), 0);
}

export interface LevelInfo {
  level: number; // 0-basiert
  name: string;
  points: number;
  /** Punkte ab denen das aktuelle Level gilt */
  from: number;
  /** Punkte für das nächste Level (null = höchstes Level) */
  next: number | null;
  nextName: string | null;
  progress: number; // 0–1
}

export function levelFor(points: number): LevelInfo {
  let level = 0;
  LEVEL_POINTS.forEach((p, i) => points >= p && (level = i));
  const from = LEVEL_POINTS[level];
  const next = LEVEL_POINTS[level + 1] ?? null;
  return {
    level,
    name: LEVEL_NAMES[level],
    points,
    from,
    next,
    nextName: next != null ? LEVEL_NAMES[level + 1] : null,
    progress: next != null ? (points - from) / (next - from) : 1,
  };
}

// ---------- Wochenrückblick ----------

export interface WeekReview {
  from: Date;
  to: Date;
  workouts: number;
  goal: number;
  sets: number;
  minutes: number;
  volume: number;
  prs: number;
  /** Veränderung des Volumens zur Woche davor in % (null = keine Vergleichswerte) */
  volumeChange: number | null;
  topMuscle: Muscle | null;
  missed: Muscle[];
  bestDay: { name: string; volume: number } | null;
  message: string;
}

export function weekReview(workouts: W[], exercises: Exercise[], weekStart: Date, goal: number): WeekReview {
  const to = new Date(+weekStart + 7 * DAY);
  const prevFrom = new Date(+weekStart - 7 * DAY);
  const inRange = (a: Date, b: Date) => workouts.filter((w) => w.finishedAt && new Date(w.startedAt) >= a && new Date(w.startedAt) < b);
  const cur = inRange(weekStart, to);
  const prev = inRange(prevFrom, weekStart);
  const t = cur.map((w) => workoutTotals(w));
  const volume = t.reduce((a, x) => a + x.volume, 0);
  const prevVolume = prev.reduce((a, w) => a + workoutTotals(w).volume, 0);
  const prsMap = prsPerWorkout(workouts);
  const prs = cur.reduce((a, w) => a + (prsMap[w.id] ?? 0), 0);
  const load = muscleLoad(cur, exercises, weekStart).total;
  const ranked = (Object.entries(load) as [Muscle, number][]).sort((a, b) => b[1] - a[1]);
  const topMuscle = ranked[0] && ranked[0][1] > 0 ? ranked[0][0] : null;
  const big: Muscle[] = ['Brust', 'Rücken', 'Schultern', 'Quadrizeps', 'Beinbeuger', 'Gesäß'];
  const missed = cur.length ? big.filter((m) => (load[m] ?? 0) < 1) : [];
  const best = cur.map((w, i) => ({ name: w.name ?? 'Training', volume: t[i].volume })).sort((a, b) => b.volume - a.volume)[0] ?? null;
  const volumeChange = prevVolume > 0 && volume > 0 ? Math.round(((volume - prevVolume) / prevVolume) * 100) : null;
  const message =
    cur.length === 0
      ? 'Keine Einheit in dieser Woche. Kein Problem – nächste Woche geht es weiter!'
      : goal > 0 && cur.length >= goal
        ? prs > 0
          ? 'Wochenziel geschafft und dazu neue Rekorde. Richtig stark!'
          : 'Wochenziel geschafft. Genau diese Konstanz bringt dich weiter!'
        : prs > 0
          ? 'Neue Rekorde gesetzt – deine Kraft wächst.'
          : 'Jede Einheit zählt. Versuch nächste Woche, dein Wochenziel zu treffen.';
  return {
    from: weekStart,
    to,
    workouts: cur.length,
    goal,
    sets: t.reduce((a, x) => a + x.sets, 0),
    minutes: t.reduce((a, x) => a + (x.minutes ?? 0), 0),
    volume,
    prs,
    volumeChange,
    topMuscle,
    missed,
    bestDay: best,
    message,
  };
}

// ---------- Jahresrückblick ----------

export interface YearStats {
  year: number;
  workouts: number;
  trainingDays: number;
  minutes: number;
  sets: number;
  reps: number;
  volume: number;
  prs: number;
  perMonth: number[]; // Einheiten je Monat
  bestMonth: number | null; // 0–11
  favorite: { exerciseId: string; sessions: number } | null;
  strongest: { exerciseId: string; e1rm: number } | null;
  longestStreak: number;
  topMuscle: Muscle | null;
  points: number;
  firstDate: string | null;
  favoriteWeekday: number | null; // 0 = Montag
}

export function yearStats(workouts: W[], exercises: Exercise[], year: number): YearStats {
  const from = new Date(year, 0, 1);
  const to = new Date(year + 1, 0, 1);
  const ws = finishedAsc(workouts).filter((w) => new Date(w.startedAt) >= from && new Date(w.startedAt) < to);
  const t = ws.map((w) => workoutTotals(w));
  const perMonth = Array.from({ length: 12 }, () => 0);
  const weekday = Array.from({ length: 7 }, () => 0);
  const days = new Set<string>();
  const sessions: Record<string, number> = {};
  const best: Record<string, number> = {};
  for (const w of ws) {
    const d = new Date(w.startedAt);
    perMonth[d.getMonth()]++;
    weekday[(d.getDay() + 6) % 7]++;
    days.add(d.toDateString());
    for (const e of w.entries) {
      const sets = workingSets(e.sets);
      if (!sets.length) continue;
      sessions[e.exerciseId] = (sessions[e.exerciseId] ?? 0) + 1;
      const top = Math.max(...sets.map((s) => estimated1RM(s.weight, s.reps, s.rir)));
      best[e.exerciseId] = Math.max(best[e.exerciseId] ?? 0, top);
    }
  }
  const prsMap = prsPerWorkout(workouts);
  const max = Math.max(...perMonth);
  const fav = Object.entries(sessions).sort((a, b) => b[1] - a[1])[0];
  const strong = Object.entries(best).sort((a, b) => b[1] - a[1])[0];
  const load = muscleLoad(ws, exercises, from).total;
  const top = (Object.entries(load) as [Muscle, number][]).sort((a, b) => b[1] - a[1])[0];
  const wdMax = Math.max(...weekday);
  return {
    year,
    workouts: ws.length,
    trainingDays: days.size,
    minutes: t.reduce((a, x) => a + (x.minutes ?? 0), 0),
    sets: t.reduce((a, x) => a + x.sets, 0),
    reps: t.reduce((a, x) => a + x.reps, 0),
    volume: t.reduce((a, x) => a + x.volume, 0),
    prs: ws.reduce((a, w) => a + (prsMap[w.id] ?? 0), 0),
    perMonth,
    bestMonth: max > 0 ? perMonth.indexOf(max) : null,
    favorite: fav ? { exerciseId: fav[0], sessions: fav[1] } : null,
    strongest: strong ? { exerciseId: strong[0], e1rm: strong[1] } : null,
    longestStreak: longestWeekStreak(ws),
    topMuscle: top && top[1] > 0 ? top[0] : null,
    points: ws.reduce((a, w) => a + workoutPoints(w, prsMap[w.id] ?? 0), 0),
    firstDate: ws[0]?.startedAt ?? null,
    favoriteWeekday: wdMax > 0 ? weekday.indexOf(wdMax) : null,
  };
}

/** Anschauliche Vergleiche für bewegte Tonnen. */
export function volumeComparison(kg: number): string {
  const things: [number, string, string][] = [
    [150000, 'Blauwal', 'Blauwale'],
    [6000, 'Elefant', 'Elefanten'],
    [1500, 'Auto', 'Autos'],
    [500, 'Konzertflügel', 'Konzertflügel'],
    [80, 'Mensch', 'Menschen'],
  ];
  for (const [w, one, many] of things) {
    const n = kg / w;
    if (n >= 1) {
      const r = n >= 10 ? Math.round(n) : Math.round(n * 10) / 10;
      return `so viel wie ${String(r).replace('.', ',')} ${r === 1 ? one : many}`;
    }
  }
  return '';
}
