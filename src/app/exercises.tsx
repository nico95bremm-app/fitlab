import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Button, C, Card, Muted, s } from '../components/ui';
import { EQUIPMENT, GYM_LEVEL_LABEL, MUSCLES, gymLevel, type Equipment, type GymLevel, type Muscle } from '../data/exercises';
import { FilterRow } from '../components/ExercisePicker';
import { estimated1RM, fmt, workingSets } from '../lib/progression';
import { uid, useStore } from '../lib/store';

export default function ExercisesScreen() {
  const { exercises, workouts } = useStore();
  const [q, setQ] = useState('');
  const [muscle, setMuscle] = useState<Muscle | 'Alle'>('Alle');
  const [gym, setGym] = useState<GymLevel | 'alle'>('alle');
  const [eq, setEq] = useState<Equipment | 'alle'>('alle');

  const best = useMemo(() => {
    const m: Record<string, number> = {};
    for (const w of workouts) {
      if (!w.finishedAt) continue;
      for (const e of w.entries)
        for (const st of workingSets(e.sets)) m[e.exerciseId] = Math.max(m[e.exerciseId] ?? 0, estimated1RM(st.weight, st.reps, st.rir));
    }
    return m;
  }, [workouts]);

  const list = exercises
    .filter((e) => muscle === 'Alle' || e.primary === muscle || e.muscle === muscle)
    .filter((e) => gym === 'alle' || gymLevel(e) === gym)
    .filter((e) => eq === 'alle' || e.equipment === eq)
    .filter((e) => !q.trim() || e.name.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => (best[b.id] ? 1 : 0) - (best[a.id] ? 1 : 0) || a.name.localeCompare(b.name));

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <View style={[s.inputWrap]}>
        <Ionicons name="search" size={16} color={C.muted} />
        <TextInput value={q} onChangeText={setQ} placeholder="Übung suchen" placeholderTextColor={C.muted} style={[s.input, { marginLeft: 8 }]} />
      </View>
      <FilterRow
        options={[{ value: 'Alle' as const, label: 'Alle Muskeln' }, ...MUSCLES.map((m) => ({ value: m, label: m }))]}
        value={muscle}
        onChange={setMuscle}
        color={C.accent}
      />
      <FilterRow
        options={[{ value: 'alle' as const, label: 'Alle Geräte' }, ...EQUIPMENT.map((e) => ({ value: e, label: e }))]}
        value={eq}
        onChange={setEq}
        color={C.blue}
      />
      <FilterRow
        options={[
          { value: 'alle' as const, label: 'Jedes Studio + Spezial' },
          { value: 'standard' as const, label: 'Nur „In jedem Gym“' },
          { value: 'spezial' as const, label: '★ Nur Spezialgeräte' },
        ]}
        value={gym}
        onChange={setGym}
        color={C.purple}
      />
      <Muted style={{ fontSize: 12 }}>
        {gym === 'spezial'
          ? 'Spezialgeräte gibt es nur in gut ausgestatteten Studios, z. B. Pendulum Squat, Belt Squat, Safety Bar oder Geräte mit Scheiben-Beladung.'
          : gym === 'standard'
            ? 'Diese Übungen klappen in praktisch jedem Studio: Lang- und Kurzhanteln, Kabelzug, Multipresse und die üblichen Maschinen.'
            : `${list.length} Übungen · ★ = Spezialgerät`}
      </Muted>
      <Card>
        {list.map((e) => (
          <Pressable key={e.id} onPress={() => router.push(`/exercise/${e.id}`)} style={[s.row, { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.border }]}>
            <View style={{ flex: 1 }}>
              <View style={s.row}>
                <Text style={[s.text, { fontWeight: '600', flexShrink: 1 }]}>{e.name}</Text>
                {gymLevel(e) === 'spezial' && (
                  <View style={{ backgroundColor: C.purple + '26', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1 }}>
                    <Text style={{ color: C.purple, fontSize: 11, fontWeight: '700' }}>★ {GYM_LEVEL_LABEL.spezial}</Text>
                  </View>
                )}
              </View>
              <Muted style={{ fontSize: 12 }}>
                {e.muscle}
                {e.equipment ? ` · ${e.equipment}` : ''} · {e.type === 'compound' ? 'Grundübung' : 'Isolation'}
                {e.custom ? ' · eigene' : ''}
              </Muted>
            </View>
            {best[e.id] ? <Text style={{ color: C.accent, fontWeight: '700' }}>{fmt(Math.round(best[e.id]))} kg</Text> : null}
            <Ionicons name="chevron-forward" size={16} color={C.muted} />
          </Pressable>
        ))}
        {list.length === 0 && <Muted>Keine Übung gefunden.</Muted>}
      </Card>
      <Button title="Eigene Übung anlegen" icon="add" variant="secondary" onPress={() => router.push(`/exercise/new-${uid()}`)} />
    </ScrollView>
  );
}
