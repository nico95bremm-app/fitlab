// Automatische Gewichtsanpassung.
//
// Grundlage: Doppelprogression im Wiederholungsbereich kombiniert mit RIR-basierter
// Autoregulation (Helms et al. 2016; Zourdos et al. 2016). Ziel ist, nahe am Muskelversagen
// zu trainieren (ca. 1–3 Wiederholungen im Tank), weil das für Hypertrophie ähnlich wirksam
// ist wie Training bis zum Versagen, aber weniger ermüdet (Refalo et al. 2023).
//
// Regeln (pro Übung, auf Basis der letzten Einheit):
// 1. Alle Arbeitssätze erreichen das obere Ende des Wiederholungsbereichs und der Satz war
//    nicht zu schwer (RIR >= Ziel-RIR - 1)  →  Gewicht erhöhen.
//    War es deutlich zu leicht (Ø RIR >= Ziel-RIR + 3) → doppelte Steigerung.
// 2. Ein Satz fällt unter das untere Ende:
//    - erstmals → Gewicht halten
//    - zweimal in Folge → Gewicht um ca. 10 % senken (Mini-Deload).
// 3. Sonst → Gewicht halten und eine Wiederholung mehr anpeilen.

export interface SetLog {
  weight: number;
  reps: number;
  rir: number | null; // Wiederholungen im Tank; null = nicht angegeben
  done: boolean;
  /** Aufwärmsatz: zählt nicht für Progression, Rekorde und Volumen. */
  warmup?: boolean;
}

export interface ProgressionConfig {
  repMin: number;
  repMax: number;
  targetRir: number;
  increment: number; // kleinste sinnvolle Steigerung in kg
}

export type ProgressionAction = 'increase' | 'increase-big' | 'hold' | 'deload' | 'start';

export interface Suggestion {
  weight: number;
  targetReps: number;
  action: ProgressionAction;
  reason: string;
}

export function roundTo(value: number, step: number): number {
  if (step <= 0) return value;
  return Math.round(value / step) * step;
}

/** Geschätztes 1RM nach Epley, RIR zählt als zusätzliche mögliche Wiederholungen. */
export function estimated1RM(weight: number, reps: number, rir: number | null = 0): number {
  const repsToFailure = reps + (rir ?? 0);
  if (weight <= 0 || reps <= 0) return 0;
  if (repsToFailure <= 1) return weight;
  return weight * (1 + repsToFailure / 30);
}

export function workingSets(sets: SetLog[]): SetLog[] {
  return sets.filter((s) => s.done && !s.warmup && s.reps > 0 && s.weight > 0);
}

/**
 * @param history Einheiten dieser Übung, die neueste zuerst. Jede Einheit = Liste von Sätzen.
 */
export function suggestNext(history: SetLog[][], cfg: ProgressionConfig): Suggestion | null {
  const sessions = history.map(workingSets).filter((s) => s.length > 0);
  if (sessions.length === 0) return null;

  const last = sessions[0];
  // Maßgeblich ist das am häufigsten verwendete (Arbeits-)Gewicht, im Zweifel das höchste.
  const weight = Math.max(...last.map((s) => s.weight));
  const top = last.filter((s) => s.weight === weight);
  const rirs = top.map((s) => s.rir).filter((r): r is number => r != null);
  const avgRir = rirs.length ? rirs.reduce((a, b) => a + b, 0) / rirs.length : null;

  const allAtTop = top.every((s) => s.reps >= cfg.repMax);
  const anyBelow = top.some((s) => s.reps < cfg.repMin);

  if (allAtTop && (avgRir == null || avgRir >= cfg.targetRir - 1)) {
    const big = avgRir != null && avgRir >= cfg.targetRir + 3;
    const inc = cfg.increment * (big ? 2 : 1);
    return {
      weight: roundTo(weight + inc, cfg.increment),
      targetReps: cfg.repMin,
      action: big ? 'increase-big' : 'increase',
      reason: big
        ? `Alle Sätze mit ${cfg.repMax}+ Wdh. und viel Luft (Ø ${avgRir!.toFixed(1)} RIR) – doppelte Steigerung.`
        : `Alle Sätze mit ${cfg.repMax}+ Wdh. geschafft – Gewicht steigt um ${fmt(inc)} kg.`,
    };
  }

  if (anyBelow) {
    const prev = sessions[1];
    const prevWeight = prev ? Math.max(...prev.map((s) => s.weight)) : null;
    const prevBelow =
      prev != null &&
      prevWeight === weight &&
      prev.filter((s) => s.weight === prevWeight).some((s) => s.reps < cfg.repMin);
    if (prevBelow) {
      const reduced = Math.max(cfg.increment, roundTo(weight * 0.9, cfg.increment));
      return {
        weight: reduced,
        targetReps: cfg.repMax,
        action: 'deload',
        reason: `Zweimal in Folge unter ${cfg.repMin} Wdh. – Gewicht ca. 10 % runter, dann neu aufbauen.`,
      };
    }
    return {
      weight,
      targetReps: cfg.repMin,
      action: 'hold',
      reason: `Unter ${cfg.repMin} Wdh. – Gewicht bleibt, Ziel ist zuerst ${cfg.repMin} Wdh. pro Satz.`,
    };
  }

  const minReps = Math.min(...top.map((s) => s.reps));
  const targetReps = Math.min(cfg.repMax, minReps + 1);
  return {
    weight,
    targetReps,
    action: 'hold',
    reason: `Im Bereich ${cfg.repMin}–${cfg.repMax}. Gewicht bleibt, peile ${targetReps} Wdh. pro Satz an.`,
  };
}

export function fmt(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0+$/, '').replace('.', ',');
}
