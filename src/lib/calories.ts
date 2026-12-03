// Kalorienumsatz-Berechnung.
// Grundumsatz (BMR): Mifflin-St Jeor (1990) bzw. Katch-McArdle, wenn ein Körperfettwert vorliegt.
// Gesamtumsatz (TDEE): BMR × PAL (Alltagsaktivität ohne Training) + Trainingsumsatz über MET-Werte.

export type Sex = 'm' | 'w';

export interface PalOption {
  value: number;
  label: string;
  hint: string;
}

// PAL-Werte für den Alltag OHNE Sport (angelehnt an DGE-Referenzwerte).
export const PAL_OPTIONS: PalOption[] = [
  { value: 1.2, label: 'Kaum Bewegung', hint: 'überwiegend sitzend oder liegend' },
  { value: 1.4, label: 'Sitzend', hint: 'Bürojob, wenig Bewegung in der Freizeit' },
  { value: 1.6, label: 'Gemischt', hint: 'sitzend mit viel Gehen oder Stehen' },
  { value: 1.8, label: 'Überwiegend stehend', hint: 'z. B. Pflege, Verkauf, Handwerk' },
  { value: 2.0, label: 'Körperlich schwer', hint: 'z. B. Bau, Landwirtschaft' },
];

// Krafttraining, gemischte Übungen, kräftige Intensität (Compendium of Physical Activities 2024, ca. 5 MET).
export const STRENGTH_TRAINING_MET = 5.0;

export function bmrMifflin(sex: Sex, weightKg: number, heightCm: number, ageYears: number): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * ageYears;
  return sex === 'm' ? base + 5 : base - 161;
}

export function bmrKatchMcArdle(weightKg: number, bodyFatPct: number): number {
  const leanMass = weightKg * (1 - bodyFatPct / 100);
  return 370 + 21.6 * leanMass;
}

/** Netto-Mehrverbrauch pro Trainingseinheit (MET − 1, da der Ruheumsatz schon im BMR steckt). */
export function trainingKcalPerSession(weightKg: number, minutes: number, met = STRENGTH_TRAINING_MET): number {
  return (met - 1) * weightKg * (minutes / 60);
}

export interface EnergyInput {
  sex: Sex;
  weightKg: number;
  heightCm: number;
  ageYears: number;
  bodyFatPct?: number;
  pal: number;
  sessionsPerWeek: number;
  sessionMinutes: number;
}

export interface EnergyResult {
  bmr: number;
  bmrMethod: 'Mifflin-St Jeor' | 'Katch-McArdle';
  everyday: number;
  trainingPerDay: number;
  tdee: number;
  cut: number;
  bulk: number;
}

export function energyExpenditure(i: EnergyInput): EnergyResult {
  const useKatch = i.bodyFatPct != null && i.bodyFatPct > 3 && i.bodyFatPct < 60;
  const bmr = useKatch
    ? bmrKatchMcArdle(i.weightKg, i.bodyFatPct as number)
    : bmrMifflin(i.sex, i.weightKg, i.heightCm, i.ageYears);
  const everyday = bmr * i.pal;
  const trainingPerDay = (trainingKcalPerSession(i.weightKg, i.sessionMinutes) * i.sessionsPerWeek) / 7;
  const tdee = everyday + trainingPerDay;
  return {
    bmr: Math.round(bmr),
    bmrMethod: useKatch ? 'Katch-McArdle' : 'Mifflin-St Jeor',
    everyday: Math.round(everyday),
    trainingPerDay: Math.round(trainingPerDay),
    tdee: Math.round(tdee),
    // Moderates Defizit (~15 %) bzw. kleiner Überschuss (~7,5 %) für Muskelaufbau mit wenig Fettzunahme.
    cut: Math.round(tdee * 0.85),
    bulk: Math.round(tdee * 1.075),
  };
}

export function bmi(weightKg: number, heightCm: number): number {
  const m = heightCm / 100;
  return weightKg / (m * m);
}

export function ageFromBirthYear(birthYear: number, now = new Date()): number {
  return now.getFullYear() - birthYear;
}

// ---------------------------------------------------------------------------
// Optionale Zusatzangaben für eine genauere Schätzung
// ---------------------------------------------------------------------------

/** Intensität des Krafttrainings (Compendium of Physical Activities 2024). */
export const TRAINING_INTENSITY = [
  { value: 3.5, label: 'Locker', hint: 'lange Pausen, wenig Sätze nah am Limit' },
  { value: 5.0, label: 'Normal', hint: 'typisches Hypertrophie-Training' },
  { value: 6.0, label: 'Hart', hint: 'kurze Pausen, Supersätze, viele Grundübungen' },
];

/** Ausdauer-Arten mit typischen MET-Werten (Compendium 2024, gerundet). */
export const CARDIO_TYPES = [
  { value: 3.5, label: 'Gehen / Laufband' },
  { value: 5.0, label: 'Crosstrainer' },
  { value: 6.8, label: 'Radfahren' },
  { value: 8.0, label: 'Rudern / Schwimmen' },
  { value: 9.5, label: 'Joggen' },
];

/** Netto-kcal durch Schritte: ca. 0,5 kcal pro kg Körpergewicht und 1000 Schritte. */
export const stepsKcal = (steps: number, weightKg: number) => steps * weightKg * 0.0005;

export interface EnergyInputPlus extends EnergyInput {
  /** Ø Schritte pro Tag. Ersetzt dann die PAL-Schätzung für den Alltag. */
  steps?: number;
  /** MET für das Krafttraining (Standard 5). */
  trainingMet?: number;
  cardioMinutesPerWeek?: number;
  cardioMet?: number;
}

export interface EnergyResultPlus extends EnergyResult {
  cardioPerDay: number;
  everydayMethod: 'PAL' | 'Schritte';
  /** Wie viele Zusatzangaben genutzt wurden (0–3) – grobe Genauigkeitsanzeige. */
  precision: number;
}

/** Erweiterte Berechnung: Körperfett, Schritte, Trainingsintensität und Ausdauer sind optional. */
export function energyExpenditurePlus(i: EnergyInputPlus): EnergyResultPlus {
  const base = energyExpenditure(i);
  const bmr = base.bmr;
  const useSteps = i.steps != null && i.steps >= 500;
  // Schritte-Modus: Grundumsatz × 1,25 (Verdauung, Alltag ohne Gehen) + Schritte
  const everyday = useSteps ? bmr * 1.25 + stepsKcal(i.steps as number, i.weightKg) : base.everyday;
  const trainingPerDay = (trainingKcalPerSession(i.weightKg, i.sessionMinutes, i.trainingMet ?? STRENGTH_TRAINING_MET) * i.sessionsPerWeek) / 7;
  const cardioPerDay = i.cardioMinutesPerWeek ? ((i.cardioMet ?? 5) - 1) * i.weightKg * (i.cardioMinutesPerWeek / 60) / 7 : 0;
  const tdee = everyday + trainingPerDay + cardioPerDay;
  const precision = (base.bmrMethod === 'Katch-McArdle' ? 1 : 0) + (useSteps ? 1 : 0) + (i.trainingMet != null && i.trainingMet !== STRENGTH_TRAINING_MET ? 1 : 0);
  return {
    ...base,
    everyday: Math.round(everyday),
    everydayMethod: useSteps ? 'Schritte' : 'PAL',
    trainingPerDay: Math.round(trainingPerDay),
    cardioPerDay: Math.round(cardioPerDay),
    tdee: Math.round(tdee),
    cut: Math.round(tdee * 0.85),
    bulk: Math.round(tdee * 1.075),
    precision,
  };
}

// ---------------------------------------------------------------------------
// Ziele und Nährstoffverteilung (Empfehlungen, kein Tracking)
// ---------------------------------------------------------------------------

export type Goal = 'cut' | 'maintain' | 'bulk';
export const GOAL_LABEL: Record<Goal, string> = { cut: 'Abnehmen', maintain: 'Halten', bulk: 'Muskelaufbau' };

/** Abnahme-Tempo in % Körpergewicht pro Woche (0,5–1 % schützt Muskelmasse, Helms et al. 2014). */
export const CUT_RATES = [0.25, 0.5, 0.75, 1];
/** Kalorienüberschuss pro Tag für den Aufbau (Iraki et al. 2019: ca. +10–20 % bzw. +150–400 kcal). */
export const BULK_SURPLUS = [150, 250, 400];

const KCAL_PER_KG_FAT = 7700;

export function goalCalories(tdee: number, goal: Goal, weightKg: number, cutRatePct = 0.5, bulkSurplus = 250, bmr = 0) {
  if (goal === 'maintain') return { kcal: Math.round(tdee), delta: 0, weeklyKg: 0, belowBmr: false };
  if (goal === 'bulk') return { kcal: Math.round(tdee + bulkSurplus), delta: bulkSurplus, weeklyKg: (bulkSurplus * 7) / KCAL_PER_KG_FAT, belowBmr: false };
  const weeklyKg = (weightKg * cutRatePct) / 100;
  const deficit = (weeklyKg * KCAL_PER_KG_FAT) / 7;
  const kcal = Math.round(tdee - deficit);
  return { kcal, delta: -Math.round(deficit), weeklyKg: -weeklyKg, belowBmr: bmr > 0 && kcal < bmr };
}

export interface Macros {
  kcal: number;
  proteinG: number;
  fatG: number;
  carbsG: number;
  fiberG: number;
  waterL: number;
  proteinPerKg: number;
}

/**
 * Makros nach Ziel (ISSN Position Stand 2017, Helms et al. 2014, Morton et al. 2018):
 * Eiweiß Diät 2,2 g/kg, sonst 1,8 g/kg; Fett 25 % (Diät/Aufbau) bzw. 30 % (Halten), mindestens 0,6 g/kg;
 * Rest Kohlenhydrate. Bei starkem Übergewicht (BMI > 30) wird das Eiweiß auf das Gewicht bei BMI 25 bezogen.
 */
export function macrosFor(kcal: number, goal: Goal, weightKg: number, heightCm: number, trainingMinutesPerDay = 0): Macros {
  const refWeight = bmi(weightKg, heightCm) > 30 ? 25 * (heightCm / 100) ** 2 : weightKg;
  const proteinPerKg = goal === 'cut' ? 2.2 : 1.8;
  const proteinG = Math.round(refWeight * proteinPerKg);
  const fatPct = goal === 'maintain' ? 0.3 : 0.25;
  const fatG = Math.round(Math.max(kcal * fatPct / 9, weightKg * 0.6));
  const carbsG = Math.max(0, Math.round((kcal - proteinG * 4 - fatG * 9) / 4));
  const fiberG = Math.max(30, Math.round((kcal / 1000) * 14));
  const waterL = Math.round((weightKg * 0.035 + (trainingMinutesPerDay / 60) * 0.75) * 10) / 10;
  return { kcal, proteinG, fatG, carbsG, fiberG, waterL, proteinPerKg };
}

export interface Micro {
  name: string;
  amount: string;
  why: string;
  sources: string;
}

/** Referenzwerte der DGE für Erwachsene (25–50 Jahre), gerundet. Ergänzt um sportrelevante Hinweise. */
export function microsFor(sex: Sex, goal: Goal): Micro[] {
  const m = sex === 'm';
  const list: Micro[] = [
    { name: 'Vitamin D', amount: '20 µg (800 IE)', why: 'Knochen, Muskelfunktion – im Winter oft zu niedrig', sources: 'Sonne, fetter Fisch, Eier' },
    { name: 'Calcium', amount: '1000 mg', why: 'Knochen, Muskelkontraktion', sources: 'Milchprodukte, Mineralwasser, Grünkohl' },
    { name: 'Magnesium', amount: m ? '350 mg' : '300 mg', why: 'Energie­stoffwechsel, Muskel und Nerven', sources: 'Vollkorn, Nüsse, Hülsenfrüchte' },
    { name: 'Eisen', amount: m ? '11 mg' : '14–16 mg', why: 'Sauerstofftransport, Ausdauer', sources: 'Fleisch, Linsen, Haferflocken + Vitamin C' },
    { name: 'Zink', amount: m ? '14 mg' : '8 mg', why: 'Immunsystem, Testosteron, Regeneration', sources: 'Fleisch, Käse, Kürbiskerne' },
    { name: 'Kalium', amount: '4000 mg', why: 'Flüssigkeitshaushalt, Muskel', sources: 'Kartoffeln, Bananen, Gemüse' },
    { name: 'Natrium', amount: '≈ 1500 mg + Schweiß', why: 'Flüssigkeit, Pump – beim Schwitzen mehr', sources: 'Salz (bewusst, nicht übertrieben)' },
    { name: 'Jod', amount: '200 µg', why: 'Schilddrüse, Grundumsatz', sources: 'Jodsalz, Seefisch, Milch' },
    { name: 'Vitamin B12', amount: '4 µg', why: 'Blutbildung, Nerven – bei veganer Ernährung ergänzen', sources: 'Fleisch, Fisch, Eier, Milch' },
    { name: 'Folat', amount: '300 µg', why: 'Zellteilung, Blutbildung', sources: 'Blattgemüse, Hülsenfrüchte' },
    { name: 'Vitamin C', amount: m ? '110 mg' : '95 mg', why: 'Immunsystem, Eisenaufnahme', sources: 'Paprika, Zitrusfrüchte, Beeren' },
    { name: 'Omega-3 (EPA+DHA)', amount: '250–500 mg', why: 'Entzündungen, Herz – 1–2× Fisch pro Woche', sources: 'Lachs, Hering, Algenöl' },
    { name: 'Selen', amount: m ? '70 µg' : '60 µg', why: 'Zellschutz, Schilddrüse', sources: 'Paranüsse, Fisch, Eier' },
  ];
  if (goal === 'cut') {
    return list.map((x) =>
      ['Calcium', 'Eisen', 'Zink', 'Magnesium'].includes(x.name) ? { ...x, why: `${x.why} · in der Diät leicht zu knapp, bewusst einplanen` } : x,
    );
  }
  return list;
}
