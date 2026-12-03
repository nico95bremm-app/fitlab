// Körperfett-Schätzungen ohne Messgerät.
import type { Sex } from './calories.ts';

/**
 * US-Navy-Methode (Hodgdon & Beckett 1984), Maße in cm.
 * Männer: Hals und Bauch (auf Nabelhöhe). Frauen: zusätzlich Hüfte (breiteste Stelle).
 * Typische Abweichung etwa ±3–4 Prozentpunkte.
 */
export function navyBodyFat(sex: Sex, heightCm: number, neckCm: number, waistCm: number, hipCm?: number): number | null {
  if (!heightCm || !neckCm || !waistCm) return null;
  let v: number;
  if (sex === 'm') {
    if (waistCm <= neckCm) return null;
    v = 495 / (1.0324 - 0.19077 * Math.log10(waistCm - neckCm) + 0.15456 * Math.log10(heightCm)) - 450;
  } else {
    if (!hipCm || waistCm + hipCm <= neckCm) return null;
    v = 495 / (1.29579 - 0.35004 * Math.log10(waistCm + hipCm - neckCm) + 0.221 * Math.log10(heightCm)) - 450;
  }
  return v > 2 && v < 65 ? Math.round(v * 10) / 10 : null;
}

/** Aus BMI, Alter und Geschlecht (Deurenberg 1991). Grob, ±5 Prozentpunkte; ungenau bei viel Muskelmasse. */
export function bmiBodyFat(sex: Sex, weightKg: number, heightCm: number, ageYears: number): number | null {
  if (!weightKg || !heightCm) return null;
  const bmi = weightKg / (heightCm / 100) ** 2;
  const v = 1.2 * bmi + 0.23 * ageYears - 10.8 * (sex === 'm' ? 1 : 0) - 5.4;
  return Math.round(v * 10) / 10;
}

/** Körperform-Stufen zur Selbsteinschätzung per Bild. pct = Mitte der Spanne. */
export interface ShapeLevel {
  pct: number;
  range: string;
  title: string;
  text: string;
  /** 0 = sehr schlank … 1 = viel Bauch, steuert die Zeichnung */
  softness: number;
}

export const SHAPES: Record<Sex, ShapeLevel[]> = {
  m: [
    { pct: 8, range: '6–9 %', title: 'Sehr definiert', text: 'Bauchmuskeln klar sichtbar, Adern an Armen und Bauch, kaum Fett an den Hüften.', softness: 0 },
    { pct: 12, range: '10–13 %', title: 'Athletisch', text: 'Bauchmuskeln sichtbar, vor allem im Licht. Schultern und Arme wirken gezeichnet.', softness: 0.2 },
    { pct: 16, range: '14–17 %', title: 'Fit', text: 'Umriss der Bauchmuskeln nur angedeutet, flacher Bauch, leichte Polster an der Hüfte.', softness: 0.4 },
    { pct: 21, range: '18–23 %', title: 'Normal', text: 'Keine Bauchmuskeln sichtbar, weicher Bauch, kleine Hüftpolster.', softness: 0.6 },
    { pct: 27, range: '24–29 %', title: 'Weich', text: 'Bauch steht etwas vor, deutliche Polster an Hüfte und unterem Rücken.', softness: 0.8 },
    { pct: 33, range: '30 %+', title: 'Rund', text: 'Bauch deutlich gewölbt, Taille breiter als die Brust.', softness: 1 },
  ],
  w: [
    { pct: 16, range: '14–17 %', title: 'Sehr definiert', text: 'Bauchmuskeln sichtbar, Adern an den Armen, Hüfte und Po eher schmal.', softness: 0 },
    { pct: 20, range: '18–21 %', title: 'Athletisch', text: 'Bauch flach mit leichter Mittellinie, Beine und Schultern wirken gezeichnet.', softness: 0.2 },
    { pct: 24, range: '22–26 %', title: 'Fit', text: 'Flacher Bauch ohne sichtbare Muskeln, weiche Rundungen an Hüfte und Po.', softness: 0.4 },
    { pct: 29, range: '27–31 %', title: 'Normal', text: 'Weicher Bauch, mehr Rundung an Hüfte, Po und Oberschenkeln.', softness: 0.6 },
    { pct: 34, range: '32–36 %', title: 'Weich', text: 'Bauch steht etwas vor, deutliche Rundungen an Hüfte und Oberschenkeln.', softness: 0.8 },
    { pct: 40, range: '37 %+', title: 'Rund', text: 'Bauch deutlich gewölbt, Taille kaum noch schmaler als die Hüfte.', softness: 1 },
  ],
};

/** Einordnung eines Körperfettwerts (angelehnt an ACE-Kategorien). */
export function fatCategory(sex: Sex, pct: number): string {
  const t = sex === 'm' ? [6, 14, 18, 25] : [14, 21, 25, 32];
  if (pct < t[0]) return 'sehr niedrig';
  if (pct < t[1]) return 'athletisch';
  if (pct < t[2]) return 'fit';
  if (pct < t[3]) return 'durchschnittlich';
  return 'erhöht';
}
