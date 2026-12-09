import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, Vibration, View } from 'react-native';
import { Button, C, Card, CardTitle, IconButton, Muted, Rating, num, s } from '../../components/ui';
import { MUSCLES, activationOf, restSeconds, type Exercise } from '../../data/exercises';
import { ExercisePicker } from '../../components/ExercisePicker';
import { WhenEditor } from '../../components/WhenEditor';
import { showAlert } from '../../lib/alert';
import { clock, elapsed } from '../../lib/format';
import { estimated1RM, fmt, suggestNext } from '../../lib/progression';
import { platesPerSide } from '../../lib/stats';
import { exerciseHistory, useStore } from '../../lib/store';
import { useKeepScreenOn } from '../../lib/keepAwake';

const RIR_OPTIONS = [0, 1, 2, 3, 4];

const ACTION_STYLE = {
  increase: { color: C.accent, icon: 'trending-up' as const, label: 'Steigern' },
  'increase-big': { color: C.accent, icon: 'rocket' as const, label: 'Deutlich steigern' },
  hold: { color: C.blue, icon: 'pause' as const, label: 'Halten' },
  deload: { color: C.warn, icon: 'trending-down' as const, label: 'Entlasten' },
  start: { color: C.muted, icon: 'flag' as const, label: 'Start' },
};

const GROUP_COLORS = [C.purple, C.pink, C.accent2, C.warn];

/** Ersatzübungen: gleiche Muskeln, möglichst ähnliche Beanspruchung, anderes Gerät bevorzugt. */
function alternativesFor(ex: Exercise, all: Exercise[]) {
  const a = activationOf(ex);
  const keys = MUSCLES;
  return all
    .filter((o) => o.id !== ex.id && (o.primary ?? o.muscle) === (ex.primary ?? ex.muscle))
    .map((o) => {
      const b = activationOf(o);
      let dot = 0, na = 0, nb = 0;
      for (const m of keys) {
        dot += (a[m] ?? 0) * (b[m] ?? 0);
        na += (a[m] ?? 0) ** 2;
        nb += (b[m] ?? 0) ** 2;
      }
      const match = dot / Math.sqrt(na * nb || 1);
      // Gleicher Übungstyp und Geräte, die es in jedem Gym gibt, werden bevorzugt
      return { ...o, match: match * (o.type === ex.type ? 1 : 0.85) * (o.gym === 'spezial' ? 0.97 : 1) };
    })
    .sort((x, y) => y.match - x.match || Number(x.equipment === ex.equipment) - Number(y.equipment === ex.equipment))
    .slice(0, 6);
}

const PLATE_COLOR: Record<number, string> = { 25: '#E5484D', 20: '#3B82F6', 15: '#EAB308', 10: '#22C55E', 5: '#E5E7EB', 2.5: '#9CA3AF', 1.25: '#6B7280' };

export default function WorkoutScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    workouts,
    exercises,
    profile,
    updateSet,
    addSet,
    addWarmups,
    removeSet,
    removeEntry,
    moveEntry,
    updateWorkout,
    finishWorkout,
    discardWorkout,
    addExerciseToWorkout,
    setWorkoutTime,
    exerciseNotes,
    setExerciseNote,
    toggleGroupWithNext,
    replaceExercise,
  } = useStore();
  const workout = workouts.find((w) => w.id === id);
  const [picking, setPicking] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [platesFor, setPlatesFor] = useState<number | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const [swapFor, setSwapFor] = useState<number | null>(null); // Übung, deren Sätze gerade entfernt werden können
  const [now, setNow] = useState(Date.now());
  const [restEnd, setRestEnd] = useState<number | null>(null);
  const [restTotal, setRestTotal] = useState(0);
  const buzzed = useRef(false);

  const isActive = !!workout && !workout.finishedAt;
  const big = isActive && profile.bigButtons;
  useKeepScreenOn(isActive && profile.keepAwake);

  useEffect(() => {
    if (!isActive) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [isActive]);

  const restLeft = restEnd ? Math.ceil((restEnd - now) / 1000) : null;
  useEffect(() => {
    if (restLeft != null && restLeft <= 0 && !buzzed.current) {
      buzzed.current = true;
      Vibration.vibrate(Platform.OS === 'web' ? 400 : [0, 300, 150, 300]);
    }
  }, [restLeft]);

  const histories = useMemo(() => {
    const map: Record<string, ReturnType<typeof exerciseHistory>> = {};
    workout?.entries.forEach((e) => (map[e.exerciseId] = exerciseHistory(workouts, e.exerciseId, workout.id)));
    return map;
  }, [workouts, workout]);

  if (!workout) {
    return (
      <View style={[s.screen, s.content]}>
        <Muted>Diese Einheit gibt es nicht mehr.</Muted>
      </View>
    );
  }

  const doneSets = workout.entries.reduce((a, e) => a + e.sets.filter((x) => x.done && !x.warmup).length, 0);
  const totalSets = workout.entries.reduce((a, e) => a + e.sets.filter((x) => !x.warmup).length, 0);

  const startRest = (sec: number) => {
    if (!profile.restTimer) return;
    buzzed.current = false;
    setRestTotal(sec);
    setRestEnd(Date.now() + sec * 1000);
  };

  const finish = () => {
    if (doneSets === 0) {
      showAlert('Keine Sätze abgehakt', 'Training ohne erledigte Sätze verwerfen?', [
        { text: 'Abbrechen', style: 'cancel' },
        {
          text: 'Verwerfen',
          style: 'destructive',
          onPress: () => {
            discardWorkout(workout.id);
            router.back();
          },
        },
      ]);
      return;
    }
    finishWorkout(workout.id);
    router.replace(`/summary/${workout.id}`);
  };

  const minutes = workout.finishedAt ? Math.max(1, Math.round((+new Date(workout.finishedAt) - +new Date(workout.startedAt)) / 60000)) : 60;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen
        options={{
          title: workout.name,
          headerRight: () =>
            isActive ? (
              <Text style={{ color: C.accent, fontWeight: '800', fontSize: 16, fontVariant: ['tabular-nums'], marginRight: 8 }}>
                {elapsed(workout.startedAt, now)}
              </Text>
            ) : null,
        }}
      />
      <ScrollView style={s.screen} contentContainerStyle={[s.content, { paddingBottom: restEnd ? 140 : 48 }]} keyboardShouldPersistTaps="handled">
        {isActive ? (
          <View style={{ gap: 6 }}>
            <View style={[s.row, { justifyContent: 'space-between' }]}>
              <View style={[s.row, { gap: 6 }]}>
                <Muted style={{ fontSize: 13 }}>Fortschritt</Muted>
                {profile.keepAwake && (
                  <View style={[s.row, { gap: 3 }]}>
                    <Ionicons name="sunny-outline" size={12} color={C.muted} />
                    <Text style={{ color: C.muted, fontSize: 11 }}>Bildschirm bleibt an</Text>
                  </View>
                )}
              </View>
              <Muted style={{ fontSize: 13 }}>
                {doneSets} / {totalSets} Sätze
              </Muted>
            </View>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: C.cardAlt, overflow: 'hidden' }}>
              <View style={{ width: `${totalSets ? (doneSets / totalSets) * 100 : 0}%`, height: '100%', backgroundColor: C.accent }} />
            </View>
          </View>
        ) : (
          <Card>
            <CardTitle icon="calendar" title="Datum & Dauer" color={C.accent2} />
            <WhenEditor startedAt={workout.startedAt} minutes={minutes} onChange={(st, m) => setWorkoutTime(workout.id, st, m)} />
            <Muted style={{ fontSize: 12 }}>Änderungen werden direkt gespeichert. Sätze ohne Haken zählen nicht.</Muted>
          </Card>
        )}

        {workout.entries.map((entry, ei) => {
          const ex = exercises.find((e) => e.id === entry.exerciseId);
          if (!ex) return null;
          const hist = histories[ex.id] ?? [];
          const sug = suggestNext(
            hist.map((h) => h.sets),
            ex,
          );
          const last = hist[0];
          const st = ACTION_STYLE[sug?.action ?? 'start'];
          const workWeight = Math.max(0, ...entry.sets.filter((x) => !x.warmup).map((x) => x.weight));
          const isBarbell = ex.equipment === 'Langhantel';
          const hasWarmups = entry.sets.some((x) => x.warmup);
          const allDone = entry.sets.length > 0 && entry.sets.every((x) => x.done);
          const e1 = Math.max(0, ...entry.sets.filter((x) => x.done && !x.warmup).map((x) => estimated1RM(x.weight, x.reps, x.rir)));
          let workIdx = 0;
          const groupKeys = [...new Set(workout.entries.map((e) => e.group).filter(Boolean))] as string[];
          const gi = entry.group ? groupKeys.indexOf(entry.group) : -1;
          const gColor = gi >= 0 ? GROUP_COLORS[gi % GROUP_COLORS.length] : undefined;
          const groupSize = entry.group ? workout.entries.filter((e) => e.group === entry.group).length : 0;
          const next = workout.entries[ei + 1];
          const lastInGroup = !entry.group || next?.group !== entry.group;
          const linked = !!entry.group && next?.group === entry.group;
          const alternatives = swapFor === ei ? alternativesFor(ex, exercises) : [];
          return (
            <View key={`${ex.id}-${ei}`} style={{ gap: 8 }}>
            <Card style={{ ...(allDone ? { borderColor: C.accentDim } : {}), ...(gColor ? { borderLeftWidth: 4, borderLeftColor: gColor } : {}) }}>
              {gColor && (
                <Text style={{ color: gColor, fontSize: 11, fontWeight: '800', letterSpacing: 0.5, marginBottom: -6 }}>
                  {groupSize > 2 ? 'ZIRKEL' : 'SUPERSATZ'} {String.fromCharCode(65 + gi)} · ÜBUNG {workout.entries.filter((e, k) => k <= ei && e.group === entry.group).length} VON {groupSize}
                </Text>
              )}
              <View style={[s.row, { justifyContent: 'space-between', alignItems: 'flex-start' }]}>
                <Pressable onPress={() => router.push(`/exercise/${ex.id}`)} style={{ flex: 1, gap: 2 }}>
                  <View style={s.row}>
                    {allDone && <Ionicons name="checkmark-circle" size={18} color={C.accent} />}
                    <Text style={s.h}>{ex.name}</Text>
                  </View>
                  <Muted style={{ fontSize: 13 }}>
                    {ex.muscle} · {ex.repMin}–{ex.repMax} Wdh. · {ex.targetRir} RIR · Pause {clock(restSeconds(ex))}
                  </Muted>
                </Pressable>
                  <View style={[s.row, { gap: 6 }]}>
                    <IconButton icon="swap-horizontal" label="Ersatzübung" color={swapFor === ei ? C.blue : C.muted} onPress={() => setSwapFor(swapFor === ei ? null : ei)} />
                    <IconButton icon="chevron-up" label="Nach oben" onPress={() => moveEntry(workout.id, ei, -1)} />
                    <IconButton icon="chevron-down" label="Nach unten" onPress={() => moveEntry(workout.id, ei, 1)} />
                    <IconButton
                      icon="trash-outline"
                      label="Übung entfernen"
                      onPress={() =>
                        showAlert('Übung entfernen?', ex.name, [
                          { text: 'Abbrechen', style: 'cancel' },
                          { text: 'Entfernen', style: 'destructive', onPress: () => removeEntry(workout.id, ei) },
                        ])
                      }
                    />
                  </View>
              </View>

              {swapFor === ei && (
                <View style={{ backgroundColor: C.cardAlt, borderRadius: 12, padding: 10, gap: 6 }}>
                  <Text style={{ color: C.blue, fontWeight: '700' }}>Gerät besetzt? Gleichwertige Alternativen:</Text>
                  {alternatives.map((a) => {
                    const aSug = suggestNext(
                      exerciseHistory(workouts, a.id, workout.id).map((h) => h.sets),
                      a,
                    );
                    return (
                    <Pressable
                      key={a.id}
                      onPress={() => {
                        replaceExercise(workout.id, ei, a.id);
                        setSwapFor(null);
                      }}
                      style={({ pressed }) => [s.row, { paddingVertical: 6, opacity: pressed ? 0.6 : 1 }]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[s.text, { fontWeight: '600' }]}>{a.name}</Text>
                        <Text style={{ color: C.muted, fontSize: 12 }}>
                          {a.equipment} · {a.gym === 'spezial' ? 'Spezialgerät' : 'in jedem Gym'} · {Math.round(a.match * 100)} % ähnlich
                          {aSug ? ` · zuletzt → ${fmt(aSug.weight)} kg` : ''}
                        </Text>
                      </View>
                      <Ionicons name="swap-horizontal" size={18} color={C.blue} />
                    </Pressable>
                    );
                  })}
                  <Muted style={{ fontSize: 12 }}>
                    {entry.sets.some((x) => x.done) ? 'Bereits abgehakte Sätze bleiben erhalten.' : 'Die Sätze werden passend zur neuen Übung vorausgefüllt.'}
                  </Muted>
                </View>
              )}

              <View style={[s.row, { backgroundColor: C.cardAlt, borderRadius: 10, paddingHorizontal: 10 }]}>
                <Ionicons name="create-outline" size={15} color={exerciseNotes[ex.id] ? C.warn : C.muted} />
                <TextInput
                  defaultValue={exerciseNotes[ex.id] ?? ''}
                  onChangeText={(t) => setExerciseNote(ex.id, t)}
                  placeholder="Notiz zur Übung: Sitzhöhe, Griff, Gerät …"
                  placeholderTextColor={C.muted}
                  style={{ flex: 1, color: exerciseNotes[ex.id] ? C.warn : C.text, fontSize: 14, paddingVertical: 8, minWidth: 0 }}
                />
              </View>

              {isActive && (
                <View style={{ backgroundColor: C.cardAlt, borderRadius: 12, padding: 10, gap: 4, borderLeftWidth: 3, borderLeftColor: st.color }}>
                  <View style={s.row}>
                    <Ionicons name={st.icon} size={16} color={st.color} />
                    <Text style={{ color: st.color, fontWeight: '700' }}>
                      {sug ? `${st.label}: ${fmt(sug.weight)} kg × ${sug.targetReps}` : 'Erste Einheit'}
                    </Text>
                  </View>
                  <Muted style={{ fontSize: 13 }}>
                    {sug ? sug.reason : `Wähle ein Gewicht, mit dem du den Zielbereich bei etwa ${ex.targetRir} Wdh. im Tank schaffst.`}
                  </Muted>
                  {last && (
                    <Muted style={{ fontSize: 13 }}>
                      Letztes Mal:{' '}
                      {last.sets
                        .filter((x) => x.done && !x.warmup)
                        .map((x) => `${fmt(x.weight)}×${x.reps}`)
                        .join(', ')}
                    </Muted>
                  )}
                </View>
              )}

              {isActive && (
                <View style={[s.row, { gap: 8, flexWrap: 'wrap' }]}>
                  {!entry.sets.some((x) => x.done) && (
                    <Pressable style={[styles.pill, swapFor === ei && { borderColor: C.blue }]} onPress={() => setSwapFor(swapFor === ei ? null : ei)}>
                      <Ionicons name="swap-horizontal" size={14} color={C.blue} />
                      <Text style={styles.pillText}>Gerät besetzt?</Text>
                    </Pressable>
                  )}
                  {ex.type === 'compound' && workWeight > 0 && !hasWarmups && (
                    <Pressable style={styles.pill} onPress={() => addWarmups(workout.id, ei)}>
                      <Ionicons name="thermometer-outline" size={14} color={C.warn} />
                      <Text style={styles.pillText}>Aufwärmsätze</Text>
                    </Pressable>
                  )}
                  {isBarbell && workWeight > 0 && (
                    <Pressable style={styles.pill} onPress={() => setPlatesFor(platesFor === ei ? null : ei)}>
                      <Ionicons name="disc-outline" size={14} color={C.blue} />
                      <Text style={styles.pillText}>Scheiben</Text>
                    </Pressable>
                  )}
                </View>
              )}

              {platesFor === ei && isBarbell && (
                <PlateView total={workWeight} bar={profile.barWeight} />
              )}

              <View style={[s.row, { paddingHorizontal: 2, gap: 6 }]}>
                <Text style={[s.label, { width: 24 }]}>#</Text>
                <Text style={[s.label, { flex: 1.5, textAlign: 'center' }]}>kg</Text>
                <Text style={[s.label, { flex: 1, textAlign: 'center' }]}>Wdh.</Text>
                <Text style={[s.label, { width: 116 }]}>{editing === ei ? '' : 'RIR'}</Text>
                <View style={{ width: big ? 50 : 38 }} />
              </View>
              {entry.sets.map((set, si) => {
                const label = set.warmup ? 'W' : String(++workIdx);
                return (
                  <View key={si} style={[s.row, { gap: 6, opacity: set.done ? 0.6 : 1 }]}>
                    <Pressable
                      style={{ width: 24, height: big ? 48 : 36, justifyContent: 'center' }}
                      accessibilityLabel={`Satz ${si + 1} Aufwärmsatz umschalten`}
                      onPress={() => updateSet(workout.id, ei, si, { warmup: !set.warmup })}
                      onLongPress={() => removeSet(workout.id, ei, si)}
                    >
                      <Text style={{ color: set.warmup ? C.warn : C.muted, fontWeight: '800', fontSize: 16 }}>{label}</Text>
                    </Pressable>
                    <NumInput value={set.weight} onChange={(v) => updateSet(workout.id, ei, si, { weight: v })} decimal big={big} />
                    <NumInput value={set.reps} onChange={(v) => updateSet(workout.id, ei, si, { reps: Math.round(v) })} big={big} />
                    {editing === ei ? (
                      <Pressable
                        accessibilityLabel={`Satz ${si + 1} entfernen`}
                        onPress={() => removeSet(workout.id, ei, si)}
                        style={{
                          width: 116,
                          height: big ? 46 : 34,
                          borderRadius: 9,
                          flexDirection: 'row',
                          gap: 4,
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: C.dangerDim,
                          borderWidth: 1,
                          borderColor: C.danger,
                        }}
                      >
                        <Ionicons name="trash-outline" size={15} color={C.danger} />
                        <Text style={{ color: C.danger, fontWeight: '700', fontSize: 13 }}>Entfernen</Text>
                      </Pressable>
                    ) : (
                    <View style={{ width: 116, flexDirection: 'row', gap: 2 }}>
                      {RIR_OPTIONS.map((r) => (
                        <Pressable
                          key={r}
                          accessibilityLabel={`RIR ${r} Satz ${si + 1}`}
                          onPress={() => updateSet(workout.id, ei, si, { rir: set.rir === r ? null : r })}
                          style={{
                            width: 22,
                            height: big ? 46 : 32,
                            borderRadius: 7,
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: set.rir === r ? C.blue : C.cardAlt,
                          }}
                        >
                          <Text style={{ color: set.rir === r ? C.onAccent : C.muted, fontWeight: '700', fontSize: big ? 14 : 12 }}>{r === 4 ? '4+' : r}</Text>
                        </Pressable>
                      ))}
                    </View>
                    )}
                    <Pressable
                      accessibilityRole="checkbox"
                      accessibilityLabel={`Satz ${si + 1} abhaken`}
                      accessibilityState={{ checked: set.done }}
                      onPress={() => {
                        const nowDone = !set.done;
                        updateSet(workout.id, ei, si, { done: nowDone });
                        // Im Supersatz erst nach der letzten Übung der Runde pausieren
                        if (nowDone && isActive && lastInGroup) startRest(set.warmup ? 60 : restSeconds(ex));
                      }}
                      style={{
                        width: big ? 50 : 38,
                        height: big ? 50 : 38,
                        borderRadius: big ? 14 : 11,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: set.done ? C.accent : C.cardAlt,
                        borderWidth: 1,
                        borderColor: set.done ? C.accent : C.border,
                      }}
                    >
                      <Ionicons name="checkmark" size={big ? 28 : 20} color={set.done ? C.onAccent : C.muted} />
                    </Pressable>
                  </View>
                );
              })}
              <View style={[s.row, { justifyContent: 'space-between' }]}>
                <View style={[s.row, { gap: 16 }]}>
                  <Pressable onPress={() => addSet(workout.id, ei)} hitSlop={8} style={[s.row, big && styles.bigLink]}>
                    <Ionicons name="add-circle-outline" size={big ? 22 : 18} color={C.blue} />
                    <Text style={{ color: C.blue, fontWeight: '700', fontSize: big ? 16 : 14 }}>Satz</Text>
                  </Pressable>
                  {entry.sets.length > 0 && (
                    <Pressable onPress={() => setEditing(editing === ei ? null : ei)} hitSlop={8} style={s.row}>
                      <Ionicons name={editing === ei ? 'checkmark-circle-outline' : 'remove-circle-outline'} size={18} color={editing === ei ? C.accent : C.danger} />
                      <Text style={{ color: editing === ei ? C.accent : C.danger, fontWeight: '600' }}>{editing === ei ? 'Fertig' : 'Sätze entfernen'}</Text>
                    </Pressable>
                  )}
                </View>
                <Muted style={{ fontSize: 12 }}>{e1 ? `e1RM: ${fmt(Math.round(e1))} kg` : 'Tippe # für Aufwärmsatz'}</Muted>
              </View>
            </Card>
            {next && (
              <Pressable
                onPress={() => toggleGroupWithNext(workout.id, ei)}
                style={{ alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999, borderWidth: 1, borderColor: linked ? gColor : C.border, backgroundColor: linked ? `${gColor}22` : 'transparent' }}
              >
                <Ionicons name={linked ? 'link' : 'add'} size={14} color={linked ? gColor : C.muted} />
                <Text style={{ color: linked ? gColor : C.muted, fontSize: 12, fontWeight: '700' }}>{linked ? 'Supersatz – tippen zum Lösen' : 'Als Supersatz koppeln'}</Text>
              </Pressable>
            )}
            </View>
          );
        })}

        {picking ? (
          <Card>
            <View style={[s.row, { justifyContent: 'space-between' }]}>
              <Text style={s.h}>Übungen hinzufügen</Text>
              <IconButton icon="close" onPress={() => { setPicking(false); setPicked([]); }} label="Schließen" />
            </View>
            {picked.length > 0 && (
              <Button
                title={`${picked.length} Übung${picked.length === 1 ? '' : 'en'} hinzufügen`}
                icon="add"
                onPress={() => {
                  picked.forEach((eid) => addExerciseToWorkout(workout.id, eid));
                  setPicked([]);
                  setPicking(false);
                }}
              />
            )}
            <ExercisePicker selected={picked} onToggle={(id) => setPicked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]))} />
            <Button
              title={picked.length ? `${picked.length} Übung${picked.length === 1 ? '' : 'en'} hinzufügen` : 'Übungen antippen'}
              icon="add"
              onPress={() => {
                picked.forEach((eid) => addExerciseToWorkout(workout.id, eid));
                setPicked([]);
                setPicking(false);
              }}
            />
          </Card>
        ) : (
          <Button title="Übungen hinzufügen" icon="add" variant="secondary" onPress={() => setPicking(true)} />
        )}

        <Card>
          <Text style={s.h}>Notizen & Gefühl</Text>
          <TextInput
            value={workout.note ?? ''}
            onChangeText={(t) => updateWorkout(workout.id, { note: t })}
            placeholder="z. B. Schulter zwickt, gut geschlafen, neues Studio …"
            placeholderTextColor={C.muted}
            multiline
            style={[s.inputWrap, s.input, { minHeight: 70, paddingHorizontal: 12, textAlignVertical: 'top' }]}
          />
          <Text style={s.label}>Wie hart war die Einheit insgesamt?</Text>
          <Rating
            value={workout.rating}
            onChange={(v) => updateWorkout(workout.id, { rating: v })}
            color={C.purple}
            labels={['locker', 'am Limit']}
          />
        </Card>

        {isActive && (
          <>
            <Muted style={{ fontSize: 13 }}>
              Tipp: Hake jeden Satz ab und trag die Wiederholungen im Tank (RIR) ein. Nur abgehakte Arbeitssätze zählen für die nächste
              Gewichtsempfehlung. Tippe auf die Satznummer, um einen Aufwärmsatz (W) daraus zu machen. Über „Sätze entfernen“ löschst du einzelne Sätze.
            </Muted>
            <Button title="Training beenden" icon="flag" onPress={finish} />
          </>
        )}
        {!isActive && <Button title="Fertig" icon="checkmark" onPress={() => router.replace(`/summary/${workout.id}`)} />}
      </ScrollView>

      {isActive && restEnd != null && restLeft != null && (
        <View style={styles.restBar}>
          <View style={{ flex: 1, gap: 6 }}>
            <View style={[s.row, { justifyContent: 'space-between' }]}>
              <Text style={{ color: C.muted, fontWeight: '700', fontSize: 12 }}>{restLeft > 0 ? 'SATZPAUSE' : 'WEITER GEHT’S!'}</Text>
              <Text style={{ color: restLeft > 0 ? C.text : C.accent, fontWeight: '800', fontSize: 22, fontVariant: ['tabular-nums'] }}>
                {clock(Math.max(0, restLeft))}
              </Text>
            </View>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: C.cardAlt, overflow: 'hidden' }}>
              <View
                style={{
                  width: `${Math.max(0, Math.min(100, (restLeft / Math.max(1, restTotal)) * 100))}%`,
                  height: '100%',
                  backgroundColor: restLeft > 0 ? C.accent2 : C.accent,
                }}
              />
            </View>
          </View>
          <Pressable style={[styles.restBtn, big && styles.restBtnBig]} onPress={() => setRestEnd((r) => (r ? r - 15000 : r))}>
            <Text style={styles.restBtnText}>−15</Text>
          </Pressable>
          <Pressable style={[styles.restBtn, big && styles.restBtnBig]} onPress={() => setRestEnd((r) => (r ? r + 15000 : r))}>
            <Text style={styles.restBtnText}>+15</Text>
          </Pressable>
          <Pressable style={[styles.restBtn, big && styles.restBtnBig]} onPress={() => setRestEnd(null)} accessibilityLabel="Pause beenden">
            <Ionicons name="close" size={18} color={C.text} />
          </Pressable>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

function PlateView({ total, bar }: { total: number; bar: number }) {
  const { plates, rest } = platesPerSide(total, bar);
  return (
    <View style={{ backgroundColor: C.cardAlt, borderRadius: 12, padding: 12, gap: 8 }}>
      <Muted style={{ fontSize: 13 }}>
        {fmt(total)} kg mit {fmt(bar)}-kg-Stange · pro Seite:
      </Muted>
      <View style={[s.row, { gap: 3, height: 64 }]}>
        <View style={{ width: 40, height: 8, backgroundColor: '#9CA3AF', borderRadius: 2 }} />
        <View style={{ width: 8, height: 26, backgroundColor: '#9CA3AF', borderRadius: 2 }} />
        {plates.map((p, k) => (
          <View
            key={k}
            style={{
              width: p >= 10 ? 14 : 10,
              height: 22 + Math.min(p, 25) * 1.6,
              backgroundColor: PLATE_COLOR[p] ?? C.muted,
              borderRadius: 3,
            }}
          />
        ))}
      </View>
      <Text style={s.text}>
        {plates.length ? plates.map((p) => fmt(p)).join(' + ') + ' kg' : 'Nur die Stange'}
        {rest > 0 ? `  (Rest ${fmt(rest)} kg nicht legbar)` : ''}
      </Text>
    </View>
  );
}

function NumInput({ value, onChange, decimal, big }: { value: number; onChange: (v: number) => void; decimal?: boolean; big?: boolean }) {
  const [text, setText] = useState(value ? fmt(value) : '');
  const [focused, setFocused] = useState(false);
  const shown = focused ? text : value ? fmt(value) : '';
  return (
    <TextInput
      value={shown}
      onFocus={() => {
        setText(value ? fmt(value) : '');
        setFocused(true);
      }}
      onBlur={() => setFocused(false)}
      onChangeText={(t) => {
        setText(t);
        onChange(num(t));
      }}
      keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
      selectTextOnFocus
      placeholder="–"
      placeholderTextColor={C.muted}
      style={{
        flex: decimal ? 1.5 : 1,
        minWidth: 0,
        backgroundColor: C.cardAlt,
        color: C.text,
        borderRadius: 10,
        paddingVertical: big ? 12 : 9,
        paddingHorizontal: 2,
        fontSize: big ? 20 : 16,
        fontWeight: '700',
        textAlign: 'center',
      }}
    />
  );
}

const styles = {
  pill: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: C.cardAlt,
    borderWidth: 1,
    borderColor: C.border,
  },
  pillText: { color: C.text, fontSize: 13, fontWeight: '600' as const },
  restBar: {
    position: 'absolute' as const,
    left: 12,
    right: 12,
    bottom: 20,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    backgroundColor: C.cardHi,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: C.border,
    shadowColor: C.shadow,
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
    maxWidth: 736,
    alignSelf: 'center' as const,
  },
  restBtn: {
    width: 44,
    height: 40,
    borderRadius: 12,
    backgroundColor: C.cardAlt,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  restBtnText: { color: C.text, fontWeight: '700' as const, fontSize: 13 },
  restBtnBig: { width: 54, height: 50, borderRadius: 14 },
  bigLink: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 12, backgroundColor: C.cardAlt },
};
