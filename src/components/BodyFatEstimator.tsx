import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { bmiBodyFat, fatCategory, navyBodyFat, SHAPES, type ShapeLevel } from '../lib/bodyfat';
import { ageFromBirthYear, type Sex } from '../lib/calories';
import { fmt } from '../lib/progression';
import { useStore } from '../lib/store';
import { Button, C, Chips, Field, Muted, num, s } from './ui';

type Method = 'shape' | 'tape' | 'bmi';
type TapeKey = 'neckCm' | 'waistCm' | 'hipCm';

/** Stilisierte Figur von vorne. softness 0 = sehr schlank, 1 = viel Bauch. */
function Figure({ sex, softness, color }: { sex: Sex; softness: number; color: string }) {
  const f = sex === 'w';
  const sh = f ? 21 : 26;
  const ch = f ? 19 + softness * 4 : 22 + softness * 3;
  const wa = f ? 12 + softness * 11 : 15 + softness * 12;
  const hp = f ? 22 + softness * 8 : 17 + softness * 8;
  const belly = softness * 7;
  const L = (x: number) => 50 - x;
  const R = (x: number) => 50 + x;
  const body = [
    `M ${L(5)} 28`,
    `L ${L(sh)} 36`,
    `Q ${L(sh + 2)} 46 ${L(ch)} 56`,
    `Q ${L(wa + belly)} 72 ${L(wa)} 84`,
    `Q ${L(hp + 2)} 96 ${L(hp)} 106`,
    `L ${L(hp - 3)} 152`,
    `L ${L(4)} 152`,
    `L 50 112`,
    `L ${R(4)} 152`,
    `L ${R(hp - 3)} 152`,
    `L ${R(hp)} 106`,
    `Q ${R(hp + 2)} 96 ${R(wa)} 84`,
    `Q ${R(wa + belly)} 72 ${R(ch)} 56`,
    `Q ${R(sh + 2)} 46 ${R(sh)} 36`,
    `L ${R(5)} 28 Z`,
  ].join(' ');
  const arm = (side: 1 | -1) => {
    const x0 = 50 + side * sh;
    const t = 5 + softness * 3;
    return `M ${x0} 36 Q ${x0 + side * (6 + t)} 60 ${x0 + side * (7 + t / 2)} 100 L ${x0 + side * (2 + t / 2)} 100 Q ${x0 + side * 3} 64 ${x0 - side * 2} 48 Z`;
  };
  const abs = Math.max(0, 1 - softness * 2.2);
  return (
    <Svg width="100%" height="100%" viewBox="0 0 100 160">
      <Circle cx={50} cy={16} r={10} fill={color} />
      <Path d={arm(-1)} fill={color} />
      <Path d={arm(1)} fill={color} />
      <Path d={body} fill={color} />
      {abs > 0 &&
        [64, 72, 80].flatMap((y) => [
          <Rect key={`l${y}`} x={44} y={y} width={5} height={5} rx={1.5} fill={C.bg} opacity={abs * 0.5} />,
          <Rect key={`r${y}`} x={51} y={y} width={5} height={5} rx={1.5} fill={C.bg} opacity={abs * 0.5} />,
        ])}
    </Svg>
  );
}

/**
 * Körperfett-Schätzung innerhalb von „Neue Messung“.
 * Nutzt dieselben Eingaben wie das Messformular (Gewicht, Hals, Bauch, Hüfte) und die Größe aus dem Profil;
 * leere Felder werden mit den letzten gespeicherten Werten gefüllt. Das Ergebnis landet im Feld „Körperfett“.
 */
export function BodyFatEstimator({
  weight,
  values,
  lastValues,
  onChange,
  onUse,
}: {
  weight?: number;
  values: Partial<Record<TapeKey, string>>;
  lastValues: Partial<Record<TapeKey, number>>;
  onChange: (k: TapeKey, v: string) => void;
  onUse: (pct: number) => void;
}) {
  const { profile, setProfile } = useStore();
  const [method, setMethod] = useState<Method>('shape');
  const [shape, setShape] = useState<ShapeLevel | null>(null);
  const sex = profile.sex;
  const val = (k: TapeKey) => num(values[k] ?? '') || lastValues[k] || 0;

  const result =
    method === 'shape'
      ? (shape?.pct ?? null)
      : method === 'tape'
        ? navyBodyFat(sex, profile.heightCm, val('neckCm'), val('waistCm'), sex === 'w' ? val('hipCm') : undefined)
        : weight
          ? bmiBodyFat(sex, weight, profile.heightCm, ageFromBirthYear(profile.birthYear))
          : null;
  const accuracy = method === 'shape' ? '±3–5 Prozentpunkte' : method === 'tape' ? '±3–4 Prozentpunkte' : '±5 Prozentpunkte, ungenau bei viel Muskulatur';

  const tapeField = (k: TapeKey, label: string) => (
    <Field
      label={label}
      suffix="cm"
      keyboardType="decimal-pad"
      value={values[k] ?? ''}
      onChangeText={(t) => onChange(k, t)}
      placeholder={lastValues[k] ? fmt(lastValues[k]!) : '–'}
    />
  );

  return (
    <View style={{ gap: 10, backgroundColor: C.cardAlt, borderRadius: 16, padding: 12 }}>
      <Chips
        options={[
          { value: 'm' as const, label: 'Mann' },
          { value: 'w' as const, label: 'Frau' },
        ]}
        value={sex}
        onChange={(v) => (setProfile({ sex: v }), setShape(null))}
        color={C.blue}
      />
      <Chips
        options={[
          { value: 'shape' as const, label: 'Nach Körperform' },
          { value: 'tape' as const, label: 'Mit Maßband' },
          { value: 'bmi' as const, label: 'Aus Gewicht' },
        ]}
        value={method}
        onChange={setMethod}
        color={C.pink}
      />

      {method === 'shape' && (
        <>
          <Muted style={{ fontSize: 13 }}>Welche Figur kommt dir im Spiegel am nächsten? Achte vor allem auf Bauch und Hüfte.</Muted>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {SHAPES[sex].map((lv) => {
              const on = shape?.pct === lv.pct;
              return (
                <Pressable
                  key={lv.pct}
                  onPress={() => setShape(lv)}
                  style={{
                    width: '31%',
                    flexGrow: 1,
                    alignItems: 'center',
                    paddingVertical: 8,
                    borderRadius: 14,
                    backgroundColor: on ? C.pink + '22' : C.card,
                    borderWidth: 1.5,
                    borderColor: on ? C.pink : 'transparent',
                  }}
                >
                  <View style={{ width: 54, height: 86 }}>
                    <Figure sex={sex} softness={lv.softness} color={on ? C.pink : '#5B6472'} />
                  </View>
                  <Text style={{ color: C.text, fontWeight: '700', fontSize: 13 }}>{lv.range}</Text>
                  <Text style={{ color: C.muted, fontSize: 11 }}>{lv.title}</Text>
                </Pressable>
              );
            })}
          </View>
          {shape && <Muted style={{ fontSize: 13 }}>{shape.text}</Muted>}
        </>
      )}

      {method === 'tape' && (
        <>
          <View style={s.row}>
            {tapeField('neckCm', 'Hals')}
            {tapeField('waistCm', 'Bauch')}
            {sex === 'w' && tapeField('hipCm', 'Hüfte')}
          </View>
          <Muted style={{ fontSize: 12 }}>
            Hals: direkt unter dem Kehlkopf. Bauch: {sex === 'm' ? 'auf Höhe des Bauchnabels' : 'an der schmalsten Stelle'}, entspannt ausatmen.
            {sex === 'w' ? ' Hüfte: an der breitesten Stelle des Pos.' : ''} Die Maße werden mit der Messung gespeichert. Leere Felder nehmen deinen letzten Wert.
            Methode der US-Marine (Hodgdon & Beckett).
          </Muted>
        </>
      )}

      {method === 'bmi' && (
        <Muted style={{ fontSize: 13 }}>
          {weight
            ? `Aus Gewicht (${fmt(weight)} kg), Größe, Alter und Geschlecht (Formel nach Deurenberg). Die gröbste Methode: Wer viel Muskeln hat, wird hier zu hoch geschätzt.`
            : 'Trag oben zuerst dein Gewicht ein.'}
        </Muted>
      )}

      {(method === 'tape' || method === 'bmi') && (
        <View style={s.row}>
          <Field
            label="Größe (aus dem Profil)"
            suffix="cm"
            keyboardType="number-pad"
            defaultValue={String(profile.heightCm)}
            onChangeText={(t) => {
              const h = num(t);
              if (h > 100 && h < 250) setProfile({ heightCm: h });
            }}
          />
        </View>
      )}

      {result != null && (
        <View style={{ backgroundColor: C.card, borderRadius: 14, padding: 12, gap: 4, alignItems: 'center' }}>
          <Text style={s.label}>Geschätztes Körperfett</Text>
          <Text style={{ color: C.text, fontSize: 30, fontWeight: '800' }}>
            {fmt(Math.round(result * 10) / 10)}
            <Text style={{ color: C.muted, fontSize: 15 }}> %</Text>
          </Text>
          <Text style={{ color: C.pink, fontWeight: '700' }}>{fatCategory(sex, result)}</Text>
          <Muted style={{ fontSize: 12 }}>Genauigkeit etwa {accuracy}</Muted>
        </View>
      )}
      {result != null && <Button title="In „Körperfett“ übernehmen" icon="arrow-up-circle-outline" small onPress={() => onUse(Math.round(result * 10) / 10)} />}
    </View>
  );
}
