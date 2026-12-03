import { useState, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import Svg, { Defs, Ellipse, G, LinearGradient, Path, Stop, Text as SvgText } from 'react-native-svg';
import type { Muscle } from '../data/exercises';
import { C } from './ui';

const SKIN = '#2A303A';
const SKIN_EDGE = '#3A414D';
const NEUTRAL = '#333A46'; // Muskeln ohne eigene Gruppe (Unterarme, Adduktoren …)
const LINE = '#0E1116';

// Farbskala: grün (wenig) → gelb → orange → rot (sehr stark)
const STOPS: [number, [number, number, number]][] = [
  [0, [61, 220, 151]],
  [0.4, [250, 204, 21]],
  [0.7, [249, 115, 22]],
  [1, [239, 68, 68]],
];

/** Farbe nach Belastung: 0 = grau, sonst stufenlos grün → gelb → orange → rot (ab `full`). */
export function muscleColor(load: number, full = 20): string {
  if (load <= 0.05) return NEUTRAL;
  const t = Math.min(1, load / full);
  let i = 0;
  while (i < STOPS.length - 2 && t > STOPS[i + 1][0]) i++;
  const [t0, c0] = STOPS[i];
  const [t1, c1] = STOPS[i + 1];
  const f = (t - t0) / (t1 - t0);
  const rgb = c0.map((v, k) => Math.round(v + (c1[k] - v) * f));
  return `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
}

type Pt = [number, number];

/** Geschlossener, weicher Pfad durch die Punkte (Catmull-Rom → Bézier). */
function smooth(pts: Pt[]): string {
  const n = pts.length;
  const p = (i: number) => pts[(i + n) % n];
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < n; i++) {
    const [x0, y0] = p(i - 1);
    const [x1, y1] = p(i);
    const [x2, y2] = p(i + 1);
    const [x3, y3] = p(i + 2);
    const c1x = x1 + (x2 - x0) / 6;
    const c1y = y1 + (y2 - y0) / 6;
    const c2x = x2 - (x3 - x1) / 6;
    const c2y = y2 - (y3 - y1) / 6;
    d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${x2},${y2}`;
  }
  return d + ' Z';
}

const mirrorPts = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [200 - x, y] as Pt);
const both = (pts: Pt[]) => [smooth(pts), smooth(mirrorPts(pts))];

// Außenkontur (linke Körperhälfte von der Halsmitte bis zum Schritt), wird gespiegelt.
const HALF_OUTLINE: Pt[] = [
  [92, 57], [90, 68], [76, 74], [60, 80], [49, 92], [45, 112], [43, 134], [41, 152], [37, 176], [35, 200], [32, 214],
  [34, 228], [40, 232], [45, 222], [46, 204], [51, 180], [56, 156], [60, 134], [64, 114], [67, 138], [70, 166],
  [67, 194], [64, 226], [66, 260], [71, 292], [67, 322], [72, 352], [76, 372], [70, 386], [80, 391], [92, 388],
  [92, 372], [95, 340], [95, 300], [97, 262], [98, 230], [100, 214],
];
const OUTLINE = smooth([...HALF_OUTLINE, ...mirrorPts(HALF_OUTLINE).reverse().slice(1, -1)]);

type Region = { muscle: Muscle | null; d: string[] };

const FOREARM: Pt[] = [[50, 156], [44, 172], [40, 198], [45, 202], [50, 180], [55, 160]];

const FRONT: Region[] = [
  { muscle: 'Rücken', d: both([[92, 62], [80, 72], [90, 76], [98, 72]]) }, // oberer Trapez
  { muscle: 'Schultern', d: both([[62, 82], [51, 93], [48, 112], [56, 116], [64, 104], [72, 86]]) },
  { muscle: 'Brust', d: both([[99, 86], [78, 84], [67, 97], [67, 114], [80, 123], [99, 121]]) },
  { muscle: 'Bizeps', d: both([[58, 118], [50, 126], [47, 145], [52, 152], [58, 144], [62, 124]]) },
  { muscle: null, d: both(FOREARM) },
  {
    muscle: 'Bauch',
    d: [
      ...both([[98, 127], [88, 128], [87, 142], [98, 142]]),
      ...both([[98, 146], [87, 146], [87, 161], [98, 161]]),
      ...both([[98, 165], [88, 165], [89, 182], [98, 186]]),
      ...both([[71, 128], [67, 150], [72, 176], [83, 184], [84, 134]]), // schräge Bauchmuskeln
    ],
  },
  { muscle: 'Quadrizeps', d: both([[74, 204], [67, 236], [71, 276], [83, 290], [93, 274], [96, 232], [90, 208]]) },
  { muscle: null, d: both([[96, 222], [92, 240], [93, 262], [98, 246]]) }, // Adduktoren
  { muscle: 'Waden', d: both([[72, 300], [69, 326], [75, 350], [82, 336], [84, 304]]) },
];

const BACK: Region[] = [
  { muscle: 'Rücken', d: both([[100, 60], [88, 66], [70, 79], [84, 90], [94, 110], [100, 124]]) }, // Trapez
  { muscle: 'Schultern', d: both([[62, 82], [51, 93], [48, 112], [56, 116], [64, 104], [70, 88]]) },
  { muscle: 'Rücken', d: both([[69, 100], [67, 128], [76, 164], [96, 176], [97, 132], [86, 106]]) }, // Latissimus
  { muscle: 'Rücken', d: both([[99, 140], [91, 146], [90, 184], [99, 190]]) }, // unterer Rücken
  { muscle: 'Trizeps', d: both([[58, 116], [49, 126], [46, 146], [53, 152], [60, 140], [63, 122]]) },
  { muscle: null, d: both(FOREARM) },
  { muscle: 'Gesäß', d: both([[99, 192], [82, 188], [68, 200], [70, 222], [86, 230], [99, 222]]) },
  { muscle: 'Beinbeuger', d: both([[71, 232], [67, 258], [74, 288], [86, 290], [94, 260], [96, 234]]) },
  { muscle: 'Waden', d: both([[71, 300], [66, 324], [73, 352], [84, 352], [93, 326], [91, 300]]) },
];

function Figure({
  regions,
  values,
  full,
  selected,
  onSelect,
  label,
  back,
}: {
  regions: Region[];
  values: Partial<Record<Muscle, number>>;
  full: number;
  selected: Muscle | null;
  onSelect: (m: Muscle) => void;
  label: string;
  back?: boolean;
}) {
  const gid = back ? 'skinB' : 'skinF';
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Svg width="100%" height={320} viewBox="22 14 156 394">
        <Defs>
          <LinearGradient id={gid} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#22272F" />
            <Stop offset="0.5" stopColor={SKIN} />
            <Stop offset="1" stopColor="#22272F" />
          </LinearGradient>
        </Defs>
        <Ellipse cx={100} cy={36} rx={16} ry={20} fill={`url(#${gid})`} stroke={SKIN_EDGE} strokeWidth={1.2} />
        {back && <Path d="M86,30 Q100,18 114,30" stroke={SKIN_EDGE} strokeWidth={1.5} fill="none" />}
        <Path d={OUTLINE} fill={`url(#${gid})`} stroke={SKIN_EDGE} strokeWidth={1.2} />
        {regions.map((r, i) => (
          <G key={i}>
            {r.d.map((d, k) => {
              const active = r.muscle != null && selected === r.muscle;
              return (
                <Path
                  key={k}
                  d={d}
                  fill={r.muscle ? muscleColor(values[r.muscle] ?? 0, full) : NEUTRAL}
                  opacity={r.muscle ? 1 : 0.7}
                  stroke={active ? '#FFFFFF' : LINE}
                  strokeWidth={active ? 1.8 : 0.9}
                  onPress={r.muscle ? () => onSelect(r.muscle as Muscle) : undefined}
                />
              );
            })}
          </G>
        ))}
        <SvgText
          x={100}
          y={404}
          fill={C.muted}
          fontSize={10}
          textAnchor="middle"
          fontWeight="700"
          fontFamily="System, -apple-system, Segoe UI, sans-serif"
          letterSpacing={1}
        >
          {label.toUpperCase()}
        </SvgText>
      </Svg>
    </View>
  );
}

/**
 * Körperfigur vorne/hinten. Jeder Muskel wird nach seiner Belastung eingefärbt
 * (grün = wenig, rot = sehr stark). Antippen zeigt Details.
 */
export function BodyMap({
  values,
  full,
  describe,
  legend = ['wenig', 'sehr stark'],
}: {
  values: Partial<Record<Muscle, number>>;
  /** Wert, ab dem ein Muskel voll rot ist */
  full: number;
  describe?: (m: Muscle, v: number) => ReactNode;
  legend?: [string, string];
}) {
  const [selected, setSelected] = useState<Muscle | null>(null);
  const v = selected ? values[selected] ?? 0 : 0;
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row' }}>
        <Figure regions={FRONT} values={values} full={full} selected={selected} onSelect={setSelected} label="Vorne" />
        <Figure regions={BACK} values={values} full={full} selected={selected} onSelect={setSelected} label="Hinten" back />
      </View>
      <View style={{ minHeight: 22, alignItems: 'center', paddingHorizontal: 8 }}>
        {selected ? (
          describe ? (
            describe(selected, v)
          ) : (
            <Text style={{ color: C.text, fontWeight: '700' }}>
              {selected}: {Math.round((v / full) * 100)} %
            </Text>
          )
        ) : (
          <Text style={{ color: C.muted, fontSize: 13 }}>Tippe auf einen Muskel für Details</Text>
        )}
      </View>
      <View style={{ gap: 4, paddingHorizontal: 8 }}>
        <View style={{ flexDirection: 'row', height: 10 }}>
          <View style={{ width: 18, backgroundColor: NEUTRAL, marginRight: 4, borderRadius: 3 }} />
          <View style={{ flex: 1, flexDirection: 'row', borderRadius: 5, overflow: 'hidden' }}>
            {Array.from({ length: 30 }, (_, k) => (
              <View key={k} style={{ flex: 1, backgroundColor: muscleColor(((k + 0.5) / 30) * full, full) }} />
            ))}
          </View>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={{ color: C.muted, fontSize: 11 }}>grau = nicht trainiert</Text>
          <Text style={{ color: C.muted, fontSize: 11 }}>
            grün = {legend[0]} · rot = {legend[1]}
          </Text>
        </View>
      </View>
    </View>
  );
}
