// Rekorde, Kraftstandards, Erfolge und Berichte – alles aus den gespeicherten Einheiten berechnet.
import type { Exercise, Muscle } from '../data/exercises.ts';
import { estimated1RM, workingSets, type SetLog } from './progression.ts';
import { longestWeekStreak, prsPerWorkout } from './motivation.ts';
import { muscleLoad, workoutTotals } from './stats.ts';

interface W {
  id: string;
  startedAt: string;
  finishedAt?: string;
  entries: { exerciseId: string; sets: SetLog[] }[];
}

export interface Best {
  exerciseId: string;
  e1rm: number;
  weight: number;
  reps: number;
  date: string;
  maxWeight: number;
  maxReps: number;
  sessions: number;
}

/** Bestleistungen je Übung (bestes e1RM mit dem Satz dazu, schwerstes Gewicht, meiste Wdh.). */
export function bestByExercise(workouts: W[]): Record<string, Best> {
  const out: Record<string, Best> = {};
  for (const w of workouts) {
    if (!w.finishedAt) continue;
    for (const e of w.entries) {
      const sets = workingSets(e.sets);
      if (!sets.length) continue;
      const b = (out[e.exerciseId] ??= { exerciseId: e.exerciseId, e1rm: 0, weight: 0, reps: 0, date: w.startedAt, maxWeight: 0, maxReps: 0, sessions: 0 });
      b.sessions++;
      for (const s of sets) {
        const v = estimated1RM(s.weight, s.reps, s.rir);
        if (v > b.e1rm) Object.assign(b, { e1rm: v, weight: s.weight, reps: s.reps, date: w.startedAt });
        b.maxWeight = Math.max(b.maxWeight, s.weight);
        b.maxReps = Math.max(b.maxReps, s.reps);
      }
    }
  }
  return out;
}

export const LEVELS = ['Anfänger', 'Grundlagen', 'Fortgeschritten', 'Stark', 'Elite'] as const;

export type StandardGroup = 'Langhantel' | 'Maschinen' | 'Kabel' | 'Kurzhantel';
export const STANDARD_GROUPS: { key: StandardGroup; label: string; note?: string }[] = [
  { key: 'Langhantel', label: 'Langhantel' },
  { key: 'Maschinen', label: 'Maschinen', note: 'Steckgewicht- und Scheibenmaschinen. Maschinen unterscheiden sich je nach Hersteller stark (Hebel, Übersetzung). Vergleiche dich am besten an derselben Maschine.' },
  { key: 'Kabel', label: 'Kabelzug', note: 'Je nach Umlenkrolle zeigt der Stapel unterschiedliche Gewichte an.' },
  { key: 'Kurzhantel', label: 'Kurzhanteln', note: 'Gewicht einer Hantel, nicht beider zusammen.' },
];

/**
 * Kraftstandards als Vielfaches des Körpergewichts (geschätztes 1RM), Stufen Anfänger bis Elite.
 * Langhantel: gerundete Werte aus verbreiteten Kraftstandard-Tabellen.
 * Maschinen, Kabel, Kurzhanteln: grobe Richtwerte, angelehnt an große Sammlungen von Nutzerdaten
 * (z. B. Strength Level). Es gibt dafür keine wissenschaftlich festgelegten Normen.
 * Varianten derselben Bewegung zählen zusammen, gewertet wird das beste e1RM.
 */
export const STANDARDS: { key: string; label: string; group: StandardGroup; ids: string[]; m: number[]; w: number[] }[] = [
  { key: 'bench', label: 'Bankdrücken', group: 'Langhantel', ids: ['bench', 'smith-bench'], m: [0.5, 0.75, 1.25, 1.75, 2.0], w: [0.25, 0.5, 0.75, 1.0, 1.5] },
  { key: 'squat', label: 'Kniebeuge', group: 'Langhantel', ids: ['squat', 'ssb-squat', 'smith-squat'], m: [0.75, 1.25, 1.5, 2.25, 2.75], w: [0.5, 0.75, 1.25, 1.5, 2.0] },
  { key: 'deadlift', label: 'Kreuzheben', group: 'Langhantel', ids: ['deadlift', 'trap-bar', 'sumo-deadlift'], m: [1.0, 1.5, 2.0, 2.5, 3.0], w: [0.5, 1.0, 1.25, 1.75, 2.5] },
  { key: 'ohp', label: 'Schulterdrücken', group: 'Langhantel', ids: ['ohp', 'smith-ohp'], m: [0.35, 0.55, 0.8, 1.05, 1.35], w: [0.2, 0.35, 0.5, 0.75, 1.0] },
  { key: 'row', label: 'Langhantelrudern', group: 'Langhantel', ids: ['row', 'tbar-row', 'landmine-row'], m: [0.5, 0.75, 1.0, 1.5, 1.75], w: [0.25, 0.4, 0.65, 0.9, 1.2] },
  { key: 'hip-thrust', label: 'Hip Thrust', group: 'Langhantel', ids: ['hip-thrust', 'hip-thrust-machine'], m: [0.75, 1.25, 2.0, 2.75, 3.5], w: [0.75, 1.25, 1.75, 2.5, 3.25] },

  { key: 'legpress', label: 'Beinpresse', group: 'Maschinen', ids: ['legpress', 'plate-legpress', 'seated-legpress'], m: [1.0, 1.75, 2.75, 4.0, 5.25], w: [0.75, 1.25, 2.0, 3.0, 4.0] },
  { key: 'machine-squat', label: 'Hackenschmidt / Kniebeuge-Maschinen', group: 'Maschinen', ids: ['hack-squat', 'pendulum-squat', 'v-squat', 'belt-squat'], m: [0.75, 1.25, 2.0, 2.75, 3.5], w: [0.5, 1.0, 1.5, 2.0, 2.75] },
  { key: 'chest-press', label: 'Brustpresse', group: 'Maschinen', ids: ['chest-press', 'iso-chest-press', 'incline-machine-press', 'plate-incline-press', 'plate-decline-press'], m: [0.5, 0.75, 1.0, 1.5, 2.0], w: [0.25, 0.4, 0.6, 0.9, 1.25] },
  { key: 'machine-ohp', label: 'Schulterpresse', group: 'Maschinen', ids: ['machine-ohp', 'plate-shoulder-press'], m: [0.35, 0.55, 0.8, 1.15, 1.5], w: [0.2, 0.3, 0.5, 0.7, 0.95] },
  { key: 'pulldown', label: 'Latzug', group: 'Maschinen', ids: ['pulldown', 'pulldown-machine', 'plate-pulldown', 'iso-pulldown', 'close-pulldown', 'underhand-pulldown'], m: [0.5, 0.75, 1.0, 1.4, 1.75], w: [0.3, 0.45, 0.65, 0.9, 1.2] },
  { key: 'machine-row', label: 'Rudern (Maschine / Kabel)', group: 'Maschinen', ids: ['cable-row', 'seated-row-machine', 'chest-row', 'iso-row', 'plate-low-row', 'wide-cable-row'], m: [0.5, 0.75, 1.0, 1.4, 1.75], w: [0.3, 0.45, 0.65, 0.9, 1.2] },
  { key: 'leg-ext', label: 'Beinstrecker', group: 'Maschinen', ids: ['leg-ext'], m: [0.5, 0.75, 1.1, 1.6, 2.1], w: [0.35, 0.55, 0.85, 1.2, 1.6] },
  { key: 'leg-curl', label: 'Beinbeuger', group: 'Maschinen', ids: ['leg-curl', 'lying-leg-curl', 'plate-leg-curl'], m: [0.4, 0.6, 0.9, 1.25, 1.6], w: [0.3, 0.45, 0.65, 0.9, 1.2] },
  { key: 'fly', label: 'Butterfly', group: 'Maschinen', ids: ['fly'], m: [0.3, 0.55, 0.9, 1.3, 1.75], w: [0.15, 0.3, 0.5, 0.75, 1.0] },
  { key: 'calf', label: 'Wadenheben', group: 'Maschinen', ids: ['calf', 'standing-calf-machine', 'smith-calf'], m: [0.75, 1.25, 1.75, 2.5, 3.25], w: [0.5, 0.9, 1.3, 1.9, 2.5] },

  { key: 'pushdown', label: 'Trizepsdrücken', group: 'Kabel', ids: ['pushdown', 'rope-pushdown'], m: [0.25, 0.45, 0.7, 1.0, 1.3], w: [0.15, 0.25, 0.4, 0.6, 0.8] },
  { key: 'cable-curl', label: 'Bizepscurls am Kabel', group: 'Kabel', ids: ['cable-curl'], m: [0.2, 0.35, 0.55, 0.8, 1.05], w: [0.1, 0.2, 0.3, 0.45, 0.6] },

  { key: 'db-bench', label: 'Bankdrücken (KH)', group: 'Kurzhantel', ids: ['db-bench', 'incline-db'], m: [0.2, 0.35, 0.5, 0.7, 0.9], w: [0.1, 0.2, 0.3, 0.45, 0.6] },
  { key: 'db-ohp', label: 'Schulterdrücken (KH)', group: 'Kurzhantel', ids: ['db-ohp', 'arnold'], m: [0.15, 0.25, 0.4, 0.55, 0.7], w: [0.08, 0.15, 0.22, 0.32, 0.45] },
  { key: 'db-row', label: 'Rudern (KH)', group: 'Kurzhantel', ids: ['db-row'], m: [0.2, 0.35, 0.55, 0.75, 1.0], w: [0.1, 0.2, 0.3, 0.45, 0.6] },
  { key: 'db-curl', label: 'Bizepscurls (KH)', group: 'Kurzhantel', ids: ['curl', 'hammer-curl'], m: [0.1, 0.2, 0.3, 0.45, 0.6], w: [0.05, 0.1, 0.18, 0.25, 0.35] },
  { key: 'lateral', label: 'Seitheben (KH)', group: 'Kurzhantel', ids: ['lateral'], m: [0.05, 0.1, 0.17, 0.25, 0.35], w: [0.03, 0.06, 0.1, 0.15, 0.2] },
];

/** Stufe (0–4, −1 = darunter) und Fortschritt zur nächsten Stufe (0–1). */
export function strengthLevel(ratio: number, thresholds: number[]) {
  let lvl = -1;
  thresholds.forEach((t, i) => ratio >= t && (lvl = i));
  const lo = lvl < 0 ? 0 : thresholds[lvl];
  const hi = thresholds[lvl + 1];
  return { level: lvl, toNext: hi ? Math.min(1, (ratio - lo) / (hi - lo)) : 1, next: hi };
}

export interface Achievement {
  id: string;
  icon: string;
  title: string;
  text: string;
  done: boolean;
  progress: number; // 0–1
  group: 'Training' | 'Serien' | 'Rekorde' | 'Kraft' | 'Besonderes';
}

export function achievements(workouts: W[], bests: Record<string, Best>, bodyWeight?: number, perWeek = 3): Achievement[] {
  const fin = workouts.filter((w) => w.finishedAt);
  const n = fin.length;
  const volume = fin.reduce((a, w) => a + workoutTotals(w as never).volume, 0);
  // Serien-Abzeichen bleiben freigeschaltet: gewertet wird die längste Serie
  const streak = longestWeekStreak(fin);
  const goalRun = perWeek > 0 ? longestWeekStreak(fin, perWeek) : 0;
  const prMap = prsPerWorkout(fin);
  const prs = Object.values(prMap).reduce((a, x) => a + x, 0);
  const maxPrs = Math.max(0, ...Object.values(prMap));
  const hour = (w: W) => new Date(w.startedAt).getHours();
  const early = fin.filter((w) => hour(w) < 8).length;
  const late = fin.filter((w) => hour(w) >= 20).length;
  const weekend = fin.filter((w) => [0, 6].includes(new Date(w.startedAt).getDay())).length;
  const longest = Math.max(0, ...fin.map((w) => workoutTotals(w as never).sets));
  const e = (id: string) => Math.max(0, ...STANDARDS.find((s) => s.key === id)!.ids.map((x) => bests[x]?.e1rm ?? 0));
  const bw = bodyWeight ?? 0;
  const a = (group: Achievement['group'], id: string, icon: string, title: string, text: string, value: number, goal: number): Achievement => ({
    id,
    icon,
    title,
    text,
    group,
    done: value >= goal,
    progress: goal ? Math.min(1, value / goal) : 0,
  });
  return [
    a('Training', 'first', 'flag', 'Erster Schritt', 'Die erste Einheit abgeschlossen', n, 1),
    a('Training', 'ten', 'ribbon', 'Dranbleiber', '10 Einheiten geschafft', n, 10),
    a('Training', 'twentyfive', 'star', 'Am Ball', '25 Einheiten geschafft', n, 25),
    a('Training', 'fifty', 'medal', 'Gewohnheit', '50 Einheiten geschafft', n, 50),
    a('Training', 'hundred', 'trophy', 'Hundert', '100 Einheiten geschafft', n, 100),
    a('Training', 'vol10', 'barbell', '10 Tonnen', '10.000 kg Gesamtvolumen bewegt', volume, 10000),
    a('Training', 'vol100', 'barbell', '100 Tonnen', '100.000 kg Gesamtvolumen bewegt', volume, 100000),
    a('Training', 'vol1000', 'rocket', 'Tausend Tonnen', '1.000.000 kg Gesamtvolumen bewegt', volume, 1000000),
    a('Serien', 'streak2', 'flame-outline', 'Zwei am Stück', '2 Wochen in Folge trainiert', streak, 2),
    a('Serien', 'streak4', 'flame', 'Ein Monat am Stück', '4 Wochen in Folge trainiert', streak, 4),
    a('Serien', 'streak12', 'bonfire', 'Ein Quartal am Stück', '12 Wochen in Folge trainiert', streak, 12),
    a('Serien', 'streak26', 'bonfire', 'Halbes Jahr', '26 Wochen in Folge trainiert', streak, 26),
    a('Serien', 'goal4', 'checkmark-done-circle', 'Zielsicher', `4 Wochen in Folge das Wochenziel (${perWeek}×) erreicht`, goalRun, 4),
    a('Serien', 'goal12', 'checkmark-done-circle', 'Uhrwerk', `12 Wochen in Folge das Wochenziel (${perWeek}×) erreicht`, goalRun, 12),
    a('Rekorde', 'pr1', 'trophy-outline', 'Erster Rekord', 'Den ersten persönlichen Rekord aufgestellt', prs, 1),
    a('Rekorde', 'pr10', 'trophy', 'Rekordjäger', '10 persönliche Rekorde', prs, 10),
    a('Rekorde', 'pr50', 'trophy', 'Rekordmaschine', '50 persönliche Rekorde', prs, 50),
    a('Rekorde', 'pr3day', 'sparkles', 'Sahnetag', '3 Rekorde in einer Einheit', maxPrs, 3),
    a('Kraft', 'bench1', 'arrow-up-circle', 'Eigengewicht drücken', 'Bankdrücken: e1RM ≥ Körpergewicht', bw ? e('bench') : 0, bw || 1),
    a('Kraft', 'squat15', 'arrow-up-circle', 'Starke Beine', 'Kniebeuge: e1RM ≥ 1,5 × Körpergewicht', bw ? e('squat') : 0, bw * 1.5 || 1),
    a('Kraft', 'dead2', 'arrow-up-circle', 'Doppeltes Gewicht', 'Kreuzheben: e1RM ≥ 2 × Körpergewicht', bw ? e('deadlift') : 0, bw * 2 || 1),
    a('Kraft', 'legpress2', 'arrow-up-circle', 'Beinpresse-Profi', 'Beinpresse: e1RM ≥ 2 × Körpergewicht', bw ? e('legpress') : 0, bw * 2 || 1),
    a('Besonderes', 'variety', 'apps', 'Vielseitig', '20 verschiedene Übungen trainiert', Object.keys(bests).length, 20),
    a('Besonderes', 'early', 'sunny', 'Frühaufsteher', '5 Einheiten vor 8 Uhr begonnen', early, 5),
    a('Besonderes', 'late', 'moon', 'Nachteule', '5 Einheiten nach 20 Uhr begonnen', late, 5),
    a('Besonderes', 'weekend', 'calendar', 'Wochenendkrieger', '10 Einheiten am Wochenende', weekend, 10),
    a('Besonderes', 'marathon', 'hourglass', 'Ausdauer', 'Eine Einheit mit 25 oder mehr Arbeitssätzen', longest, 25),
  ];
}

export interface Report {
  workouts: number;
  minutes: number;
  sets: number;
  volume: number;
  muscles: Partial<Record<Muscle, number>>;
  prs: number;
  pushPull: { push: number; pull: number };
  upperLower: { upper: number; lower: number };
}

/** Zusammenfassung eines Zeitraums [from, to). */
export function periodReport(workouts: W[], exercises: Exercise[], from: Date, to: Date): Report {
  const inRange = workouts.filter((w) => w.finishedAt && new Date(w.startedAt) >= from && new Date(w.startedAt) < to);
  const t = inRange.map((w) => workoutTotals(w as never));
  const load = muscleLoad(inRange as never, exercises, from);
  const m = load.total;
  // Rekorde im Zeitraum: bestes e1RM einer Übung übertrifft alles davor
  const before = bestByExercise(workouts.filter((w) => new Date(w.startedAt) < from));
  const during = bestByExercise(inRange);
  const prs = Object.values(during).filter((b) => before[b.exerciseId] && b.e1rm > before[b.exerciseId].e1rm).length;
  const v = (k: Muscle) => m[k] ?? 0;
  return {
    workouts: inRange.length,
    minutes: t.reduce((a, x) => a + (x.minutes ?? 0), 0),
    sets: t.reduce((a, x) => a + x.sets, 0),
    volume: t.reduce((a, x) => a + x.volume, 0),
    muscles: m,
    prs,
    pushPull: { push: v('Brust') + v('Schultern') + v('Trizeps'), pull: v('Rücken') + v('Bizeps') },
    upperLower: {
      upper: v('Brust') + v('Rücken') + v('Schultern') + v('Bizeps') + v('Trizeps'),
      lower: v('Quadrizeps') + v('Beinbeuger') + v('Gesäß') + v('Waden'),
    },
  };
}

/** Prozenttabelle für den 1RM-Rechner: Gewicht und typische Wiederholungen bei x % vom Maximum. */
export function percentTable(oneRm: number, step = 2.5) {
  return [100, 95, 90, 85, 80, 75, 70, 65, 60, 50].map((p) => ({
    pct: p,
    weight: Math.round((oneRm * p) / 100 / step) * step,
    // Umkehrung der Epley-Formel: reps = 30 × (1/p − 1) + 1
    reps: p === 100 ? 1 : Math.max(1, Math.round(30 * (100 / p - 1))),
  }));
}
