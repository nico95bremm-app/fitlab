import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { EQUIPMENT, MUSCLES, gymLevel, type Equipment, type Exercise, type GymLevel, type Muscle } from '../data/exercises';
import { uid, useStore } from '../lib/store';
import { C, s } from './ui';

/** Übungen, zuletzt benutzte zuerst. */
function useRecent() {
  const workouts = useStore((st) => st.workouts);
  return useMemo(() => {
    const out: string[] = [];
    for (const w of workouts) for (const e of w.entries) if (!out.includes(e.exerciseId)) out.push(e.exerciseId);
    return out;
  }, [workouts]);
}

export function FilterRow<T extends string>({ options, value, onChange, color }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; color: string }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingRight: 8 }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            style={[s.chip, { paddingVertical: 6 }, on && { backgroundColor: color, borderColor: color }]}
          >
            <Text style={[s.chipText, { fontSize: 13 }, on && { color: C.onAccent }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/**
 * Einheitliche Übungsauswahl: Suche, Muskel- und Gerätefilter, zuletzt genutzte Übungen oben,
 * Antippen wählt an/ab (Mehrfachauswahl).
 */
export function ExercisePicker({ selected, onToggle }: { selected: string[]; onToggle: (id: string) => void }) {
  const exercises = useStore((st) => st.exercises);
  const recent = useRecent();
  const [q, setQ] = useState('');
  const [muscle, setMuscle] = useState<Muscle | 'alle'>('alle');
  const [eq, setEq] = useState<Equipment | 'alle'>('alle');
  const [gym, setGym] = useState<GymLevel | 'alle'>('alle');

  const query = q.trim().toLowerCase();
  const list = exercises
    .filter((e) => muscle === 'alle' || e.primary === muscle || e.muscle === muscle)
    .filter((e) => eq === 'alle' || e.equipment === eq)
    .filter((e) => gym === 'alle' || gymLevel(e) === gym)
    .filter((e) => !query || e.name.toLowerCase().includes(query) || e.muscle.toLowerCase().includes(query) || (e.equipment ?? '').toLowerCase().includes(query))
    .sort((a, b) => a.name.localeCompare(b.name));

  const filtered = !!query || muscle !== 'alle' || eq !== 'alle' || gym !== 'alle';
  const recentList = filtered ? [] : recent.map((id) => exercises.find((e) => e.id === id)).filter((e): e is Exercise => !!e).slice(0, 6);
  const groups: { title: string; items: Exercise[] }[] = filtered
    ? [{ title: `${list.length} Treffer`, items: list }]
    : [
        ...(recentList.length ? [{ title: 'Zuletzt genutzt', items: recentList }] : []),
        ...MUSCLES.map((m) => ({ title: m, items: list.filter((e) => (e.primary ?? e.muscle) === m) })).filter((g) => g.items.length),
      ];

  return (
    <View style={{ gap: 8 }}>
      <View style={s.inputWrap}>
        <Ionicons name="search" size={16} color={C.muted} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Suchen: Name, Muskel oder Gerät"
          placeholderTextColor={C.muted}
          style={[s.input, { marginLeft: 8 }]}
        />
        {q ? (
          <Pressable onPress={() => setQ('')} hitSlop={8} accessibilityLabel="Suche leeren">
            <Ionicons name="close-circle" size={18} color={C.muted} />
          </Pressable>
        ) : null}
      </View>
      <FilterRow
        options={[{ value: 'alle' as const, label: 'Alle Muskeln' }, ...MUSCLES.map((m) => ({ value: m, label: m }))]}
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
      {groups.map((g) => (
        <View key={g.title} style={{ gap: 2 }}>
          <Text style={[s.label, { marginTop: 6 }]}>{g.title}</Text>
          {g.items.map((e) => {
            const on = selected.includes(e.id);
            return (
              <Pressable
                key={`${g.title}-${e.id}`}
                onPress={() => onToggle(e.id)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                style={({ pressed }) => [
                  s.row,
                  {
                    paddingVertical: 9,
                    paddingHorizontal: 10,
                    borderRadius: 12,
                    backgroundColor: on ? C.accentDim : pressed ? C.cardAlt : 'transparent',
                  },
                ]}
              >
                <View style={{ flex: 1, gap: 1 }}>
                  <Text style={[s.text, { fontWeight: '600', color: on ? C.accent : C.text }]}>
                    {e.name}
                    {gymLevel(e) === 'spezial' ? <Text style={{ color: C.purple }}> ★</Text> : null}
                  </Text>
                  <Text style={{ color: C.muted, fontSize: 12 }}>
                    {e.equipment ?? '–'} · {e.type === 'compound' ? 'Grundübung' : 'Isolation'}
                    {filtered || g.title === 'Zuletzt genutzt' ? ` · ${e.primary ?? e.muscle}` : ''}
                  </Text>
                </View>
                <Ionicons name={on ? 'checkmark-circle' : 'add-circle-outline'} size={26} color={on ? C.accent : C.muted} />
              </Pressable>
            );
          })}
        </View>
      ))}
      {list.length === 0 && (
        <Text style={{ color: C.muted }}>Keine passende Übung. Filter lockern oder eine eigene Übung anlegen.</Text>
      )}
      <Pressable onPress={() => router.push(`/exercise/new-${uid()}`)} style={[s.row, { paddingVertical: 6 }]}>
        <Ionicons name="create-outline" size={18} color={C.blue} />
        <Text style={{ color: C.blue, fontWeight: '600' }}>Eigene Übung anlegen</Text>
      </Pressable>
    </View>
  );
}
