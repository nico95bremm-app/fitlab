import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { ExercisePicker } from '../../components/ExercisePicker';
import { Button, C, Card, CardTitle, Field, IconButton, Muted, s } from '../../components/ui';
import { showAlert } from '../../lib/alert';
import { useStore } from '../../lib/store';

export default function PlanScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { plans, exercises, upsertPlan, deletePlan } = useStore();
  const existing = plans.find((p) => p.id === id);
  const [name, setName] = useState(existing?.name ?? '');
  const [ids, setIds] = useState<string[]>(existing?.exerciseIds ?? []);
  const [links, setLinks] = useState<number[]>(existing?.links ?? []);
  const toggleLink = (i: number) => setLinks(links.includes(i) ? links.filter((x) => x !== i) : [...links, i]);

  // Beim Entfernen/Verschieben werden Kopplungen zurückgesetzt, damit nichts Falsches gekoppelt bleibt
  const toggle = (eid: string) => {
    if (ids.includes(eid)) setLinks([]);
    setIds(ids.includes(eid) ? ids.filter((x) => x !== eid) : [...ids, eid]);
  };
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    const next = [...ids];
    [next[i], next[j]] = [next[j], next[i]];
    setIds(next);
    setLinks([]);
  };

  const save = () => {
    upsertPlan({ id: existing?.id ?? id, name: name.trim() || 'Neuer Plan', exerciseIds: ids, links: links.filter((i) => i < ids.length - 1) });
    router.back();
  };

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: existing ? 'Plan bearbeiten' : 'Neuer Plan' }} />
      <Card>
        <Field label="Name des Plans" value={name} onChangeText={setName} placeholder="z. B. Push, Ganzkörper A" />
      </Card>

      <Card>
        <CardTitle icon="reorder-four" title={`Reihenfolge (${ids.length})`} color={C.blue} />
        {ids.length === 0 && <Muted>Wähle unten Übungen aus.</Muted>}
        {ids.map((eid, i) => (
          <View key={eid}>
          <View style={[s.row, { paddingVertical: 4 }, links.includes(i) || links.includes(i - 1) ? { borderLeftWidth: 3, borderLeftColor: C.purple, paddingLeft: 6 } : {}]}>
            <Text style={{ color: C.muted, width: 20, fontWeight: '700' }}>{i + 1}</Text>
            <Text style={[s.text, { flex: 1 }]}>{exercises.find((e) => e.id === eid)?.name ?? 'Gelöschte Übung'}</Text>
            <IconButton icon="chevron-up" onPress={() => move(i, -1)} label="Nach oben" />
            <IconButton icon="chevron-down" onPress={() => move(i, 1)} label="Nach unten" />
            <IconButton icon="close" color={C.danger} onPress={() => toggle(eid)} label="Entfernen" />
          </View>
          {i < ids.length - 1 && (
            <Pressable onPress={() => toggleLink(i)} style={[s.row, { gap: 4, paddingLeft: 26, paddingVertical: 2 }]}>
              <Ionicons name={links.includes(i) ? 'link' : 'add'} size={13} color={links.includes(i) ? C.purple : C.muted} />
              <Text style={{ color: links.includes(i) ? C.purple : C.muted, fontSize: 12, fontWeight: '600' }}>
                {links.includes(i) ? 'Supersatz mit nächster Übung' : 'Mit nächster koppeln'}
              </Text>
            </Pressable>
          )}
          </View>
        ))}
      </Card>

      <Card>
        <CardTitle icon="add-circle" title="Übungen auswählen" color={C.accent} />
        <ExercisePicker selected={ids} onToggle={toggle} />
      </Card>

      <Button title="Plan speichern" icon="save-outline" onPress={save} />
      {existing && (
        <Button
          title="Plan löschen"
          variant="danger"
          onPress={() =>
            showAlert('Plan löschen?', existing.name, [
              { text: 'Abbrechen', style: 'cancel' },
              {
                text: 'Löschen',
                style: 'destructive',
                onPress: () => {
                  deletePlan(existing.id);
                  router.back();
                },
              },
            ])
          }
        />
      )}
    </ScrollView>
  );
}
