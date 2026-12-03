import { useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop, Text as SvgText } from 'react-native-svg';
import { C } from './ui';

export interface Point {
  x: number; // Zeitstempel
  y: number;
}

/**
 * Liniendiagramm mit Flächenverlauf. `trend` wird als zweite, kräftige Linie gezeichnet
 * (z. B. 7-Tage-Mittelwert), die Rohwerte dann als Punkte.
 */
export function LineChart({
  points,
  trend,
  unit,
  height = 170,
  color = C.accent,
}: {
  points: Point[];
  trend?: Point[];
  unit: string;
  height?: number;
  color?: string;
}) {
  const [width, setWidth] = useState(0);
  if (points.length < 2) {
    return (
      <View style={{ height: 70, justifyContent: 'center', alignItems: 'center', backgroundColor: C.cardAlt, borderRadius: 12 }}>
        <Text style={{ color: C.muted }}>Ab zwei Einträgen erscheint hier dein Verlauf.</Text>
      </View>
    );
  }
  const pad = { l: 34, r: 12, t: 14, b: 22 };
  const all = [...points, ...(trend ?? [])];
  const xs = all.map((p) => p.x);
  const ys = all.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  let minY = Math.min(...ys);
  let maxY = Math.max(...ys);
  if (maxY - minY < 1) {
    minY -= 1;
    maxY += 1;
  }
  const spanY = maxY - minY;
  minY -= spanY * 0.12;
  maxY += spanY * 0.12;
  const w = Math.max(width - pad.l - pad.r, 1);
  const h = height - pad.t - pad.b;
  const px = (x: number) => pad.l + (maxX === minX ? w / 2 : ((x - minX) / (maxX - minX)) * w);
  const py = (y: number) => pad.t + h - ((y - minY) / (maxY - minY)) * h;
  const main = trend && trend.length > 1 ? trend : points;
  const d = main.map((p, i) => `${i ? 'L' : 'M'}${px(p.x).toFixed(1)},${py(p.y).toFixed(1)}`).join(' ');
  const area = `${d} L${px(main[main.length - 1].x).toFixed(1)},${pad.t + h} L${px(main[0].x).toFixed(1)},${pad.t + h} Z`;
  const ticks = [minY + (maxY - minY) * 0.15, (minY + maxY) / 2, maxY - (maxY - minY) * 0.15];
  const fmtDate = (t: number) => new Date(t).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });
  const last = main[main.length - 1];
  const decimals = maxY - minY < 10 ? 1 : 0;

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height }}>
      {width > 0 && (
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={color} stopOpacity={0.35} />
              <Stop offset="1" stopColor={color} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          {ticks.map((t) => (
            <Line key={t} x1={pad.l} x2={width - pad.r} y1={py(t)} y2={py(t)} stroke={C.border} strokeWidth={1} strokeDasharray="3 5" />
          ))}
          {ticks.map((t) => (
            <SvgText key={`l${t}`} x={pad.l - 6} y={py(t) + 4} fill={C.muted} fontSize={10} textAnchor="end">
              {t.toFixed(decimals).replace('.', ',')}
            </SvgText>
          ))}
          <Path d={area} fill="url(#fill)" />
          {trend && trend.length > 1 &&
            points.map((p) => <Circle key={`p${p.x}`} cx={px(p.x)} cy={py(p.y)} r={2.5} fill={C.muted} opacity={0.8} />)}
          <Path d={d} stroke={color} strokeWidth={3} fill="none" strokeLinejoin="round" strokeLinecap="round" />
          <Circle cx={px(last.x)} cy={py(last.y)} r={6} fill={color} opacity={0.25} />
          <Circle cx={px(last.x)} cy={py(last.y)} r={3.5} fill={color} />
          <SvgText x={pad.l} y={height - 5} fill={C.muted} fontSize={10}>
            {fmtDate(minX)}
          </SvgText>
          <SvgText x={width - pad.r} y={height - 5} fill={C.muted} fontSize={10} textAnchor="end">
            {fmtDate(maxX)}
          </SvgText>
        </Svg>
      )}
      <Text style={{ position: 'absolute', right: 12, top: -2, color: C.muted, fontSize: 11 }}>{unit}</Text>
    </View>
  );
}

/** Einfaches Balkendiagramm, z. B. Volumen pro Woche. */
export function BarChart({ values, labels, height = 120, color = C.accent }: { values: number[]; labels: string[]; height?: number; color?: string }) {
  const max = Math.max(1, ...values);
  return (
    <View style={{ height, flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
      {values.map((v, i) => (
        <View key={i} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
          <View
            style={{
              width: '100%',
              height: Math.max(3, (v / max) * (height - 20)),
              backgroundColor: i === values.length - 1 ? color : color + '66',
              borderRadius: 6,
            }}
          />
          <Text style={{ color: C.muted, fontSize: 10 }}>{labels[i]}</Text>
        </View>
      ))}
    </View>
  );
}
