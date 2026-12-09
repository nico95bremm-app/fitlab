import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { BodyMap } from '../../components/BodyMap';
import { LineChart } from '../../components/LineChart';
import { Button, C, Card, CardTitle, Chips, Field, Muted, Stat, num, s } from '../../components/ui';
import { EQUIPMENT, GYM_LEVEL_LABEL, MUSCLES, activationOf, gymLevel, type Exercise, type GymLevel, type Muscle } from '../../data/exercises';
import { techniqueFor } from '../../data/technique';
import { showAlert } from '../../lib/alert';
import { estimated1RM, fmt, suggestNext, workingSets } from '../../lib/progression';
import { exerciseHistory, useStore } from '../../lib/store';

function newExercise(id: string): Exercise {
  return {
    id,
    name: '',
    muscle: 'Brust',
    primary: 'Brust',
    secondary: [],
    equipment: 'Maschine',
    gym: 'standard',
    type: 'compound',
    repMin: 6,
    repMax: 10,
    targetRir: 2,
    increment: 2.5,
    sets: 3,
    rest: 150,
    custom: true,
  };
}

export default function ExerciseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { exercises, workouts, upsertExercise, deleteExercise, exerciseNotes, setExerciseNote } = useStore();
  const [showTech, setShowTech] = useState(true);
  const existing = exercises.find((e) => e.id === id);
  const isNew = !existing;
  const [draft, setDraft] = useState<Exercise>(existing ?? newExercise(id.replace(/^new-/, 'c-')));
  const [saved, setSaved] = useState(false);
  const [metric, setMetric] = useState<'e1rm' | 'top' | 'volume'>('e1rm');

  const ex = existing ?? draft;
  const hist = exerciseHistory(workouts, ex.id);
  const sessions = hist
    .map((h) => {
      const done = workingSets(h.sets);
      return {
        date: h.workout.startedAt,
        sets: done,
        e1rm: Math.max(0, ...done.map((x) => estimated1RM(x.weight, x.reps, x.rir))),
        top: Math.max(0, ...done.map((x) => x.weight)),
        volume: done.reduce((a, x) => a + x.weight * x.reps, 0),
      };
    })
    .filter((x) => x.sets.length);
  const points = [...sessions].reverse().map((x) => ({ x: new Date(x.date).getTime(), y: x[metric] }));
  const best = Math.max(0, ...sessions.map((x) => x.e1rm));
  const maxWeight = Math.max(0, ...sessions.map((x) => x.top));
  const sug = suggestNext(
    hist.map((h) => h.sets),
    ex,
  );

  const patch = (p: Partial<Exercise>) => {
    setSaved(false);
    setDraft((d) => ({ ...d, ...p }));
  };

  const field = (k: 'repMin' | 'repMax' | 'targetRir' | 'increment' | 'sets' | 'rest', label: string, suffix?: string) => (
    <Field label={label} suffix={suffix} defaultValue={draft[k] != null ? fmt(draft[k] as number) : ''} keyboardType="decimal-pad" onChangeText={(t) => patch({ [k]: num(t) })} />
  );

  const save = () => {
    if (!draft.name.trim()) {
      showAlert('Name fehlt', 'Bitte gib der Übung einen Namen.');
      return;
    }
    if (draft.repMin < 1 || draft.repMax < draft.repMin) {
      showAlert('Wiederholungen prüfen', 'Das Maximum muss mindestens so groß sein wie das Minimum.');
      return;
    }
    upsertExercise({ ...draft, name: draft.name.trim(), muscle: draft.primary ?? draft.muscle });
    setSaved(true);
    if (isNew) router.back();
  };

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: isNew ? 'Neue Übung' : ex.name }} />

      {!isNew && (
        <Card>
          <View style={s.row}>
            <Stat label="Bestes e1RM" value={best ? fmt(Math.round(best)) : '–'} unit="kg" color={C.accent} />
            <Stat label="Max. Gewicht" value={maxWeight ? fmt(maxWeight) : '–'} unit="kg" />
            <Stat label="Nächstes Mal" value={sug ? `${fmt(sug.weight)}×${sug.targetReps}` : '–'} small />
          </View>
          {sug && <Muted style={{ fontSize: 13 }}>{sug.reason}</Muted>}
          <Chips
            options={[
              { value: 'e1rm' as const, label: 'e1RM' },
              { value: 'top' as const, label: 'Top-Gewicht' },
              { value: 'volume' as const, label: 'Volumen' },
            ]}
            value={metric}
            onChange={setMetric}
          />
          <LineChart points={points} unit="kg" />
          <Muted style={{ fontSize: 12 }}>e1RM = geschätztes Maximalgewicht für eine Wiederholung (Epley-Formel, Wiederholungen im Tank eingerechnet).</Muted>
        </Card>
      )}

      <Card>
        <CardTitle icon="body" title="Beanspruchte Muskeln" color={C.accent} />
        <BodyMap
          values={activationOf(draft)}
          full={1}
          legend={['etwas', 'Hauptmuskel']}
          describe={(m, v) => (
            <Text style={{ color: C.text, fontWeight: '700' }}>
              {m}: {Math.round(v * 100)} % beansprucht
            </Text>
          )}
        />
        <Muted style={{ fontSize: 12 }}>Geschätzte Beanspruchung, angelehnt an EMG- und Trainingsstudien. Für eigene Übungen über Haupt- und Nebenmuskeln festgelegt.</Muted>
      </Card>

      {!isNew && (() => {
        const { t, generic } = techniqueFor(ex);
        const list = (title: string, items: string[], color: string, icon: string) =>
          items.length ? (
            <View style={{ gap: 4 }}>
              <Text style={{ color, fontWeight: '800', fontSize: 12, letterSpacing: 0.5 }}>{title}</Text>
              {items.map((x, i) => (
                <View key={i} style={[s.row, { alignItems: 'flex-start', gap: 8 }]}>
                  <Text style={{ color, fontWeight: '800', width: 16 }}>{icon === 'num' ? `${i + 1}.` : icon}</Text>
                  <Text style={[s.text, { flex: 1, fontSize: 14 }]}>{x}</Text>
                </View>
              ))}
            </View>
          ) : null;
        return (
          <Card>
            <Pressable onPress={() => setShowTech(!showTech)}>
              <CardTitle icon="school" title="Technik" color={C.purple} action={<Text style={{ color: C.blue, fontWeight: '600' }}>{showTech ? 'Einklappen' : 'Anzeigen'}</Text>} />
            </Pressable>
            {showTech && (
              <>
                {list('AUSGANGSPOSITION', t.setup, C.blue, '•')}
                {list('AUSFÜHRUNG', t.steps, C.accent, 'num')}
                {list('TYPISCHE FEHLER', t.mistakes, C.warn, '✕')}
                {generic && <Muted style={{ fontSize: 12 }}>Allgemeine Hinweise für diese Art von Übung.</Muted>}
              </>
            )}
          </Card>
        );
      })()}

      {!isNew && (
        <Card>
          <CardTitle icon="create" title="Meine Notiz" color={C.accent2} />
          <TextInput
            defaultValue={exerciseNotes[ex.id] ?? ''}
            onChangeText={(v) => setExerciseNote(ex.id, v)}
            placeholder="z. B. Sitz Stufe 4, enger Griff, Polster auf Loch 3 …"
            placeholderTextColor={C.muted}
            multiline
            style={{ color: C.text, backgroundColor: C.cardAlt, borderRadius: 12, padding: 12, minHeight: 60, fontSize: 15, textAlignVertical: 'top' }}
          />
          <Muted style={{ fontSize: 12 }}>Wird auch im Training direkt bei der Übung angezeigt.</Muted>
        </Card>
      )}

      <Card>
        <CardTitle icon="settings" title={isNew ? 'Übung anlegen' : 'Einstellungen'} color={C.blue} />
        {(isNew || ex.custom) && <Field label="Name" value={draft.name} onChangeText={(t) => patch({ name: t })} placeholder="z. B. Hackenschmidt" />}
        <Text style={s.label}>Hauptmuskel</Text>
        <Chips options={MUSCLES.map((m) => ({ value: m, label: m }))} value={draft.primary ?? null} onChange={(m: Muscle) => patch({ primary: m, muscle: m, activation: undefined })} />
        <Text style={s.label}>Mittrainiert</Text>
        <View style={s.chips}>
          {MUSCLES.filter((m) => m !== draft.primary).map((m) => {
            const on = draft.secondary?.includes(m);
            return (
              <Pressable
                key={m}
                onPress={() => patch({ activation: undefined, secondary: on ? draft.secondary!.filter((x) => x !== m) : [...(draft.secondary ?? []), m] })}
                style={[s.chip, on && { backgroundColor: C.blue, borderColor: C.blue }]}
              >
                <Text style={[s.chipText, on && { color: C.onAccent }]}>{m}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={s.label}>Gerät</Text>
        <Chips options={EQUIPMENT.map((e) => ({ value: e, label: e }))} value={draft.equipment ?? null} onChange={(e) => patch({ equipment: e })} />
        <Text style={s.label}>Verfügbarkeit</Text>
        <Chips
          options={(['standard', 'spezial'] as GymLevel[]).map((g) => ({ value: g, label: GYM_LEVEL_LABEL[g] }))}
          value={gymLevel(draft)}
          onChange={(g) => patch({ gym: g })}
          color={C.purple}
        />
        <Text style={s.label}>Übungstyp</Text>
        <Chips
          options={[
            { value: 'compound', label: 'Grundübung' },
            { value: 'isolation', label: 'Isolation' },
          ]}
          value={draft.type}
          onChange={(v) => patch({ type: v })}
        />
      </Card>

      <Card>
        <CardTitle icon="trending-up" title="Progression" color={C.accent} />
        <Muted style={{ fontSize: 13 }}>
          Doppelprogression: Schaffst du in allen Sätzen das obere Ende des Bereichs, steigt das Gewicht um die Steigerung. Unter dem unteren
          Ende bleibt es, zweimal in Folge darunter gibt es ca. 10 % weniger.
        </Muted>
        <View style={s.row}>
          {field('repMin', 'Wdh. min')}
          {field('repMax', 'Wdh. max')}
          {field('targetRir', 'Ziel-RIR')}
        </View>
        <View style={s.row}>
          {field('increment', 'Steigerung', 'kg')}
          {field('sets', 'Sätze')}
          {field('rest', 'Pause', 's')}
        </View>
        <Button title={saved ? 'Gespeichert ✓' : isNew ? 'Übung anlegen' : 'Speichern'} icon="save-outline" onPress={save} />
        {!isNew && ex.custom && (
          <Button
            title="Übung löschen"
            variant="danger"
            small
            onPress={() =>
              showAlert('Übung löschen?', 'Sie wird auch aus allen Plänen entfernt. Vergangene Einheiten bleiben erhalten.', [
                { text: 'Abbrechen', style: 'cancel' },
                {
                  text: 'Löschen',
                  style: 'destructive',
                  onPress: () => {
                    deleteExercise(ex.id);
                    router.back();
                  },
                },
              ])
            }
          />
        )}
      </Card>

      {!isNew && (
        <Card>
          <CardTitle icon="time" title="Verlauf" color={C.accent2} />
          {sessions.length === 0 && <Muted>Noch keine Einheiten mit dieser Übung.</Muted>}
          {sessions.slice(0, 20).map((x) => (
            <View key={x.date} style={{ paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: C.border }}>
              <View style={[s.row, { justifyContent: 'space-between' }]}>
                <Text style={[s.text, { fontWeight: '600' }]}>{new Date(x.date).toLocaleDateString('de-DE')}</Text>
                <Muted>e1RM {fmt(Math.round(x.e1rm))} kg</Muted>
              </View>
              <Muted>{x.sets.map((st) => `${fmt(st.weight)}×${st.reps}${st.rir != null ? ` @${st.rir}` : ''}`).join('   ')}</Muted>
            </View>
          ))}
        </Card>
      )}
    </ScrollView>
  );
}
