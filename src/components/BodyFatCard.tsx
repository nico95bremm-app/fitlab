import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { bmiBodyFat, fatCategory, navyBodyFat, SHAPES, type ShapeLevel } from '../lib/bodyfat';
import { ageFromBirthYear, type Sex } from '../lib/calories';
import { fmt } from '../lib/progression';
import { useStore } from '../lib/store';
import { Button, C, Card, CardTitle, Chips, Field, Muted, num, s } from './ui';

type Method = 'shape' | 'tape' | 'bmi';

/** Stilisierte Figur von vorne. softness 0 = sehr schlank, 1 = viel Bauch. */
function Figure({ sex, softness, color }: { sex: Sex; softness: number; color: string }) {
  const f = sex === 'w';
  const sh = f ? 21 : 26; // Schulter
  const ch = f ? 19 + softness * 4 : 22 + softness * 3; // Brust
  const wa = f ? 12 + softness * 11 : 15 + softness * 12; // Taille
  const hp = f ? 22 + softness * 8 : 17 + softness * 8; // Hüfte
  const belly = softness * 7; // Bauchwölbung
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

export function BodyFatCard() {
  const { profile, setProfile, measurements, addMeasurement } = useStore();
  const latest = measurements[measurements.length - 1];
  const lastWith = (k: 'neckCm' | 'waistCm' | 'hipCm') => [...measurements].reverse().find((m) => m[k] != null)?.[k];
  const [method, setMethod] = useState<Method>('shape');
  const [shape, setShape] = useState<ShapeLevel | null>(null);
  const [neck, setNeck] = useState(lastWith('neckCm') ? String(lastWith('neckCm')) : '');
  const [waist, setWaist] = useState(lastWith('waistCm') ? String(lastWith('waistCm')) : '');
  const [hip, setHip] = useState(lastWith('hipCm') ? String(lastWith('hipCm')) : '');
  const [saved, setSaved] = useState(false);
  const sex = profile.sex;

  const result =
    method === 'shape'
      ? (shape?.pct ?? null)
      : method === 'tape'
        ? navyBodyFat(sex, profile.heightCm, num(neck), num(waist), sex === 'w' ? num(hip) : undefined)
        : latest
          ? bmiBodyFat(sex, latest.weightKg, profile.heightCm, ageFromBirthYear(profile.birthYear))
          : null;
  const accuracy = method === 'shape' ? '±3–5 Prozentpunkte' : method === 'tape' ? '±3–4 Prozentpunkte' : '±5 Prozentpunkte, ungenau bei viel Muskulatur';

  const save = () => {
    if (result == null || !latest) return;
    const m: Parameters<typeof addMeasurement>[0] = { date: new Date().toISOString(), weightKg: latest.weightKg, bodyFatPct: result };
    if (method === 'tape') {
      m.neckCm = num(neck);
      m.waistCm = num(waist);
      if (sex === 'w') m.hipCm = num(hip);
    }
    addMeasurement(m);
    setSaved(true);
  };

  return (
    <Card>
      <CardTitle icon="body" title="Körperfett schätzen" color={C.pink} />
      <Chips
        options={[
          { value: 'm' as const, label: 'Mann' },
          { value: 'w' as const, label: 'Frau' },
        ]}
        value={sex}
        onChange={(v) => (setProfile({ sex: v }), setShape(null), setSaved(false))}
        color={C.blue}
      />
      <Chips
        options={[
          { value: 'shape' as const, label: 'Nach Körperform' },
          { value: 'tape' as const, label: 'Mit Maßband' },
          { value: 'bmi' as const, label: 'Aus Gewicht' },
        ]}
        value={method}
        onChange={(v) => (setMethod(v), setSaved(false))}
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
                  onPress={() => (setShape(lv), setSaved(false))}
                  style={{
                    width: '31%',
                    flexGrow: 1,
                    alignItems: 'center',
                    paddingVertical: 8,
                    borderRadius: 14,
                    backgroundColor: on ? C.pink + '22' : C.cardAlt,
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
            <Field label="Hals" suffix="cm" keyboardType="decimal-pad" value={neck} onChangeText={(t) => (setNeck(t), setSaved(false))} placeholder="38" />
            <Field label="Bauch" suffix="cm" keyboardType="decimal-pad" value={waist} onChangeText={(t) => (setWaist(t), setSaved(false))} placeholder="85" />
            {sex === 'w' && <Field label="Hüfte" suffix="cm" keyboardType="decimal-pad" value={hip} onChangeText={(t) => (setHip(t), setSaved(false))} placeholder="98" />}
          </View>
          <Muted style={{ fontSize: 12 }}>
            Hals: direkt unter dem Kehlkopf. Bauch: {sex === 'm' ? 'auf Höhe des Bauchnabels' : 'an der schmalsten Stelle'}, entspannt ausatmen.
            {sex === 'w' ? ' Hüfte: an der breitesten Stelle des Pos.' : ''} Größe aus deinem Profil: {profile.heightCm} cm. Methode der US-Marine (Hodgdon & Beckett).
          </Muted>
        </>
      )}

      {method === 'bmi' && (
        <Muted style={{ fontSize: 13 }}>
          {latest
            ? `Aus Gewicht (${fmt(latest.weightKg)} kg), Größe, Alter und Geschlecht (Formel nach Deurenberg). Die gröbste Methode: Wer viel Muskeln hat, wird hier zu hoch geschätzt.`
            : 'Trag unten zuerst dein Gewicht ein.'}
        </Muted>
      )}

      {result != null && (
        <View style={{ backgroundColor: C.cardAlt, borderRadius: 14, padding: 12, gap: 4, alignItems: 'center' }}>
          <Text style={s.label}>Geschätztes Körperfett</Text>
          <Text style={{ color: C.text, fontSize: 32, fontWeight: '800' }}>
            {fmt(Math.round(result * 10) / 10)}
            <Text style={{ color: C.muted, fontSize: 15 }}> %</Text>
          </Text>
          <Text style={{ color: C.pink, fontWeight: '700' }}>{fatCategory(sex, result)}</Text>
          <Muted style={{ fontSize: 12 }}>Genauigkeit etwa {accuracy}</Muted>
        </View>
      )}
      {result != null &&
        (latest ? (
          <Button title={saved ? 'Gespeichert ✓' : 'Als Messung speichern'} icon="save-outline" small onPress={save} />
        ) : (
          <Muted style={{ fontSize: 12 }}>Zum Speichern trag unten zuerst dein Gewicht ein.</Muted>
        ))}
      <Muted style={{ fontSize: 12 }}>
        Gespeichert fließt der Wert in den Kalorienrechner ein (Grundumsatz über die fettfreie Masse) und erscheint im Verlauf unter „Körperfett“.
      </Muted>
    </Card>
  );
}
