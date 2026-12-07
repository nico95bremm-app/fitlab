import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { DEFAULT_EXERCISES, DEFAULT_PLANS, type Exercise } from '../data/exercises';
import type { Goal, Sex } from './calories';
import { suggestNext, type SetLog } from './progression';
import { warmupSets } from './stats';

// Vorschau-Version (nico95bremm-app.github.io/fitlab/vorschau/) speichert getrennt von der echten App.
// Beim ersten Öffnen übernimmt sie eine Kopie der echten Daten, ändert diese aber nie.
export const IS_PREVIEW = process.env.EXPO_PUBLIC_FITLAB_PREVIEW === '1';
const LIVE_KEY = 'fitlab-v1';
const STORE_KEY = IS_PREVIEW ? 'fitlab-vorschau' : LIVE_KEY;
const previewSafeStorage = {
  getItem: async (key: string) => {
    const own = await AsyncStorage.getItem(key);
    if (own != null || !IS_PREVIEW) return own;
    return AsyncStorage.getItem(LIVE_KEY);
  },
  setItem: (key: string, value: string) => AsyncStorage.setItem(key, value),
  removeItem: (key: string) => AsyncStorage.removeItem(key),
};

export interface Profile {
  name: string;
  sex: Sex;
  birthYear: number;
  heightCm: number;
  pal: number;
  sessionsPerWeek: number;
  sessionMinutes: number;
  barWeight: number;
  restTimer: boolean;
  /** Ernährungsziel für die Kalorien- und Nährstoffempfehlung */
  goal: Goal;
  cutRate: number; // % Körpergewicht pro Woche
  bulkSurplus: number; // kcal pro Tag
  // Optionale Angaben für eine genauere Schätzung
  bodyFatPct?: number;
  stepsPerDay?: number;
  trainingMet: number;
  cardioMinutes: number; // pro Woche
  cardioMet: number;
  /** Aufwärmsätze bei Grundübungen automatisch vorschlagen */
  autoWarmup: boolean;
  /** Große Tasten im Training */
  bigButtons: boolean;
  /** Bildschirm bleibt während des Trainings an */
  keepAwake: boolean;
  /** Erinnerungen an Trainingstage */
  remindersOn: boolean;
  /** Trainingstage für Erinnerungen, 0 = Montag … 6 = Sonntag */
  reminderDays: number[];
  /** Uhrzeit, z. B. "18:00" */
  reminderTime: string;
}

export interface Measurement {
  id: string;
  date: string; // ISO
  weightKg: number;
  bodyFatPct?: number;
  waistCm?: number;
  chestCm?: number;
  armCm?: number;
  thighCm?: number;
  hipCm?: number;
  neckCm?: number;
  restingHr?: number;
}

/** Tägliche Tagesform (1 = schlecht, 5 = sehr gut; Muskelkater 1 = keiner, 5 = stark). */
export interface Checkin {
  date: string; // YYYY-MM-DD
  sleepH?: number;
  energy?: number;
  soreness?: number;
  stress?: number;
  steps?: number;
}

export interface Plan {
  id: string;
  name: string;
  exerciseIds: string[];
  /** Index i = Übung i ist mit Übung i+1 zum Supersatz gekoppelt */
  links?: number[];
}

export interface Photo {
  id: string;
  date: string; // ISO
  pose: 'vorne' | 'seite' | 'hinten';
  uri: string; // data:-URI (verkleinert)
  weightKg?: number;
}

/** Laufendes Trainingsprogramm aus der Bibliothek */
export interface ActiveProgram {
  name: string;
  planIds: string[];
  startedAt: string;
  weeks: number;
  perWeek: number;
  /** Wochenplan Mo…So (Kürzel der Einheiten, leer = Ruhetag) */
  schedule?: string[];
}

export interface WorkoutEntry {
  exerciseId: string;
  sets: SetLog[];
  /** Gleiche Kennung = Supersatz/Zirkel */
  group?: string;
}

export interface Workout {
  id: string;
  name: string;
  planId?: string;
  startedAt: string;
  finishedAt?: string;
  entries: WorkoutEntry[];
  note?: string;
  /** Wie anstrengend war die Einheit insgesamt (1–10)? */
  rating?: number;
}

export interface BackupData {
  app: 'fitlab';
  version: number;
  exportedAt: string;
  profile: Profile;
  measurements: Measurement[];
  checkins: Checkin[];
  exercises: Exercise[];
  plans: Plan[];
  workouts: Workout[];
  exerciseNotes?: Record<string, string>;
  photos?: Photo[];
}

interface State {
  profile: Profile;
  measurements: Measurement[];
  checkins: Checkin[];
  exercises: Exercise[];
  plans: Plan[];
  workouts: Workout[]; // neueste zuerst
  activeWorkoutId: string | null;
  readArticles: string[];
  exerciseNotes: Record<string, string>;
  photos: Photo[];
  activeProgram: ActiveProgram | null;
  /** Wochenrückblick dieser Woche (Montag als YYYY-MM-DD) wurde weggeklickt */
  reviewDismissed: string | null;

  setProfile: (p: Partial<Profile>) => void;
  addMeasurement: (m: Omit<Measurement, 'id'>) => void;
  deleteMeasurement: (id: string) => void;
  upsertCheckin: (c: Checkin) => void;

  upsertExercise: (e: Exercise) => void;
  deleteExercise: (id: string) => void;
  upsertPlan: (p: Plan) => void;
  deletePlan: (id: string) => void;
  addPlans: (p: Plan[]) => void;

  startWorkout: (planId?: string) => string;
  /** Vergangenes Training nachtragen: wird direkt als abgeschlossen angelegt. */
  logPastWorkout: (o: { planId?: string; exerciseIds: string[]; name?: string; startedAt: string; minutes: number }) => string;
  setWorkoutTime: (workoutId: string, startedAt: string, minutes: number) => void;
  addExerciseToWorkout: (workoutId: string, exerciseId: string) => void;
  updateSet: (workoutId: string, entryIdx: number, setIdx: number, patch: Partial<SetLog>) => void;
  addSet: (workoutId: string, entryIdx: number) => void;
  addWarmups: (workoutId: string, entryIdx: number) => void;
  removeSet: (workoutId: string, entryIdx: number, setIdx: number) => void;
  removeEntry: (workoutId: string, entryIdx: number) => void;
  moveEntry: (workoutId: string, entryIdx: number, dir: -1 | 1) => void;
  updateWorkout: (workoutId: string, patch: Partial<Pick<Workout, 'note' | 'rating' | 'name'>>) => void;
  finishWorkout: (workoutId: string) => void;
  discardWorkout: (workoutId: string) => void;
  deleteWorkout: (workoutId: string) => void;

  markArticleRead: (id: string) => void;

  setExerciseNote: (exerciseId: string, note: string) => void;
  toggleGroupWithNext: (workoutId: string, entryIdx: number) => void;
  replaceExercise: (workoutId: string, entryIdx: number, exerciseId: string) => void;
  addPhoto: (p: Omit<Photo, 'id'>) => void;
  deletePhoto: (id: string) => void;
  startProgram: (p: { name: string; weeks: number; perWeek: number; plans: Plan[]; schedule?: string[] }) => void;
  endProgram: () => void;
  dismissReview: (weekKey: string) => void;

  exportData: () => BackupData;
  importData: (d: BackupData) => void;
  resetAll: () => void;
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Sätze dieser Übung aus abgeschlossenen Einheiten, neueste zuerst. */
export function exerciseHistory(workouts: Workout[], exerciseId: string, excludeWorkoutId?: string) {
  return workouts
    .filter((w) => w.finishedAt && w.id !== excludeWorkoutId)
    .flatMap((w) =>
      w.entries
        .filter((e) => e.exerciseId === exerciseId && e.sets.some((st) => st.done && !st.warmup))
        .map((e) => ({ workout: w, sets: e.sets })),
    );
}

/** Aufwärmsätze für eine Übung (nur Grundübungen mit genug Gewicht). */
export function warmupsFor(ex: Exercise | undefined, workWeight: number, barWeight: number): SetLog[] {
  if (!ex || ex.type !== 'compound' || workWeight <= 0) return [];
  const minW = ex.equipment === 'Langhantel' ? barWeight : 5;
  return warmupSets(workWeight, ex.increment ?? 2.5, minW).map((x) => ({ ...x, rir: null, done: false, warmup: true }));
}

function prefillSets(ex: Exercise, workouts: Workout[], done = false, warmups?: { barWeight: number }): SetLog[] {
  const hist = exerciseHistory(workouts, ex.id).map((h) => h.sets);
  const sug = suggestNext(hist, ex);
  const pre = warmups && sug ? warmupsFor(ex, sug.weight, warmups.barWeight) : [];
  return [...pre, ...Array.from({ length: ex.sets }, () => ({
    weight: sug?.weight ?? 0,
    reps: sug?.targetReps ?? ex.repMin,
    rir: null,
    // Nachgetragen: mit Vorschlag gleich abgehakt; ohne frühere Daten erst nach Eingabe abhaken
    done: done && !!sug,
  }))];
}

/** Supersatz-Kopplungen eines Plans auf die Einträge übertragen (fehlende Übungen werden übersprungen). */
function applyLinks(entries: WorkoutEntry[], ids: string[], links: number[] | undefined, exercises: Exercise[]) {
  if (!links?.length) return;
  const kept = ids.map((id, i) => ({ id, i })).filter((x) => exercises.some((e) => e.id === x.id));
  let g = 0;
  kept.forEach((x, k) => {
    if (links.includes(x.i) && kept[k + 1] && kept[k + 1].i === x.i + 1) {
      const id = entries[k].group ?? `g${++g}`;
      entries[k].group = id;
      entries[k + 1].group = id;
    }
  });
}

/** Neueste Einheit zuerst – wichtig, damit nachgetragene Trainings an der richtigen Stelle landen. */
export const sortWorkouts = (ws: Workout[]) => [...ws].sort((a, b) => b.startedAt.localeCompare(a.startedAt));

/** Nur Einheiten vor einem Zeitpunkt (für Vorschläge beim Nachtragen). */
const before = (ws: Workout[], iso: string) => ws.filter((w) => w.startedAt < iso);

const addMinutes = (iso: string, min: number) => new Date(new Date(iso).getTime() + min * 60000).toISOString();

const mapWorkout = (workouts: Workout[], id: string, fn: (w: Workout) => Workout) =>
  workouts.map((w) => (w.id === id ? fn(w) : w));
const mapEntry = (w: Workout, ei: number, fn: (e: WorkoutEntry) => WorkoutEntry): Workout => ({
  ...w,
  entries: w.entries.map((e, i) => (i === ei ? fn(e) : e)),
});

const DEFAULT_PROFILE: Profile = {
  name: '',
  sex: 'm',
  birthYear: 1995,
  heightCm: 180,
  pal: 1.4,
  sessionsPerWeek: 4,
  sessionMinutes: 60,
  barWeight: 20,
  restTimer: true,
  goal: 'maintain',
  cutRate: 0.5,
  bulkSurplus: 250,
  trainingMet: 5,
  cardioMinutes: 0,
  cardioMet: 5,
  autoWarmup: true,
  bigButtons: true,
  keepAwake: true,
  remindersOn: false,
  reminderDays: [0, 2, 4],
  reminderTime: '18:00',
};

const initialData = () => ({
  profile: DEFAULT_PROFILE,
  measurements: [] as Measurement[],
  checkins: [] as Checkin[],
  exercises: DEFAULT_EXERCISES,
  plans: DEFAULT_PLANS as Plan[],
  workouts: [] as Workout[],
  activeWorkoutId: null as string | null,
  readArticles: [] as string[],
  exerciseNotes: {} as Record<string, string>,
  photos: [] as Photo[],
  activeProgram: null as ActiveProgram | null,
  reviewDismissed: null as string | null,
});

/** Neue Standardübungen ergänzen und fehlende Felder (Muskeln, Pausen) bei alten ergänzen. */
function mergeExercises(saved: Exercise[] | undefined): Exercise[] {
  const list = (saved ?? []).map((e) => {
    const def = DEFAULT_EXERCISES.find((d) => d.id === e.id);
    return def ? { ...def, ...e, name: def.name, equipment: def.equipment, gym: def.gym, primary: e.primary ?? def.primary, secondary: e.secondary ?? def.secondary, rest: e.rest ?? def.rest, activation: e.activation ?? def.activation } : e;
  });
  for (const d of DEFAULT_EXERCISES) if (!list.some((e) => e.id === d.id)) list.push(d);
  return list;
}

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      ...initialData(),

      setProfile: (p) => set((s) => ({ profile: { ...s.profile, ...p } })),
      addMeasurement: (m) =>
        set((s) => ({
          measurements: [...s.measurements, { ...m, id: uid() }].sort((a, b) => a.date.localeCompare(b.date)),
        })),
      deleteMeasurement: (id) => set((s) => ({ measurements: s.measurements.filter((m) => m.id !== id) })),
      upsertCheckin: (c) =>
        set((s) => {
          const prev = s.checkins.find((x) => x.date === c.date);
          const merged = { ...prev, ...c };
          return {
            checkins: [...s.checkins.filter((x) => x.date !== c.date), merged].sort((a, b) => a.date.localeCompare(b.date)),
          };
        }),

      upsertExercise: (e) =>
        set((s) => ({
          exercises: s.exercises.some((x) => x.id === e.id)
            ? s.exercises.map((x) => (x.id === e.id ? e : x))
            : [...s.exercises, e],
        })),
      deleteExercise: (id) =>
        set((s) => ({
          exercises: s.exercises.filter((e) => e.id !== id),
          plans: s.plans.map((p) => ({ ...p, exerciseIds: p.exerciseIds.filter((x) => x !== id) })),
        })),
      upsertPlan: (p) =>
        set((s) => ({
          plans: s.plans.some((x) => x.id === p.id) ? s.plans.map((x) => (x.id === p.id ? p : x)) : [...s.plans, p],
        })),
      deletePlan: (id) => set((s) => ({ plans: s.plans.filter((p) => p.id !== id) })),
      addPlans: (ps) => set((s) => ({ plans: [...s.plans, ...ps.map((p) => ({ ...p, id: `${p.id}-${uid()}` }))] })),

      startWorkout: (planId) => {
        const s = get();
        if (s.activeWorkoutId && s.workouts.some((w) => w.id === s.activeWorkoutId)) return s.activeWorkoutId;
        const plan = s.plans.find((p) => p.id === planId);
        const entries: WorkoutEntry[] = (plan?.exerciseIds ?? [])
          .map((id) => s.exercises.find((e) => e.id === id))
          .filter((e): e is Exercise => !!e)
          .map((e) => ({ exerciseId: e.id, sets: prefillSets(e, s.workouts, false, s.profile.autoWarmup ? s.profile : undefined) }) as WorkoutEntry);
        applyLinks(entries, plan?.exerciseIds ?? [], plan?.links, s.exercises);
        const w: Workout = {
          id: uid(),
          name: plan?.name ?? 'Freies Training',
          planId,
          startedAt: new Date().toISOString(),
          entries,
        };
        set({ workouts: [w, ...s.workouts], activeWorkoutId: w.id });
        return w.id;
      },
      logPastWorkout: ({ planId, exerciseIds, name, startedAt, minutes }) => {
        const s = get();
        const plan = s.plans.find((p) => p.id === planId);
        const prior = before(s.workouts, startedAt);
        const entries: WorkoutEntry[] = exerciseIds
          .map((id) => s.exercises.find((e) => e.id === id))
          .filter((e): e is Exercise => !!e)
          .map((e) => ({ exerciseId: e.id, sets: prefillSets(e, prior, true) }));
        const w: Workout = {
          id: uid(),
          name: name || plan?.name || 'Freies Training',
          planId,
          startedAt,
          finishedAt: addMinutes(startedAt, minutes),
          entries,
        };
        set({ workouts: sortWorkouts([w, ...s.workouts]) });
        return w.id;
      },
      setWorkoutTime: (workoutId, startedAt, minutes) =>
        set((s) => ({
          workouts: sortWorkouts(
            mapWorkout(s.workouts, workoutId, (w) => ({ ...w, startedAt, finishedAt: w.finishedAt ? addMinutes(startedAt, minutes) : undefined })),
          ),
        })),
      addExerciseToWorkout: (workoutId, exerciseId) => {
        const s = get();
        const ex = s.exercises.find((e) => e.id === exerciseId);
        const w0 = s.workouts.find((w) => w.id === workoutId);
        if (!ex || !w0) return;
        // Nachträglich (abgeschlossene Einheit): Vorschlag aus der Zeit davor, Sätze gleich als erledigt
        const past = !!w0.finishedAt;
        const sets = prefillSets(ex, past ? before(s.workouts, w0.startedAt) : s.workouts, past, !past && s.profile.autoWarmup ? s.profile : undefined);
        set({
          workouts: mapWorkout(s.workouts, workoutId, (w) => ({
            ...w,
            entries: [...w.entries, { exerciseId, sets }],
          })),
        });
      },
      updateSet: (workoutId, ei, si, patch) =>
        set((s) => ({
          workouts: mapWorkout(s.workouts, workoutId, (w) =>
            mapEntry(w, ei, (e) => ({ ...e, sets: e.sets.map((st, j) => (j === si ? { ...st, ...patch } : st)) })),
          ),
        })),
      addSet: (workoutId, ei) =>
        set((s) => ({
          workouts: mapWorkout(s.workouts, workoutId, (w) =>
            mapEntry(w, ei, (e) => {
              const last = [...e.sets].reverse().find((x) => !x.warmup) ?? e.sets[e.sets.length - 1];
              return { ...e, sets: [...e.sets, { weight: last?.weight ?? 0, reps: last?.reps ?? 8, rir: null, done: !!w.finishedAt }] };
            }),
          ),
        })),
      addWarmups: (workoutId, ei) => {
        const s = get();
        set({
          workouts: mapWorkout(s.workouts, workoutId, (w) =>
            mapEntry(w, ei, (e) => {
              const ex = s.exercises.find((x) => x.id === e.exerciseId);
              const work = Math.max(0, ...e.sets.filter((x) => !x.warmup).map((x) => x.weight));
              const ws = warmupsFor(ex, work, s.profile.barWeight);
              return { ...e, sets: [...ws, ...e.sets.filter((x) => !x.warmup)] };
            }),
          ),
        });
      },
      removeSet: (workoutId, ei, si) =>
        set((s) => ({
          workouts: mapWorkout(s.workouts, workoutId, (w) => mapEntry(w, ei, (e) => ({ ...e, sets: e.sets.filter((_, j) => j !== si) }))),
        })),
      removeEntry: (workoutId, ei) =>
        set((s) => ({
          workouts: mapWorkout(s.workouts, workoutId, (w) => ({ ...w, entries: w.entries.filter((_, i) => i !== ei) })),
        })),
      moveEntry: (workoutId, ei, dir) =>
        set((s) => ({
          workouts: mapWorkout(s.workouts, workoutId, (w) => {
            const j = ei + dir;
            if (j < 0 || j >= w.entries.length) return w;
            const entries = [...w.entries];
            [entries[ei], entries[j]] = [entries[j], entries[ei]];
            return { ...w, entries };
          }),
        })),
      updateWorkout: (workoutId, patch) =>
        set((s) => ({ workouts: mapWorkout(s.workouts, workoutId, (w) => ({ ...w, ...patch })) })),
      finishWorkout: (workoutId) =>
        set((s) => ({
          workouts: mapWorkout(s.workouts, workoutId, (w) => ({ ...w, finishedAt: new Date().toISOString() })),
          activeWorkoutId: null,
        })),
      discardWorkout: (workoutId) =>
        set((s) => ({ workouts: s.workouts.filter((w) => w.id !== workoutId), activeWorkoutId: null })),
      deleteWorkout: (workoutId) =>
        set((s) => ({
          workouts: s.workouts.filter((w) => w.id !== workoutId),
          activeWorkoutId: s.activeWorkoutId === workoutId ? null : s.activeWorkoutId,
        })),

      setExerciseNote: (exerciseId, note) =>
        set((s) => {
          const next = { ...s.exerciseNotes };
          if (note.trim()) next[exerciseId] = note;
          else delete next[exerciseId];
          return { exerciseNotes: next };
        }),
      toggleGroupWithNext: (workoutId, ei) =>
        set((s) => ({
          workouts: mapWorkout(s.workouts, workoutId, (w) => {
            const a = w.entries[ei];
            const b = w.entries[ei + 1];
            if (!a || !b) return w;
            const entries = [...w.entries];
            if (a.group && a.group === b.group) {
              // Kopplung lösen: ab b neue Gruppe (oder keine, falls allein)
              const rest = entries.slice(ei + 1).filter((e) => e.group === a.group).length;
              const newId = rest > 1 ? uid() : undefined;
              for (let k = ei + 1; k < entries.length && entries[k].group === a.group; k++) entries[k] = { ...entries[k], group: newId };
              if (entries.filter((e) => e.group === a.group).length < 2) entries[ei] = { ...entries[ei], group: undefined };
            } else {
              const id = a.group ?? b.group ?? uid();
              const old = b.group;
              entries[ei] = { ...a, group: id };
              for (let k = ei + 1; k < entries.length; k++) {
                if (k === ei + 1 || (old && entries[k].group === old)) entries[k] = { ...entries[k], group: id };
                else break;
              }
            }
            return { ...w, entries };
          }),
        })),
      replaceExercise: (workoutId, ei, exerciseId) => {
        const s = get();
        const ex = s.exercises.find((e) => e.id === exerciseId);
        const w0 = s.workouts.find((w) => w.id === workoutId);
        if (!ex || !w0) return;
        const past = !!w0.finishedAt;
        const fresh = prefillSets(ex, past ? before(s.workouts, w0.startedAt) : s.workouts, past, !past && s.profile.autoWarmup ? s.profile : undefined);
        set({
          workouts: mapWorkout(s.workouts, workoutId, (w) =>
            mapEntry(w, ei, (e) => ({ ...e, exerciseId, sets: e.sets.some((x) => x.done) ? e.sets : fresh })),
          ),
        });
      },
      addPhoto: (p) => set((s) => ({ photos: [...s.photos, { ...p, id: uid() }].sort((a, b) => a.date.localeCompare(b.date)) })),
      deletePhoto: (id) => set((s) => ({ photos: s.photos.filter((p) => p.id !== id) })),
      startProgram: ({ name, weeks, perWeek, plans, schedule }) =>
        set((s) => {
          const created = plans.map((p) => ({ ...p, id: `${p.id}-${uid()}` }));
          return {
            plans: [...created, ...s.plans],
            activeProgram: { name, weeks, perWeek, schedule, planIds: created.map((p) => p.id), startedAt: new Date().toISOString() },
          };
        }),
      endProgram: () => set({ activeProgram: null }),
      dismissReview: (weekKey) => set({ reviewDismissed: weekKey }),

      markArticleRead: (id) =>
        set((s) => (s.readArticles.includes(id) ? s : { readArticles: [...s.readArticles, id] })),

      exportData: () => {
        const s = get();
        return {
          app: 'fitlab',
          version: 3,
          exportedAt: new Date().toISOString(),
          profile: s.profile,
          measurements: s.measurements,
          checkins: s.checkins,
          exercises: s.exercises,
          plans: s.plans,
          workouts: s.workouts,
          exerciseNotes: s.exerciseNotes,
          photos: s.photos,
        };
      },
      importData: (d) => {
        if (d?.app !== 'fitlab' || !Array.isArray(d.workouts)) throw new Error('Keine gültige FitLab-Sicherung');
        set({
          profile: { ...DEFAULT_PROFILE, ...d.profile },
          measurements: d.measurements ?? [],
          checkins: d.checkins ?? [],
          exercises: mergeExercises(d.exercises),
          plans: d.plans ?? DEFAULT_PLANS,
          workouts: d.workouts,
          exerciseNotes: d.exerciseNotes ?? {},
          photos: d.photos ?? [],
          activeWorkoutId: null,
        });
      },
      resetAll: () => set(initialData()),
    }),
    {
      name: STORE_KEY,
      storage: createJSONStorage(() => previewSafeStorage),
      version: 6,
      // Neue Profilfelder bekommen immer ihre Standardwerte – auch ohne Versionssprung
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<State>;
        return { ...current, ...p, profile: { ...DEFAULT_PROFILE, ...current.profile, ...p.profile } };
      },
      migrate: (persisted: unknown) => {
        const p = (persisted ?? {}) as Partial<State>;
        return {
          ...p,
          profile: { ...DEFAULT_PROFILE, ...p.profile },
          checkins: p.checkins ?? [],
          exercises: mergeExercises(p.exercises),
        } as State;
      },
    },
  ),
);
