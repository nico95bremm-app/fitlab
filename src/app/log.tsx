import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { ExercisePicker } from '../components/ExercisePicker';
import { WhenEditor } from '../components/WhenEditor';
import { Button, C, Card, CardTitle, IconButton, Muted, s } from '../components/ui';
import { useStore } from '../lib/store';

function yesterdayEvening() {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1, 18, 0).toISOString();
}

/** Vergangenes Training nachtragen. */
export default function LogScreen() {
  const { plans, exercises, logPastWorkout } = useStore();
  const { date } = useLocalSearchParams<{ date?: string }>();
  const [startedAt, setStartedAt] = useState(() => {
    // ?date=JJJJ-MM-TT aus dem Kalender: an diesem Tag um 18 Uhr
    const m = date?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return m ? new Date(+m[1], +m[2] - 1, +m[3], 18, 0).toISOString() : yesterdayEvening();
  });
  const [minutes, setMinutes] = useState(60);
  const [planId, setPlanId] = useState<string | undefined>();
  const [ids, setIds] = useState<string[]>([]);
  const exName = (id: string) => exercises.find((e) => e.id === id)?.name ?? '';
  const plan = plans.find((p) => p.id === planId);

  const toggle = (id: string) => setIds((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  const pickPlan = (id: string) => {
    if (planId === id) {
      setPlanId(undefined);
      return;
    }
    setPlanId(id);
    setIds(plans.find((p) => p.id === id)?.exerciseIds.filter((x) => exercises.some((e) => e.id === x)) ?? []);
  };

  const create = () => {
    const changed = plan && (plan.exerciseIds.length !== ids.length || plan.exerciseIds.some((x, i) => x !== ids[i]));
    const id = logPastWorkout({ planId, exerciseIds: ids, name: plan && !changed ? plan.name : plan ? `${plan.name} (angepasst)` : undefined, startedAt, minutes });
    router.replace(`/workout/${id}`);
  };

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <Card>
        <CardTitle icon="calendar" title="1. Wann?" color={C.accent2} />
        <WhenEditor
          startedAt={startedAt}
          minutes={minutes}
          onChange={(st, m) => {
            setStartedAt(st);
            setMinutes(m);
          }}
        />
      </Card>

      <Card>
        <CardTitle icon="barbell" title={`2. Welche Übungen?${ids.length ? ` (${ids.length})` : ''}`} color={C.blue} />
        {plans.length > 0 && (
          <>
            <Text style={s.label}>Schnellstart mit einem Plan (optional)</Text>
            <View style={s.chips}>
              {plans.map((p) => {
                const on = p.id === planId;
                return (
                  <Pressable key={p.id} onPress={() => pickPlan(p.id)} style={[s.chip, on && { backgroundColor: C.blue, borderColor: C.blue }]}>
                    <Text style={[s.chipText, on && { color: C.onAccent }]}>{p.name}</Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}
        {ids.length > 0 ? (
          <View style={{ gap: 2 }}>
            <Text style={s.label}>Ausgewählt</Text>
            {ids.map((id, i) => (
              <View key={id} style={[s.row, { paddingVertical: 4 }]}>
                <Text style={{ color: C.muted, width: 20, fontWeight: '700' }}>{i + 1}</Text>
                <Text style={[s.text, { flex: 1 }]}>{exName(id)}</Text>
                <IconButton icon="close" color={C.danger} onPress={() => toggle(id)} label="Entfernen" />
              </View>
            ))}
            <Button title={`Weiter: Sätze eintragen`} icon="arrow-forward" small onPress={create} />
          </View>
        ) : (
          <Muted style={{ fontSize: 13 }}>Tippe unten die Übungen an, die du gemacht hast. Du kannst sie später noch ändern.</Muted>
        )}
      </Card>

      <Card>
        <ExercisePicker selected={ids} onToggle={toggle} />
      </Card>

      <View style={{ gap: 6 }}>
        <Button title={ids.length ? `Weiter: Sätze für ${ids.length} Übung${ids.length === 1 ? '' : 'en'} eintragen` : 'Ohne Übungen weiter'} icon="arrow-forward" onPress={create} />
        <Muted style={{ fontSize: 12, textAlign: 'center' }}>
          Sätze sind mit dem damals passenden Vorschlag vorausgefüllt und abgehakt. Übungen ohne frühere Daten trägst du ein und hakst sie selbst ab.
        </Muted>
      </View>
    </ScrollView>
  );
}
