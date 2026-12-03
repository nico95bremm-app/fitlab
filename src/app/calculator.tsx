import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { C, Card, CardTitle, Chips, Field, Muted, Stat, num, s } from '../components/ui';
import { bestByExercise, percentTable } from '../lib/progress';
import { estimated1RM, fmt } from '../lib/progression';
import { useStore } from '../lib/store';

export default function CalculatorScreen() {
  const { workouts, exercises } = useStore();
  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState('');
  const [rir, setRir] = useState('');
  const [step, setStep] = useState<1 | 2.5 | 5>(2.5);
  const [direct, setDirect] = useState<number | null>(null);
  const [key, setKey] = useState(0);

  const bests = useMemo(
    () =>
      Object.values(bestByExercise(workouts))
        .sort((a, b) => b.sessions - a.sessions)
        .slice(0, 8),
    [workouts],
  );
  const exName = (id: string) => exercises.find((e) => e.id === id)?.name ?? id;

  const calc = estimated1RM(num(weight), Math.round(num(reps)), rir ? num(rir) : 0);
  const oneRm = direct ?? calc;
  const table = oneRm > 0 ? percentTable(oneRm, step) : [];

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <Card>
        <CardTitle icon="calculator" title="Maximalkraft schätzen" color={C.accent} />
        <Muted style={{ fontSize: 13 }}>Gib einen Satz ein, den du geschafft hast. Daraus wird dein 1RM (Gewicht für genau eine Wiederholung) geschätzt.</Muted>
        <View style={s.row} key={key}>
          <Field label="Gewicht" suffix="kg" keyboardType="decimal-pad" defaultValue={weight} onChangeText={(t) => (setWeight(t), setDirect(null))} placeholder="80" />
          <Field label="Wdh." keyboardType="number-pad" defaultValue={reps} onChangeText={(t) => (setReps(t), setDirect(null))} placeholder="8" />
          <Field label="Reserve (RIR)" keyboardType="number-pad" defaultValue={rir} onChangeText={(t) => (setRir(t), setDirect(null))} placeholder="0" />
        </View>
        {bests.length > 0 && (
          <>
            <Text style={s.label}>Oder aus deinen Bestleistungen</Text>
            <View style={s.chips}>
              {bests.map((b) => (
                <Pressable
                  key={b.exerciseId}
                  onPress={() => {
                    setWeight(String(b.weight));
                    setReps(String(b.reps));
                    setRir('');
                    setDirect(b.e1rm);
                    setKey((k) => k + 1);
                  }}
                  style={s.chip}
                >
                  <Text style={s.chipText}>
                    {exName(b.exerciseId)} · {fmt(Math.round(b.e1rm))} kg
                  </Text>
                </Pressable>
              ))}
            </View>
          </>
        )}
        <View style={s.row}>
          <Stat label="Geschätztes 1RM" value={oneRm > 0 ? fmt(Math.round(oneRm * 2) / 2) : '–'} unit="kg" color={C.accent} />
        </View>
        <Muted style={{ fontSize: 12 }}>
          Epley-Formel: 1RM = Gewicht × (1 + Wdh. ÷ 30). Wiederholungen in Reserve zählen mit. Am genauesten bei bis zu etwa 10 Wiederholungen.
        </Muted>
      </Card>

      <Card>
        <CardTitle icon="grid" title="Prozent-Tabelle" color={C.blue} />
        <Text style={s.label}>Runden auf</Text>
        <Chips
          options={[
            { value: 1 as const, label: '1 kg' },
            { value: 2.5 as const, label: '2,5 kg' },
            { value: 5 as const, label: '5 kg' },
          ]}
          value={step}
          onChange={setStep}
          color={C.blue}
        />
        {table.length === 0 ? (
          <Muted>Gib oben einen Satz ein, dann erscheint hier, welches Gewicht welcher Intensität entspricht.</Muted>
        ) : (
          <View>
            <View style={[s.row, { paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: C.border }]}>
              <Text style={[s.label, { flex: 1, marginBottom: 0 }]}>Intensität</Text>
              <Text style={[s.label, { flex: 1, marginBottom: 0, textAlign: 'right' }]}>Gewicht</Text>
              <Text style={[s.label, { flex: 1, marginBottom: 0, textAlign: 'right' }]}>ca. Wdh.</Text>
            </View>
            {table.map((r) => (
              <View key={r.pct} style={[s.row, { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.border }]}>
                <Text style={[s.text, { flex: 1, fontWeight: '700', color: r.pct >= 85 ? C.danger : r.pct >= 70 ? C.warn : C.accent }]}>{r.pct} %</Text>
                <Text style={[s.text, { flex: 1, textAlign: 'right', fontWeight: '700', fontVariant: ['tabular-nums'] }]}>{fmt(r.weight)} kg</Text>
                <Text style={[s.text, { flex: 1, textAlign: 'right', color: C.muted }]}>{r.reps}</Text>
              </View>
            ))}
          </View>
        )}
        <Muted style={{ fontSize: 12 }}>
          Rot = Maximalkraftbereich (1–5 Wdh.), gelb = Kraft und Muskelaufbau (6–12), grün = Muskelaufbau und Kraftausdauer (12+). Für Muskelaufbau
          funktionieren laut Studien alle Bereiche von etwa 30–85 %, solange die Sätze nah ans Muskelversagen gehen.
        </Muted>
      </Card>
    </ScrollView>
  );
}
