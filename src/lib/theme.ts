// Hell/Dunkel-Modus und Akzentfarbe.
// Die Farben werden einmal beim Start festgelegt (viele Styles werden beim Laden erzeugt).
// Eine Änderung wird gespeichert und die App danach neu geladen.

export type ThemeMode = 'dark' | 'light' | 'auto';
export type AccentKey = 'gruen' | 'blau' | 'lila' | 'orange' | 'pink' | 'rot';

export interface ThemeSettings {
  mode: ThemeMode;
  accent: AccentKey;
}

/** Akzentfarben: [Hauptfarbe, Verlaufsfarbe] je für dunklen und hellen Hintergrund. */
export const ACCENTS: Record<AccentKey, { label: string; dark: [string, string]; light: [string, string] }> = {
  gruen: { label: 'Grün', dark: ['#3DDC97', '#22B8CF'], light: ['#12A26A', '#0E8FA3'] },
  blau: { label: 'Blau', dark: ['#5AA9FF', '#6366F1'], light: ['#2563EB', '#4F46E5'] },
  lila: { label: 'Lila', dark: ['#A78BFA', '#F472B6'], light: ['#7C3AED', '#C026D3'] },
  orange: { label: 'Orange', dark: ['#FBBF24', '#F97316'], light: ['#D97706', '#EA580C'] },
  pink: { label: 'Pink', dark: ['#F472B6', '#FB7185'], light: ['#DB2777', '#E11D48'] },
  rot: { label: 'Rot', dark: ['#F87171', '#FB923C'], light: ['#DC2626', '#EA580C'] },
};

const IS_PREVIEW = process.env.EXPO_PUBLIC_FITLAB_PREVIEW === '1';
const KEY = IS_PREVIEW ? 'fitlab-vorschau-theme' : 'fitlab-theme';
const DEFAULT: ThemeSettings = { mode: 'dark', accent: 'gruen' };

const hasDom = typeof window !== 'undefined' && typeof localStorage !== 'undefined';

function load(): ThemeSettings {
  if (!hasDom) return DEFAULT;
  try {
    const raw = localStorage.getItem(KEY);
    const v = raw ? (JSON.parse(raw) as Partial<ThemeSettings>) : {};
    return {
      mode: v.mode === 'light' || v.mode === 'auto' ? v.mode : 'dark',
      accent: v.accent && v.accent in ACCENTS ? v.accent : 'gruen',
    };
  } catch {
    return DEFAULT;
  }
}

export const THEME = load();

function resolveDark(mode: ThemeMode): boolean {
  if (mode === 'auto') {
    if (hasDom && typeof window.matchMedia === 'function') return !window.matchMedia('(prefers-color-scheme: light)').matches;
    return true;
  }
  return mode === 'dark';
}

export const IS_DARK = resolveDark(THEME.mode);

/** Mischt zwei Hex-Farben (t = Anteil von b). */
export function mix(a: string, b: string, t: number): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

function palette(dark: boolean, accent: AccentKey) {
  const [a1, a2] = ACCENTS[accent][dark ? 'dark' : 'light'];
  const base = dark
    ? {
        bg: '#0A0C0F',
        card: '#14171C',
        cardAlt: '#1C2027',
        cardHi: '#232831',
        border: '#262B33',
        text: '#F3F5F8',
        muted: '#8E98A6',
        warn: '#F5B84C',
        danger: '#F2665C',
        blue: '#5AA9FF',
        purple: '#A78BFA',
        pink: '#F472B6',
        cyan: '#22B8CF',
        // Körperkarte
        skin: '#2A303A',
        skinEdge: '#3A414D',
        skinNeutral: '#333A46',
        skinLine: '#0E1116',
      }
    : {
        bg: '#F2F4F7',
        card: '#FFFFFF',
        cardAlt: '#EDF0F4',
        cardHi: '#FFFFFF',
        border: '#DCE1E8',
        text: '#12161C',
        muted: '#5D6774',
        warn: '#C77700',
        danger: '#D93A30',
        blue: '#2F74D0',
        purple: '#7556D8',
        pink: '#C8377D',
        cyan: '#0E8FA3',
        skin: '#D9DEE5',
        skinEdge: '#C2C9D3',
        skinNeutral: '#CDD3DB',
        skinLine: '#FFFFFF',
      };
  return {
    ...base,
    accent: a1,
    accent2: a2,
    /** Dezente Fläche in Akzentfarbe (z. B. Zielbereich, erledigte Übung) */
    accentDim: mix(base.card, a1, dark ? 0.22 : 0.18),
    /** Schrift auf Akzentfarbe (Knöpfe, Verlauf) */
    onAccent: dark ? '#05130C' : '#FFFFFF',
    /** Leicht getönte Flächen */
    dangerDim: mix(base.card, base.danger, dark ? 0.18 : 0.12),
    warnDim: mix(base.card, base.warn, dark ? 0.35 : 0.3),
    shadow: dark ? '#000000' : '#1B2430',
  };
}

export const C = palette(IS_DARK, THEME.accent);
export type Colors = typeof C;

/** Hintergrund der Seite sofort passend setzen (verhindert hellen/dunklen Blitz). */
if (hasDom && typeof document !== 'undefined') {
  try {
    document.documentElement.style.background = C.bg;
    if (document.body) document.body.style.background = C.bg;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', C.bg);
  } catch {
    // egal
  }
}

/** Neue Darstellung speichern und App neu laden. */
export function saveTheme(next: ThemeSettings) {
  if (!hasDom) return false;
  localStorage.setItem(KEY, JSON.stringify(next));
  window.location.reload();
  return true;
}
