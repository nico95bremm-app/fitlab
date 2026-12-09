export type ExerciseType = 'compound' | 'isolation';
export type Equipment = 'Langhantel' | 'Kurzhantel' | 'Maschine' | 'Scheibenmaschine' | 'Kabel' | 'Körpergewicht' | 'Multipresse' | 'Spezialstange';
/** Maschine = mit Steckgewicht, Scheibenmaschine = mit Hantelscheiben beladen (Plate-Loaded). */
export const EQUIPMENT: Equipment[] = ['Langhantel', 'Kurzhantel', 'Maschine', 'Scheibenmaschine', 'Kabel', 'Multipresse', 'Körpergewicht', 'Spezialstange'];

/** standard = gibt es in praktisch jedem Studio, spezial = nur in gut ausgestatteten Studios. */
export type GymLevel = 'standard' | 'spezial';
export const GYM_LEVEL_LABEL: Record<GymLevel, string> = { standard: 'In jedem Gym', spezial: 'Spezialgerät' };

export const MUSCLES = [
  'Brust',
  'Rücken',
  'Schultern',
  'Bizeps',
  'Trizeps',
  'Quadrizeps',
  'Beinbeuger',
  'Gesäß',
  'Waden',
  'Bauch',
] as const;
export type Muscle = (typeof MUSCLES)[number];

export interface Exercise {
  id: string;
  name: string;
  /** Anzeige-Text, z. B. "Brust" */
  muscle: string;
  primary?: Muscle;
  /** Mittrainierte Muskeln zählen im Wochenvolumen als halber Satz. */
  secondary?: Muscle[];
  equipment?: Equipment;
  /** Fehlt es, gilt die Übung als Standard (in jedem Gym möglich). */
  gym?: GymLevel;
  type: ExerciseType;
  repMin: number;
  repMax: number;
  targetRir: number;
  increment: number;
  sets: number;
  /** Beanspruchung je Muskel (0–1). Fehlt sie, gilt Hauptmuskel 1, mitarbeitende Muskeln 0,5. */
  activation?: Partial<Record<Muscle, number>>;
  /** Satzpause in Sekunden */
  rest?: number;
  custom?: boolean;
}

type Opt = { inc?: number; sec?: Muscle[]; eq?: Equipment; sp?: boolean };

const c = (id: string, name: string, primary: Muscle, o: Opt = {}): Exercise => ({
  id,
  name,
  muscle: primary,
  primary,
  secondary: o.sec,
  equipment: o.eq ?? 'Langhantel',
  gym: o.sp ? 'spezial' : 'standard',
  type: 'compound',
  repMin: 6,
  repMax: 10,
  targetRir: 2,
  increment: o.inc ?? 2.5,
  sets: 3,
  rest: 150,
});
const i = (id: string, name: string, primary: Muscle, o: Opt = {}): Exercise => ({
  id,
  name,
  muscle: primary,
  primary,
  secondary: o.sec,
  equipment: o.eq ?? 'Maschine',
  gym: o.sp ? 'spezial' : 'standard',
  type: 'isolation',
  repMin: 10,
  repMax: 15,
  targetRir: 1,
  increment: o.inc ?? 2.5,
  sets: 3,
  rest: 90,
});

// Standardwerte: Grundübungen 6–10 Wdh. bei ~2 RIR, Isolationsübungen 10–15 Wdh. bei ~1 RIR.
// Alles ist pro Übung anpassbar.
export const DEFAULT_EXERCISES: Exercise[] = [
  // Beine
  c('squat', 'Kniebeuge', 'Quadrizeps', { sec: ['Gesäß'] }),
  c('front-squat', 'Frontkniebeuge', 'Quadrizeps', { sec: ['Gesäß'] }),
  c('hack-squat', 'Hackenschmidt (Scheiben)', 'Quadrizeps', { inc: 5, eq: 'Scheibenmaschine', sec: ['Gesäß'], sp: true }),
  c('legpress', 'Beinpresse', 'Quadrizeps', { inc: 5, eq: 'Maschine', sec: ['Gesäß'] }),
  c('split-squat', 'Bulgarian Split Squat', 'Quadrizeps', { inc: 2, eq: 'Kurzhantel', sec: ['Gesäß'] }),
  c('deadlift', 'Kreuzheben', 'Rücken', { inc: 5, sec: ['Gesäß', 'Beinbeuger'] }),
  c('rdl', 'Rumänisches Kreuzheben', 'Beinbeuger', { sec: ['Gesäß', 'Rücken'] }),
  c('hip-thrust', 'Hip Thrust', 'Gesäß', { inc: 5, sec: ['Beinbeuger'] }),
  i('leg-ext', 'Beinstrecker', 'Quadrizeps'),
  i('leg-curl', 'Beinbeuger (sitzend)', 'Beinbeuger'),
  i('lying-leg-curl', 'Beinbeuger (liegend)', 'Beinbeuger'),
  i('adductor', 'Adduktoren-Maschine', 'Gesäß'),
  i('calf', 'Wadenheben stehend', 'Waden', { inc: 5 }),
  i('seated-calf', 'Wadenheben sitzend', 'Waden', { sp: true }),
  // Brust
  c('bench', 'Bankdrücken', 'Brust', { sec: ['Trizeps', 'Schultern'] }),
  c('incline-bench', 'Schrägbankdrücken (LH)', 'Brust', { sec: ['Trizeps', 'Schultern'] }),
  c('incline-db', 'Schrägbankdrücken (KH)', 'Brust', { inc: 2, eq: 'Kurzhantel', sec: ['Trizeps', 'Schultern'] }),
  c('db-bench', 'Bankdrücken (KH)', 'Brust', { inc: 2, eq: 'Kurzhantel', sec: ['Trizeps', 'Schultern'] }),
  c('chest-press', 'Brustpresse', 'Brust', { eq: 'Maschine', sec: ['Trizeps'] }),
  c('dips', 'Dips (Zusatzgewicht)', 'Brust', { eq: 'Körpergewicht', sec: ['Trizeps'] }),
  i('fly', 'Butterfly', 'Brust'),
  i('cable-fly', 'Kabelzug-Fliegende', 'Brust', { eq: 'Kabel' }),
  // Rücken
  c('row', 'Langhantelrudern', 'Rücken', { sec: ['Bizeps'] }),
  c('db-row', 'Einarmiges KH-Rudern', 'Rücken', { inc: 2, eq: 'Kurzhantel', sec: ['Bizeps'] }),
  c('cable-row', 'Rudern am Kabel', 'Rücken', { eq: 'Kabel', sec: ['Bizeps'] }),
  c('chest-row', 'Rudermaschine (Brustauflage)', 'Rücken', { eq: 'Maschine', sec: ['Bizeps'], sp: true }),
  c('pulldown', 'Latzug', 'Rücken', { eq: 'Kabel', sec: ['Bizeps'] }),
  c('pullup', 'Klimmzug (Zusatzgewicht)', 'Rücken', { eq: 'Körpergewicht', sec: ['Bizeps'] }),
  i('pullover', 'Überzüge am Kabel', 'Rücken', { eq: 'Kabel' }),
  // Schultern
  c('ohp', 'Schulterdrücken (LH)', 'Schultern', { sec: ['Trizeps'] }),
  c('db-ohp', 'Schulterdrücken (KH)', 'Schultern', { inc: 2, eq: 'Kurzhantel', sec: ['Trizeps'] }),
  i('lateral', 'Seitheben (KH)', 'Schultern', { inc: 1, eq: 'Kurzhantel' }),
  i('cable-lateral', 'Seitheben am Kabel', 'Schultern', { inc: 1.25, eq: 'Kabel' }),
  i('reverse-fly', 'Reverse Butterfly', 'Schultern', { sec: ['Rücken'] }),
  i('face-pull', 'Face Pulls', 'Schultern', { eq: 'Kabel', sec: ['Rücken'] }),
  // Arme
  i('curl', 'Bizepscurls (KH)', 'Bizeps', { inc: 1, eq: 'Kurzhantel' }),
  i('bb-curl', 'Bizepscurls (SZ-Stange)', 'Bizeps', { inc: 2.5, eq: 'Langhantel' }),
  i('incline-curl', 'Schrägbank-Curls', 'Bizeps', { inc: 1, eq: 'Kurzhantel' }),
  i('hammer-curl', 'Hammercurls', 'Bizeps', { inc: 1, eq: 'Kurzhantel' }),
  i('preacher', 'Scottcurls', 'Bizeps'),
  i('overhead-tri', 'Trizepsdrücken über Kopf', 'Trizeps', { eq: 'Kabel' }),
  i('pushdown', 'Trizepsdrücken am Kabel', 'Trizeps', { eq: 'Kabel' }),
  i('skullcrusher', 'French Press (SZ)', 'Trizeps', { eq: 'Langhantel' }),
  // Bauch
  i('cable-crunch', 'Kabel-Crunches', 'Bauch', { eq: 'Kabel' }),
  i('leg-raise', 'Beinheben hängend', 'Bauch', { inc: 1, eq: 'Körpergewicht' }),

  // Weitere Standardübungen (in fast jedem Gym)
  c('smith-squat', 'Kniebeuge an der Multipresse', 'Quadrizeps', { eq: 'Multipresse', sec: ['Gesäß'] }),
  c('smith-incline', 'Schrägbankdrücken (Multipresse)', 'Brust', { eq: 'Multipresse', sec: ['Schultern', 'Trizeps'] }),
  c('machine-ohp', 'Schulterpresse (Maschine)', 'Schultern', { eq: 'Maschine', sec: ['Trizeps'] }),
  c('assisted-pullup', 'Klimmzug-Maschine (unterstützt)', 'Rücken', { eq: 'Maschine', sec: ['Bizeps'] }),
  c('goblet-squat', 'Goblet Squat', 'Quadrizeps', { inc: 2, eq: 'Kurzhantel', sec: ['Gesäß'] }),
  c('lunge', 'Ausfallschritte (KH)', 'Quadrizeps', { inc: 2, eq: 'Kurzhantel', sec: ['Gesäß'] }),
  i('hyperext', 'Hyperextensions', 'Rücken', { inc: 2.5, eq: 'Körpergewicht', sec: ['Gesäß', 'Beinbeuger'] }),
  i('abductor', 'Abduktoren-Maschine', 'Gesäß'),
  i('legpress-calf', 'Wadendrücken an der Beinpresse', 'Waden', { inc: 5 }),
  i('bayesian-curl', 'Bayesian Curls am Kabel', 'Bizeps', { inc: 1.25, eq: 'Kabel' }),
  i('ab-machine', 'Bauchmaschine (Crunch)', 'Bauch'),

  // Spezialgeräte (nicht in jedem Studio)
  c('pendulum-squat', 'Pendulum Squat', 'Quadrizeps', { inc: 5, eq: 'Scheibenmaschine', sec: ['Gesäß'], sp: true }),
  c('belt-squat', 'Belt Squat', 'Quadrizeps', { inc: 5, eq: 'Maschine', sec: ['Gesäß'], sp: true }),
  c('v-squat', 'V-Squat-Maschine', 'Quadrizeps', { inc: 5, eq: 'Scheibenmaschine', sec: ['Gesäß'], sp: true }),
  c('ssb-squat', 'Kniebeuge mit Safety Bar', 'Quadrizeps', { eq: 'Spezialstange', sec: ['Gesäß'], sp: true }),
  c('trap-bar', 'Kreuzheben mit Trap Bar', 'Quadrizeps', { inc: 5, eq: 'Spezialstange', sec: ['Gesäß', 'Rücken', 'Beinbeuger'], sp: true }),
  c('hip-thrust-machine', 'Hip-Thrust-Maschine', 'Gesäß', { inc: 5, eq: 'Scheibenmaschine', sec: ['Beinbeuger'], sp: true }),
  i('nordic', 'Nordic Curls', 'Beinbeuger', { inc: 1, eq: 'Körpergewicht', sp: true }),
  i('ghr', 'Glute-Ham-Raise', 'Beinbeuger', { inc: 1, eq: 'Körpergewicht', sec: ['Gesäß'], sp: true }),
  i('reverse-hyper', 'Reverse Hyper', 'Gesäß', { sec: ['Beinbeuger', 'Rücken'], sp: true }),
  i('glute-kickback', 'Glute-Kickback-Maschine', 'Gesäß', { sec: ['Beinbeuger'], sp: true }),
  i('standing-calf-machine', 'Wadenmaschine stehend', 'Waden', { inc: 5, sp: true }),
  c('iso-chest-press', 'Brustpresse iso-lateral (Scheiben)', 'Brust', { inc: 5, eq: 'Scheibenmaschine', sec: ['Trizeps', 'Schultern'], sp: true }),
  c('incline-machine-press', 'Schrägbank-Brustpresse (Maschine)', 'Brust', { eq: 'Maschine', sec: ['Schultern', 'Trizeps'], sp: true }),
  c('dip-machine', 'Dip-Maschine (sitzend)', 'Trizeps', { inc: 5, eq: 'Maschine', sec: ['Brust'], sp: true }),
  c('tbar-row', 'T-Bar-Rudern (Brustauflage)', 'Rücken', { eq: 'Maschine', sec: ['Bizeps'], sp: true }),
  c('iso-row', 'Rudern iso-lateral (Scheiben)', 'Rücken', { inc: 5, eq: 'Scheibenmaschine', sec: ['Bizeps'], sp: true }),
  c('iso-pulldown', 'Latzug iso-lateral (Scheiben)', 'Rücken', { inc: 5, eq: 'Scheibenmaschine', sec: ['Bizeps'], sp: true }),
  c('meadows-row', 'Landmine-Rudern (Meadows)', 'Rücken', { eq: 'Spezialstange', sec: ['Bizeps'], sp: true }),
  c('landmine-press', 'Landmine Press', 'Schultern', { eq: 'Spezialstange', sec: ['Brust', 'Trizeps'], sp: true }),
  i('machine-lateral', 'Seitheben-Maschine', 'Schultern', { sp: true }),
  i('rear-delt-machine', 'Hintere-Schulter-Maschine', 'Schultern', { sec: ['Rücken'], sp: true }),
  i('curl-machine', 'Bizeps-Curl-Maschine', 'Bizeps', { sp: true }),
  i('tri-ext-machine', 'Trizeps-Strecker-Maschine', 'Trizeps', { sp: true }),

  // Mehr Maschinen- und Griffvarianten
  // Rücken
  c('plate-pulldown', 'Latzug-Maschine (Scheiben)', 'Rücken', { inc: 5, eq: 'Scheibenmaschine', sec: ['Bizeps'], sp: true }),
  c('pulldown-machine', 'Latzug-Maschine (Steckgewicht)', 'Rücken', { eq: 'Maschine', sec: ['Bizeps'] }),
  c('close-pulldown', 'Latzug enger Griff (V-Griff)', 'Rücken', { eq: 'Kabel', sec: ['Bizeps'] }),
  c('underhand-pulldown', 'Latzug Untergriff', 'Rücken', { eq: 'Kabel', sec: ['Bizeps'] }),
  i('single-arm-pulldown', 'Einarmiger Latzug am Kabel', 'Rücken', { inc: 1.25, eq: 'Kabel', sec: ['Bizeps'] }),
  c('seated-row-machine', 'Rudermaschine sitzend (Steckgewicht)', 'Rücken', { eq: 'Maschine', sec: ['Bizeps'] }),
  c('plate-low-row', 'Low Row (Scheiben)', 'Rücken', { inc: 5, eq: 'Scheibenmaschine', sec: ['Bizeps'], sp: true }),
  c('plate-high-row', 'High Row (Scheiben)', 'Rücken', { inc: 5, eq: 'Scheibenmaschine', sec: ['Bizeps'], sp: true }),
  c('landmine-row', 'T-Bar-Rudern frei (Landmine)', 'Rücken', { eq: 'Spezialstange', sec: ['Bizeps'], sp: true }),
  c('wide-cable-row', 'Rudern am Kabel, breiter Griff', 'Rücken', { eq: 'Kabel', sec: ['Schultern'] }),
  i('pullover-machine', 'Pullover-Maschine', 'Rücken', { sp: true }),
  i('back-ext-machine', 'Rückenstrecker-Maschine', 'Rücken', { sec: ['Gesäß'] }),
  i('shrug', 'Shrugs (KH)', 'Rücken', { inc: 2, eq: 'Kurzhantel' }),
  i('shrug-machine', 'Shrug-Maschine (Scheiben)', 'Rücken', { inc: 5, eq: 'Scheibenmaschine', sp: true }),
  // Brust
  c('smith-bench', 'Bankdrücken (Multipresse)', 'Brust', { eq: 'Multipresse', sec: ['Trizeps', 'Schultern'] }),
  c('decline-bench', 'Negativ-Bankdrücken (LH)', 'Brust', { sec: ['Trizeps'] }),
  c('plate-incline-press', 'Schrägbank-Brustpresse (Scheiben)', 'Brust', { inc: 5, eq: 'Scheibenmaschine', sec: ['Schultern', 'Trizeps'], sp: true }),
  c('plate-decline-press', 'Decline-Brustpresse (Scheiben)', 'Brust', { inc: 5, eq: 'Scheibenmaschine', sec: ['Trizeps'], sp: true }),
  c('pushup', 'Liegestütze', 'Brust', { inc: 2.5, eq: 'Körpergewicht', sec: ['Trizeps', 'Schultern'] }),
  i('low-cable-fly', 'Kabel-Crossover von unten', 'Brust', { inc: 1.25, eq: 'Kabel', sec: ['Schultern'] }),
  i('incline-db-fly', 'Schrägbank-Fliegende (KH)', 'Brust', { inc: 1, eq: 'Kurzhantel' }),
  // Schultern
  c('plate-shoulder-press', 'Schulterpresse (Scheiben)', 'Schultern', { inc: 5, eq: 'Scheibenmaschine', sec: ['Trizeps'], sp: true }),
  c('smith-ohp', 'Schulterdrücken (Multipresse)', 'Schultern', { eq: 'Multipresse', sec: ['Trizeps'] }),
  c('arnold', 'Arnold Press', 'Schultern', { inc: 2, eq: 'Kurzhantel', sec: ['Trizeps'] }),
  i('cable-upright-row', 'Aufrechtes Rudern am Kabel', 'Schultern', { eq: 'Kabel', sec: ['Rücken'] }),
  i('cable-rear-fly', 'Reverse Flys am Kabel', 'Schultern', { inc: 1.25, eq: 'Kabel', sec: ['Rücken'] }),
  i('db-rear-delt', 'Vorgebeugtes Seitheben (KH)', 'Schultern', { inc: 1, eq: 'Kurzhantel', sec: ['Rücken'] }),
  i('front-raise', 'Frontheben (KH)', 'Schultern', { inc: 1, eq: 'Kurzhantel' }),
  // Beine
  c('plate-legpress', 'Beinpresse 45° (Scheiben)', 'Quadrizeps', { inc: 10, eq: 'Scheibenmaschine', sec: ['Gesäß'] }),
  c('seated-legpress', 'Beinpresse sitzend (Steckgewicht)', 'Quadrizeps', { inc: 5, eq: 'Maschine', sec: ['Gesäß'] }),
  c('smith-split', 'Split Squat (Multipresse)', 'Quadrizeps', { eq: 'Multipresse', sec: ['Gesäß'] }),
  c('sumo-deadlift', 'Sumo-Kreuzheben', 'Gesäß', { inc: 5, sec: ['Quadrizeps', 'Rücken', 'Beinbeuger'] }),
  c('good-morning', 'Good Mornings', 'Beinbeuger', { sec: ['Gesäß', 'Rücken'] }),
  c('step-up', 'Step-ups (KH)', 'Quadrizeps', { inc: 2, eq: 'Kurzhantel', sec: ['Gesäß'] }),
  i('sissy-squat', 'Sissy Squat (Bank)', 'Quadrizeps', { inc: 2.5, eq: 'Körpergewicht', sp: true }),
  i('single-leg-ext', 'Beinstrecker einbeinig', 'Quadrizeps', { inc: 1.25 }),
  i('standing-leg-curl', 'Beinbeuger stehend (einbeinig)', 'Beinbeuger', { sp: true }),
  i('plate-leg-curl', 'Beinbeuger liegend (Scheiben)', 'Beinbeuger', { inc: 5, eq: 'Scheibenmaschine', sp: true }),
  i('cable-kickback', 'Gesäß-Kickback am Kabel', 'Gesäß', { inc: 1.25, eq: 'Kabel', sec: ['Beinbeuger'] }),
  i('smith-calf', 'Wadenheben (Multipresse)', 'Waden', { inc: 5, eq: 'Multipresse' }),
  i('donkey-calf', 'Donkey-Wadenmaschine', 'Waden', { inc: 5, sp: true }),
  i('plate-seated-calf', 'Wadenheben sitzend (Scheiben)', 'Waden', { inc: 5, eq: 'Scheibenmaschine', sp: true }),
  // Arme
  i('cable-curl', 'Bizepscurls am Kabel', 'Bizeps', { inc: 1.25, eq: 'Kabel' }),
  i('spider-curl', 'Spider Curls (SZ)', 'Bizeps', { eq: 'Langhantel' }),
  i('plate-preacher', 'Scottcurl-Maschine (Scheiben)', 'Bizeps', { inc: 2.5, eq: 'Scheibenmaschine', sp: true }),
  i('rope-pushdown', 'Trizepsdrücken mit Seil', 'Trizeps', { eq: 'Kabel' }),
  c('close-grip-bench', 'Enges Bankdrücken', 'Trizeps', { sec: ['Brust', 'Schultern'] }),
  i('db-kickback', 'Trizeps-Kickbacks (KH)', 'Trizeps', { inc: 1, eq: 'Kurzhantel' }),
  c('plate-dip', 'Dip-Maschine (Scheiben)', 'Trizeps', { inc: 5, eq: 'Scheibenmaschine', sec: ['Brust'], sp: true }),
  // Bauch
  i('decline-crunch', 'Crunches an der Schrägbank', 'Bauch', { inc: 2.5, eq: 'Körpergewicht' }),
  i('woodchop', 'Holzhacker am Kabel', 'Bauch', { inc: 1.25, eq: 'Kabel' }),
  i('ab-coaster', 'Ab Coaster', 'Bauch', { inc: 5, eq: 'Scheibenmaschine', sp: true }),
  i('captains-chair', 'Beinheben am Dip-Barren', 'Bauch', { inc: 1, eq: 'Körpergewicht' }),
];

export interface PlanTemplate {
  id: string;
  name: string;
  exerciseIds: string[];
}

export const DEFAULT_PLANS: PlanTemplate[] = [
  { id: 'upper', name: 'Oberkörper', exerciseIds: ['bench', 'row', 'ohp', 'pulldown', 'lateral', 'curl', 'overhead-tri'] },
  { id: 'lower', name: 'Unterkörper', exerciseIds: ['squat', 'rdl', 'legpress', 'leg-curl', 'calf'] },
];

/** Warum ein Programm funktioniert – kurz und verständlich (Anzeige in „Programme“). */
export const PROGRAM_WHY: Record<string, string[]> = {
  'Einsteiger Ganzkörper': [
    'Jeder Muskel wird 3× pro Woche trainiert. Gerade am Anfang lernst du Bewegungen durch häufiges Üben am schnellsten.',
    'Wenige Übungen pro Einheit, überwiegend Maschinen: sicher, schnell eingestellt und gut steigerbar.',
    'Zwei Einheiten (A/B) im Wechsel sorgen für Abwechslung, ohne kompliziert zu werden.',
  ],
  'Einsteiger Ober-/Unterkörper 4×': [
    'Jeder Muskel kommt 2× pro Woche dran – das gilt in Studien als guter Standard für Muskelaufbau.',
    'Pro Einheit nur eine Körperhälfte: kürzere, fokussierte Trainings, und der andere Teil kann sich erholen.',
    'Nur zwei verschiedene Einheiten: du wiederholst sie oft und siehst deinen Fortschritt sofort.',
  ],
  'Ober-/Unterkörper Einsteiger': [
    'Nur 3 Termine pro Woche, trotzdem kommt jeder Bereich regelmäßig dran (im Wechsel O-U-O, dann U-O-U).',
    'Ein sanfter Einstieg ins Split-Training, bevor du auf 4 Tage gehst.',
  ],
  'Maschinen-Ganzkörper': [
    'Maschinen führen die Bewegung – du kannst dich ganz auf Anstrengung und Gewicht konzentrieren.',
    'Freie Gewichte und Maschinen bringen beim Muskelaufbau ähnliche Ergebnisse (Haugen et al. 2023).',
  ],
  'Ganzkörper 2× (wenig Zeit)': [
    'Auch mit 2 Einheiten pro Woche baust du spürbar Muskeln auf, wenn jede Einheit alle großen Muskeln trifft.',
    'Ideal, wenn der Kalender voll ist: lieber 2× regelmäßig als 4× geplant und oft ausgefallen.',
  ],
  'Kurzhantel-Ganzkörper': ['Kurzhanteln trainieren jede Seite einzeln und brauchen kaum Platz – perfekt für kleine Studios.'],
  'Maschinen Ober-/Unterkörper': ['Jeder Muskel 2× pro Woche, komplett an Maschinen: kein Warten an der Langhantel, leicht zu steigern.'],
  'Maschinen Push / Pull / Beine': ['Drücken, Ziehen und Beine an getrennten Tagen: übersichtlich und gut für 3 feste Termine.'],
  'Oberkörper / Unterkörper / Ganzkörper': ['Mit dem Ganzkörper-Tag zum Wochenende trifft jeder Muskel 2× pro Woche – bei nur 3 Einheiten.'],
  'Maschinen Ober / Unter / Ganzkörper': ['Das gleiche Prinzip an Maschinen: 3 Einheiten, jeder Muskel 2× pro Woche.'],
  'Po & Beine Fokus': ['Mehr Sätze für Po und Beine, der Oberkörper wird mit weniger Volumen gehalten.'],
  'Oberkörper / Unterkörper': ['Jeder Muskel 2× pro Woche mit mehr Volumen und freien Gewichten – der nächste Schritt nach dem Einstieg.'],
  'Push / Pull / Beine': ['Viel Volumen pro Muskelgruppe – sinnvoll, wenn Ganzkörper oder Ober/Unter nicht mehr reicht.'],
  'Kraft & Masse (Grundübungen)': ['Schwere Grundübungen zuerst, solange du frisch bist – gut für Maximalkraft.'],
  'Bro-Split (5×)': ['Ein Muskel pro Tag mit vielen Sätzen. Nur 1× pro Woche je Muskel – eher als Abwechslung gedacht.'],
  'Ganzkörper Freihantel': ['Die großen Grundübungen 3× pro Woche, für alle mit sicherer Technik an der Langhantel.'],
  'Ober-/Unterkörper + PPL (5×)': ['Viel Abwechslung und Volumen für Erfahrene mit Zeit für 5 Einheiten.'],
};

/** Vorlagen, die man mit einem Tipp als eigene Pläne übernehmen kann. */
export interface ProgramTemplate {
  name: string;
  description: string;
  level: 'Einsteiger' | 'Fortgeschritten' | 'Alle';
  /** Womit überwiegend trainiert wird */
  equipment: 'Maschinen' | 'Freihantel' | 'Kurzhanteln' | 'Gemischt';
  /** Einheiten pro Woche */
  perWeek: number;
  /** empfohlene Dauer in Wochen */
  weeks: number;
  /** Wochenplan, z. B. ['A', '–', 'B', '–', 'A', '–', '–'] (Index = Mo…So) */
  schedule: string[];
  plans: (PlanTemplate & { links?: number[] })[];
}

export const PLAN_LIBRARY: ProgramTemplate[] = [
  {
    name: 'Einsteiger Ganzkörper',
    description: 'Jeder Muskel 3× pro Woche mit wenigen, gut lernbaren Übungen. Ideal für die ersten Monate.',
    level: 'Einsteiger',
    equipment: 'Gemischt',
    perWeek: 3,
    weeks: 8,
    schedule: ['A', '', 'B', '', 'A', '', ''],
    plans: [
      { id: 'fb-a', name: 'Ganzkörper A', exerciseIds: ['legpress', 'chest-press', 'pulldown-machine', 'lateral', 'leg-curl', 'curl'], links: [4] },
      { id: 'fb-b', name: 'Ganzkörper B', exerciseIds: ['goblet-squat', 'machine-ohp', 'seated-row-machine', 'leg-ext', 'pushdown', 'calf'], links: [3] },
    ],
  },
  {
    name: 'Maschinen-Ganzkörper',
    description: 'Nur Maschinen und Kabel: sicher, schnell einstellbar und ohne Technik-Hürden. 3× pro Woche.',
    level: 'Alle',
    equipment: 'Maschinen',
    perWeek: 3,
    weeks: 8,
    schedule: ['A', '', 'B', '', 'C', '', ''],
    plans: [
      { id: 'm-a', name: 'Maschinen A', exerciseIds: ['seated-legpress', 'chest-press', 'seated-row-machine', 'leg-curl', 'fly', 'pushdown'], links: [4] },
      { id: 'm-b', name: 'Maschinen B', exerciseIds: ['hack-squat', 'machine-ohp', 'pulldown-machine', 'leg-ext', 'reverse-fly', 'preacher'], links: [4] },
      { id: 'm-c', name: 'Maschinen C', exerciseIds: ['legpress', 'incline-machine-press', 'chest-row', 'lying-leg-curl', 'machine-lateral', 'ab-machine'] },
    ],
  },
  {
    name: 'Oberkörper / Unterkörper',
    description: 'Jeder Muskel 2× pro Woche mit genug Volumen für stetigen Muskelaufbau. Der Klassiker für Fortgeschrittene.',
    level: 'Fortgeschritten',
    equipment: 'Freihantel',
    perWeek: 4,
    weeks: 10,
    schedule: ['O1', 'U1', '', 'O2', 'U2', '', ''],
    plans: [
      { id: 'ul-u1', name: 'Oberkörper 1', exerciseIds: ['bench', 'row', 'ohp', 'pulldown', 'lateral', 'curl', 'overhead-tri'], links: [5] },
      { id: 'ul-l1', name: 'Unterkörper 1', exerciseIds: ['squat', 'rdl', 'leg-curl', 'calf', 'cable-crunch'], links: [3] },
      { id: 'ul-u2', name: 'Oberkörper 2', exerciseIds: ['incline-db', 'chest-row', 'pullup', 'cable-lateral', 'hammer-curl', 'pushdown'], links: [4] },
      { id: 'ul-l2', name: 'Unterkörper 2', exerciseIds: ['hack-squat', 'hip-thrust', 'lying-leg-curl', 'leg-ext', 'seated-calf'], links: [3] },
    ],
  },
  {
    name: 'Push / Pull / Beine',
    description: 'Klassischer Split. 6× pro Woche trainiert jeden Muskel 2×; mit 3 Tagen gut für wenig Zeit.',
    level: 'Fortgeschritten',
    equipment: 'Freihantel',
    perWeek: 6,
    weeks: 8,
    schedule: ['Push', 'Pull', 'Beine', 'Push', 'Pull', 'Beine', ''],
    plans: [
      { id: 'ppl-push', name: 'Push', exerciseIds: ['bench', 'incline-db', 'db-ohp', 'cable-fly', 'lateral', 'overhead-tri'], links: [4] },
      { id: 'ppl-pull', name: 'Pull', exerciseIds: ['pullup', 'row', 'cable-row', 'face-pull', 'incline-curl', 'hammer-curl'], links: [3] },
      { id: 'ppl-legs', name: 'Beine', exerciseIds: ['squat', 'rdl', 'legpress', 'leg-curl', 'calf', 'leg-raise'], links: [4] },
    ],
  },
  {
    name: 'Kraft & Masse (Grundübungen)',
    description: 'Schwere Grundübungen zuerst, danach gezielte Ergänzung. 4× pro Woche, für alle mit sicherer Technik.',
    level: 'Fortgeschritten',
    equipment: 'Freihantel',
    perWeek: 4,
    weeks: 12,
    schedule: ['Bank', 'Knie', '', 'Schulter', 'Kreuz', '', ''],
    plans: [
      { id: 'pl-bench', name: 'Bankdrücken-Tag', exerciseIds: ['bench', 'close-grip-bench', 'row', 'db-row', 'face-pull', 'curl'], links: [4] },
      { id: 'pl-squat', name: 'Kniebeuge-Tag', exerciseIds: ['squat', 'front-squat', 'leg-curl', 'leg-ext', 'calf'] },
      { id: 'pl-ohp', name: 'Schulter-Tag', exerciseIds: ['ohp', 'incline-bench', 'pullup', 'lateral', 'skullcrusher', 'hammer-curl'], links: [4] },
      { id: 'pl-dead', name: 'Kreuzheben-Tag', exerciseIds: ['deadlift', 'split-squat', 'good-morning', 'hyperext', 'cable-crunch'] },
    ],
  },
  {
    name: 'Bro-Split (5×)',
    description: 'Ein Muskelbereich pro Tag mit hohem Volumen. Beliebt, aber nur 1× Frequenz – gut als Abwechslung.',
    level: 'Fortgeschritten',
    equipment: 'Gemischt',
    perWeek: 5,
    weeks: 6,
    schedule: ['Brust', 'Rücken', 'Beine', 'Schultern', 'Arme', '', ''],
    plans: [
      { id: 'bro-chest', name: 'Brust', exerciseIds: ['bench', 'incline-db', 'chest-press', 'low-cable-fly', 'dips'] },
      { id: 'bro-back', name: 'Rücken', exerciseIds: ['pullup', 'row', 'pulldown', 'cable-row', 'pullover', 'shrug'] },
      { id: 'bro-legs', name: 'Beine', exerciseIds: ['squat', 'legpress', 'rdl', 'leg-ext', 'leg-curl', 'calf'] },
      { id: 'bro-shoulders', name: 'Schultern', exerciseIds: ['ohp', 'arnold', 'lateral', 'cable-lateral', 'reverse-fly', 'face-pull'] },
      { id: 'bro-arms', name: 'Arme', exerciseIds: ['close-grip-bench', 'bb-curl', 'rope-pushdown', 'incline-curl', 'overhead-tri', 'hammer-curl'], links: [0, 2, 4] },
    ],
  },
  {
    name: 'Ganzkörper 2× (wenig Zeit)',
    description: 'Zwei Einheiten reichen für spürbare Fortschritte, wenn jede Einheit alle großen Muskeln trifft. Ideal bei vollem Kalender.',
    level: 'Alle',
    equipment: 'Gemischt',
    perWeek: 2,
    weeks: 8,
    schedule: ['A', '', '', 'B', '', '', ''],
    plans: [
      { id: 'fb2-a', name: 'Ganzkörper 2× A', exerciseIds: ['legpress', 'chest-press', 'pulldown-machine', 'leg-curl', 'lateral', 'pushdown', 'curl'], links: [5] },
      { id: 'fb2-b', name: 'Ganzkörper 2× B', exerciseIds: ['hack-squat', 'incline-db', 'seated-row-machine', 'hip-thrust', 'machine-ohp', 'cable-crunch'] },
    ],
  },
  {
    name: 'Ganzkörper Freihantel',
    description: 'Drei unterschiedliche Ganzkörper-Tage mit den großen Grundübungen. Für alle, die Technik an Lang- und Kurzhantel sicher beherrschen.',
    level: 'Fortgeschritten',
    equipment: 'Freihantel',
    perWeek: 3,
    weeks: 10,
    schedule: ['A', '', 'B', '', 'C', '', ''],
    plans: [
      { id: 'fbf-a', name: 'Freihantel A', exerciseIds: ['squat', 'bench', 'row', 'lateral', 'curl'], links: [3] },
      { id: 'fbf-b', name: 'Freihantel B', exerciseIds: ['deadlift', 'ohp', 'pullup', 'split-squat', 'overhead-tri'] },
      { id: 'fbf-c', name: 'Freihantel C', exerciseIds: ['front-squat', 'incline-bench', 'db-row', 'rdl', 'face-pull', 'hammer-curl'], links: [4] },
    ],
  },
  {
    name: 'Kurzhantel-Ganzkörper',
    description: 'Nur Kurzhanteln und eine Bank: passt auch in kleine Studios oder zu Hause. 3× pro Woche im Wechsel A/B.',
    level: 'Alle',
    equipment: 'Kurzhanteln',
    perWeek: 3,
    weeks: 8,
    schedule: ['A', '', 'B', '', 'A', '', ''],
    plans: [
      { id: 'db-a', name: 'Kurzhantel A', exerciseIds: ['goblet-squat', 'db-bench', 'db-row', 'db-ohp', 'curl', 'db-kickback'], links: [4] },
      { id: 'db-b', name: 'Kurzhantel B', exerciseIds: ['split-squat', 'incline-db', 'db-row', 'lunge', 'lateral', 'db-rear-delt'], links: [4] },
    ],
  },
  {
    name: 'Einsteiger Ober-/Unterkörper 4×',
    description: 'Zwei feste Einheiten im Wechsel: Oberkörper und Unterkörper, je 2× pro Woche. Überwiegend Maschinen, leicht zu lernen.',
    level: 'Einsteiger',
    equipment: 'Gemischt',
    perWeek: 4,
    weeks: 8,
    schedule: ['O', 'U', '', 'O', 'U', '', ''],
    plans: [
      { id: 'ule4-o', name: 'Oberkörper', exerciseIds: ['chest-press', 'pulldown-machine', 'machine-ohp', 'seated-row-machine', 'lateral', 'pushdown', 'curl'], links: [5] },
      { id: 'ule4-u', name: 'Unterkörper', exerciseIds: ['legpress', 'leg-curl', 'leg-ext', 'hip-thrust-machine', 'calf', 'cable-crunch'] },
    ],
  },
  {
    name: 'Ober-/Unterkörper Einsteiger',
    description: 'Einfacher Einstieg in den Split: abwechselnd Ober- und Unterkörper, 3× pro Woche. Überwiegend Maschinen.',
    level: 'Einsteiger',
    equipment: 'Gemischt',
    perWeek: 3,
    weeks: 8,
    schedule: ['O', '', 'U', '', 'O', '', ''],
    plans: [
      { id: 'ule-o', name: 'Oberkörper', exerciseIds: ['chest-press', 'pulldown-machine', 'machine-ohp', 'seated-row-machine', 'lateral', 'pushdown', 'curl'], links: [5] },
      { id: 'ule-u', name: 'Unterkörper', exerciseIds: ['legpress', 'leg-curl', 'goblet-squat', 'leg-ext', 'calf', 'cable-crunch'] },
    ],
  },
  {
    name: 'Maschinen Ober-/Unterkörper',
    description: 'Der Oberkörper/Unterkörper-Klassiker komplett an Maschinen und Kabel. Jeder Muskel 2× pro Woche, ohne Wartezeit an der Langhantel.',
    level: 'Alle',
    equipment: 'Maschinen',
    perWeek: 4,
    weeks: 10,
    schedule: ['O1', 'U1', '', 'O2', 'U2', '', ''],
    plans: [
      { id: 'mul-o1', name: 'Maschinen Oberkörper 1', exerciseIds: ['chest-press', 'seated-row-machine', 'machine-ohp', 'pulldown-machine', 'machine-lateral', 'curl-machine', 'tri-ext-machine'], links: [5] },
      { id: 'mul-u1', name: 'Maschinen Unterkörper 1', exerciseIds: ['seated-legpress', 'leg-curl', 'leg-ext', 'hip-thrust-machine', 'standing-calf-machine', 'ab-machine'] },
      { id: 'mul-o2', name: 'Maschinen Oberkörper 2', exerciseIds: ['incline-machine-press', 'chest-row', 'iso-pulldown', 'fly', 'rear-delt-machine', 'cable-curl', 'rope-pushdown'], links: [3, 5] },
      { id: 'mul-u2', name: 'Maschinen Unterkörper 2', exerciseIds: ['hack-squat', 'lying-leg-curl', 'abductor', 'adductor', 'seated-calf', 'cable-crunch'], links: [2] },
    ],
  },
  {
    name: 'Maschinen Push / Pull / Beine',
    description: 'Drücken, Ziehen und Beine an Maschinen. 3× pro Woche (jeder Tag einmal) oder 6× für mehr Volumen.',
    level: 'Alle',
    equipment: 'Maschinen',
    perWeek: 3,
    weeks: 8,
    schedule: ['Push', '', 'Pull', '', 'Beine', '', ''],
    plans: [
      { id: 'mppl-push', name: 'Maschinen Push', exerciseIds: ['chest-press', 'incline-machine-press', 'machine-ohp', 'fly', 'machine-lateral', 'dip-machine'], links: [3] },
      { id: 'mppl-pull', name: 'Maschinen Pull', exerciseIds: ['pulldown-machine', 'seated-row-machine', 'iso-row', 'rear-delt-machine', 'curl-machine', 'cable-curl'] },
      { id: 'mppl-legs', name: 'Maschinen Beine', exerciseIds: ['seated-legpress', 'hack-squat', 'leg-ext', 'leg-curl', 'hip-thrust-machine', 'standing-calf-machine'], links: [2] },
    ],
  },
  {
    name: 'Ober-/Unterkörper + PPL (5×)',
    description: 'Mischung aus zwei Splits: 5 Tage, jeder Muskel knapp 2× pro Woche mit viel Abwechslung. Für Erfahrene mit Zeit.',
    level: 'Fortgeschritten',
    equipment: 'Gemischt',
    perWeek: 5,
    weeks: 8,
    schedule: ['Ober', 'Unter', '', 'Push', 'Pull', 'Beine', ''],
    plans: [
      { id: 'h5-o', name: 'Oberkörper', exerciseIds: ['bench', 'row', 'ohp', 'pulldown', 'curl', 'pushdown'], links: [4] },
      { id: 'h5-u', name: 'Unterkörper', exerciseIds: ['squat', 'rdl', 'leg-ext', 'leg-curl', 'calf'] },
      { id: 'h5-push', name: 'Push', exerciseIds: ['incline-db', 'machine-ohp', 'cable-fly', 'lateral', 'overhead-tri'], links: [2] },
      { id: 'h5-pull', name: 'Pull', exerciseIds: ['pullup', 'chest-row', 'face-pull', 'incline-curl', 'hammer-curl'] },
      { id: 'h5-legs', name: 'Beine', exerciseIds: ['hack-squat', 'hip-thrust', 'lying-leg-curl', 'leg-ext', 'seated-calf'] },
    ],
  },
  {
    name: 'Po & Beine Fokus',
    description: 'Zwei Unterkörper-Tage mit Schwerpunkt Gesäß und zwei kürzere Oberkörper-Tage. 4× pro Woche.',
    level: 'Alle',
    equipment: 'Gemischt',
    perWeek: 4,
    weeks: 10,
    schedule: ['Po 1', 'Ober 1', '', 'Po 2', 'Ober 2', '', ''],
    plans: [
      { id: 'gl-1', name: 'Po & Beine 1', exerciseIds: ['hip-thrust', 'split-squat', 'rdl', 'abductor', 'cable-kickback'], links: [3] },
      { id: 'gl-o1', name: 'Oberkörper 1', exerciseIds: ['chest-press', 'pulldown-machine', 'seated-row-machine', 'lateral', 'pushdown'] },
      { id: 'gl-2', name: 'Po & Beine 2', exerciseIds: ['legpress', 'hip-thrust-machine', 'lying-leg-curl', 'glute-kickback', 'adductor', 'calf'], links: [3] },
      { id: 'gl-o2', name: 'Oberkörper 2', exerciseIds: ['machine-ohp', 'chest-row', 'incline-db', 'face-pull', 'curl'], links: [3] },
    ],
  },
  {
    name: 'Oberkörper / Unterkörper / Ganzkörper',
    description: 'Drei Tage: Oberkörper, Unterkörper und zum Wochenende ein Ganzkörper-Tag. So trifft jeder Muskel 2× pro Woche, obwohl du nur 3× trainierst.',
    level: 'Alle',
    equipment: 'Gemischt',
    perWeek: 3,
    weeks: 10,
    schedule: ['Ober', '', 'Unter', '', 'Ganz', '', ''],
    plans: [
      { id: 'ulf-o', name: 'Oberkörper', exerciseIds: ['bench', 'pulldown', 'db-ohp', 'cable-row', 'lateral', 'curl', 'pushdown'], links: [5] },
      { id: 'ulf-u', name: 'Unterkörper', exerciseIds: ['squat', 'rdl', 'leg-ext', 'leg-curl', 'calf', 'cable-crunch'], links: [2] },
      { id: 'ulf-g', name: 'Ganzkörper', exerciseIds: ['legpress', 'incline-db', 'chest-row', 'hip-thrust', 'machine-ohp', 'hammer-curl', 'overhead-tri'], links: [5] },
    ],
  },
  {
    name: 'Maschinen Ober / Unter / Ganzkörper',
    description: 'Dasselbe Prinzip komplett an Maschinen und Kabel: Oberkörper, Unterkörper, Ganzkörper. Jeder Muskel 2× pro Woche bei nur 3 Einheiten.',
    level: 'Alle',
    equipment: 'Maschinen',
    perWeek: 3,
    weeks: 10,
    schedule: ['Ober', '', 'Unter', '', 'Ganz', '', ''],
    plans: [
      { id: 'mulf-o', name: 'Maschinen Oberkörper', exerciseIds: ['chest-press', 'pulldown-machine', 'machine-ohp', 'seated-row-machine', 'machine-lateral', 'curl-machine', 'tri-ext-machine'], links: [5] },
      { id: 'mulf-u', name: 'Maschinen Unterkörper', exerciseIds: ['seated-legpress', 'leg-curl', 'leg-ext', 'hip-thrust-machine', 'standing-calf-machine', 'ab-machine'], links: [1] },
      { id: 'mulf-g', name: 'Maschinen Ganzkörper', exerciseIds: ['hack-squat', 'incline-machine-press', 'chest-row', 'lying-leg-curl', 'fly', 'rear-delt-machine', 'cable-curl'], links: [4] },
    ],
  },
];

/**
 * Geschätzte Beanspruchung der Muskeln pro Übung (1 = Hauptmuskel, voll belastet).
 * Orientiert an EMG- und Hypertrophie-Studien, gerundet – eine Näherung, keine Messung.
 */
export const ACTIVATION: Record<string, Partial<Record<Muscle, number>>> = {
  squat: { Quadrizeps: 1, Gesäß: 0.8, Rücken: 0.3, Beinbeuger: 0.2, Bauch: 0.2 },
  'front-squat': { Quadrizeps: 1, Gesäß: 0.6, Rücken: 0.3, Bauch: 0.3 },
  'hack-squat': { Quadrizeps: 1, Gesäß: 0.5 },
  legpress: { Quadrizeps: 1, Gesäß: 0.6, Beinbeuger: 0.2 },
  'split-squat': { Quadrizeps: 1, Gesäß: 0.8, Beinbeuger: 0.2 },
  deadlift: { Rücken: 1, Gesäß: 0.9, Beinbeuger: 0.8, Quadrizeps: 0.4, Bauch: 0.3 },
  rdl: { Beinbeuger: 1, Gesäß: 0.8, Rücken: 0.6 },
  'hip-thrust': { Gesäß: 1, Beinbeuger: 0.4, Quadrizeps: 0.3 },
  'leg-ext': { Quadrizeps: 1 },
  'leg-curl': { Beinbeuger: 1, Waden: 0.2 },
  'lying-leg-curl': { Beinbeuger: 1, Waden: 0.2 },
  adductor: { Gesäß: 0.4 },
  calf: { Waden: 1 },
  'seated-calf': { Waden: 1 },
  bench: { Brust: 1, Trizeps: 0.6, Schultern: 0.5 },
  'incline-bench': { Brust: 1, Schultern: 0.7, Trizeps: 0.5 },
  'incline-db': { Brust: 1, Schultern: 0.7, Trizeps: 0.5 },
  'db-bench': { Brust: 1, Trizeps: 0.5, Schultern: 0.5 },
  'chest-press': { Brust: 1, Trizeps: 0.5, Schultern: 0.4 },
  dips: { Brust: 0.9, Trizeps: 0.9, Schultern: 0.5 },
  fly: { Brust: 1, Schultern: 0.3 },
  'cable-fly': { Brust: 1, Schultern: 0.3 },
  row: { Rücken: 1, Bizeps: 0.5, Schultern: 0.5 },
  'db-row': { Rücken: 1, Bizeps: 0.5, Schultern: 0.4 },
  'cable-row': { Rücken: 1, Bizeps: 0.5, Schultern: 0.4 },
  'chest-row': { Rücken: 1, Schultern: 0.5, Bizeps: 0.5 },
  pulldown: { Rücken: 1, Bizeps: 0.6 },
  pullup: { Rücken: 1, Bizeps: 0.7, Bauch: 0.2 },
  pullover: { Rücken: 1, Brust: 0.3, Trizeps: 0.3 },
  ohp: { Schultern: 1, Trizeps: 0.6, Brust: 0.3, Bauch: 0.2 },
  'db-ohp': { Schultern: 1, Trizeps: 0.5, Brust: 0.2 },
  lateral: { Schultern: 1 },
  'cable-lateral': { Schultern: 1 },
  'reverse-fly': { Schultern: 1, Rücken: 0.5 },
  'face-pull': { Schultern: 1, Rücken: 0.5 },
  curl: { Bizeps: 1 },
  'bb-curl': { Bizeps: 1 },
  'incline-curl': { Bizeps: 1 },
  'hammer-curl': { Bizeps: 1 },
  preacher: { Bizeps: 1 },
  'overhead-tri': { Trizeps: 1 },
  pushdown: { Trizeps: 1 },
  skullcrusher: { Trizeps: 1 },
  'cable-crunch': { Bauch: 1 },
  'leg-raise': { Bauch: 1 },
  'smith-squat': { Quadrizeps: 1, Gesäß: 0.6, Bauch: 0.1 },
  'smith-incline': { Brust: 1, Schultern: 0.7, Trizeps: 0.5 },
  'machine-ohp': { Schultern: 1, Trizeps: 0.6, Brust: 0.2 },
  'assisted-pullup': { Rücken: 1, Bizeps: 0.6 },
  'goblet-squat': { Quadrizeps: 1, Gesäß: 0.6, Bauch: 0.3 },
  lunge: { Quadrizeps: 1, Gesäß: 0.8, Beinbeuger: 0.2 },
  hyperext: { Rücken: 1, Gesäß: 0.7, Beinbeuger: 0.6 },
  abductor: { Gesäß: 1 },
  'legpress-calf': { Waden: 1 },
  'bayesian-curl': { Bizeps: 1 },
  'ab-machine': { Bauch: 1 },
  'pendulum-squat': { Quadrizeps: 1, Gesäß: 0.6 },
  'belt-squat': { Quadrizeps: 1, Gesäß: 0.8, Beinbeuger: 0.2 },
  'v-squat': { Quadrizeps: 1, Gesäß: 0.6 },
  'ssb-squat': { Quadrizeps: 1, Gesäß: 0.7, Rücken: 0.4, Bauch: 0.2 },
  'trap-bar': { Quadrizeps: 0.8, Gesäß: 0.9, Rücken: 0.8, Beinbeuger: 0.6, Bauch: 0.2 },
  'hip-thrust-machine': { Gesäß: 1, Beinbeuger: 0.4, Quadrizeps: 0.3 },
  nordic: { Beinbeuger: 1, Waden: 0.2 },
  ghr: { Beinbeuger: 1, Gesäß: 0.6, Waden: 0.2 },
  'reverse-hyper': { Gesäß: 1, Beinbeuger: 0.7, Rücken: 0.6 },
  'glute-kickback': { Gesäß: 1, Beinbeuger: 0.4 },
  'standing-calf-machine': { Waden: 1 },
  'iso-chest-press': { Brust: 1, Trizeps: 0.5, Schultern: 0.4 },
  'incline-machine-press': { Brust: 1, Schultern: 0.7, Trizeps: 0.5 },
  'dip-machine': { Trizeps: 1, Brust: 0.6, Schultern: 0.3 },
  'tbar-row': { Rücken: 1, Bizeps: 0.5, Schultern: 0.5 },
  'iso-row': { Rücken: 1, Bizeps: 0.5, Schultern: 0.4 },
  'iso-pulldown': { Rücken: 1, Bizeps: 0.6 },
  'meadows-row': { Rücken: 1, Bizeps: 0.5, Schultern: 0.4 },
  'landmine-press': { Schultern: 1, Brust: 0.5, Trizeps: 0.5 },
  'machine-lateral': { Schultern: 1 },
  'rear-delt-machine': { Schultern: 1, Rücken: 0.5 },
  'curl-machine': { Bizeps: 1 },
  'tri-ext-machine': { Trizeps: 1 },
  'plate-pulldown': { Rücken: 1, Bizeps: 0.6 },
  'pulldown-machine': { Rücken: 1, Bizeps: 0.6 },
  'close-pulldown': { Rücken: 1, Bizeps: 0.6 },
  'underhand-pulldown': { Rücken: 1, Bizeps: 0.7 },
  'single-arm-pulldown': { Rücken: 1, Bizeps: 0.4 },
  'seated-row-machine': { Rücken: 1, Bizeps: 0.5, Schultern: 0.4 },
  'plate-low-row': { Rücken: 1, Bizeps: 0.5, Schultern: 0.3 },
  'plate-high-row': { Rücken: 1, Bizeps: 0.5, Schultern: 0.4 },
  'landmine-row': { Rücken: 1, Bizeps: 0.5, Schultern: 0.4 },
  'wide-cable-row': { Rücken: 1, Schultern: 0.6, Bizeps: 0.4 },
  'pullover-machine': { Rücken: 1, Brust: 0.3, Trizeps: 0.3 },
  'back-ext-machine': { Rücken: 1, Gesäß: 0.5 },
  shrug: { Rücken: 1 },
  'shrug-machine': { Rücken: 1 },
  'smith-bench': { Brust: 1, Trizeps: 0.6, Schultern: 0.5 },
  'decline-bench': { Brust: 1, Trizeps: 0.6, Schultern: 0.3 },
  'plate-incline-press': { Brust: 1, Schultern: 0.7, Trizeps: 0.5 },
  'plate-decline-press': { Brust: 1, Trizeps: 0.5, Schultern: 0.3 },
  pushup: { Brust: 1, Trizeps: 0.6, Schultern: 0.5, Bauch: 0.2 },
  'low-cable-fly': { Brust: 1, Schultern: 0.4 },
  'incline-db-fly': { Brust: 1, Schultern: 0.4 },
  'plate-shoulder-press': { Schultern: 1, Trizeps: 0.6, Brust: 0.2 },
  'smith-ohp': { Schultern: 1, Trizeps: 0.6, Brust: 0.2 },
  arnold: { Schultern: 1, Trizeps: 0.5 },
  'cable-upright-row': { Schultern: 1, Rücken: 0.5, Bizeps: 0.2 },
  'cable-rear-fly': { Schultern: 1, Rücken: 0.5 },
  'db-rear-delt': { Schultern: 1, Rücken: 0.5 },
  'front-raise': { Schultern: 1, Brust: 0.2 },
  'plate-legpress': { Quadrizeps: 1, Gesäß: 0.6, Beinbeuger: 0.2 },
  'seated-legpress': { Quadrizeps: 1, Gesäß: 0.5 },
  'smith-split': { Quadrizeps: 1, Gesäß: 0.8 },
  'sumo-deadlift': { Gesäß: 1, Quadrizeps: 0.6, Rücken: 0.7, Beinbeuger: 0.6, Bauch: 0.2 },
  'good-morning': { Beinbeuger: 1, Gesäß: 0.8, Rücken: 0.7 },
  'step-up': { Quadrizeps: 1, Gesäß: 0.8 },
  'sissy-squat': { Quadrizeps: 1 },
  'single-leg-ext': { Quadrizeps: 1 },
  'standing-leg-curl': { Beinbeuger: 1, Waden: 0.2 },
  'plate-leg-curl': { Beinbeuger: 1, Waden: 0.2 },
  'cable-kickback': { Gesäß: 1, Beinbeuger: 0.3 },
  'smith-calf': { Waden: 1 },
  'donkey-calf': { Waden: 1 },
  'plate-seated-calf': { Waden: 1 },
  'cable-curl': { Bizeps: 1 },
  'spider-curl': { Bizeps: 1 },
  'plate-preacher': { Bizeps: 1 },
  'rope-pushdown': { Trizeps: 1 },
  'close-grip-bench': { Trizeps: 1, Brust: 0.7, Schultern: 0.4 },
  'db-kickback': { Trizeps: 1 },
  'plate-dip': { Trizeps: 1, Brust: 0.6, Schultern: 0.3 },
  'decline-crunch': { Bauch: 1 },
  woodchop: { Bauch: 1 },
  'ab-coaster': { Bauch: 1 },
  'captains-chair': { Bauch: 1 },
};

for (const e of DEFAULT_EXERCISES) e.activation = ACTIVATION[e.id];

/** Beanspruchung einer Übung – aus der Tabelle oder aus Haupt-/Nebenmuskeln abgeleitet. */
export function activationOf(e: Exercise): Partial<Record<Muscle, number>> {
  if (e.activation && Object.keys(e.activation).length) return e.activation;
  const out: Partial<Record<Muscle, number>> = {};
  e.secondary?.forEach((m) => (out[m] = 0.5));
  if (e.primary) out[e.primary] = 1;
  return out;
}

/** Satzpause in Sekunden (Fallback nach Übungstyp). */
/** Standard oder Spezialgerät (alte eigene Übungen ohne Angabe gelten als Standard). */
export const gymLevel = (e: Exercise): GymLevel => e.gym ?? 'standard';

export const restSeconds = (e: Exercise) => e.rest ?? (e.type === 'compound' ? 150 : 90);
