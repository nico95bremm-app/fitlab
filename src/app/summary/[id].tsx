import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { Button, C, Card, CardTitle, GRADIENT_WARM, Hero, Muted, Tile, s } from '../../components/ui';
import { showAlert } from '../../lib/alert';
import { fmt, workingSets } from '../../lib/progression';
import { muscleLoad, personalRecords, workoutTotals } from '../../lib/stats';
import { BodyMap } from '../../components/BodyMap';
import { useStore } from '../../lib/store';

export default function SummaryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { workouts, exercises, deleteWorkout } = useStore();
  const w = workouts.find((x) => x.id === id);
  if (!w) return <Muted>Einheit nicht gefunden.</Muted>;

  const t = workoutTotals(w);
  const prs = personalRecords(workouts, w.id);
  const load = muscleLoad(workouts, exercises, undefined, w.id);
  const exName = (eid: string) => exercises.find((e) => e.id === eid)?.name ?? eid;
  const date = new Date(w.startedAt).toLocaleDateString('de-DE', { weekday: 'long', day: '2-digit', month: 'long' });

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content}>
      <Stack.Screen options={{ title: 'Zusammenfassung' }} />
      <Hero colors={prs.length ? GRADIENT_WARM : undefined}>
        <Text style={s.heroText}>{date.toUpperCase()}</Text>
        <Text style={s.heroTitle}>{prs.length ? `${prs.length} neue${prs.length === 1 ? 'r' : ''} Rekord${prs.length === 1 ? '' : 'e'}! 🏆` : `${w.name} geschafft 💪`}</Text>
        <Text style={s.heroText}>
          {prs.length ? `${w.name} · ` : ''}
          {w.entries.filter((e) => workingSets(e.sets).length).length} Übungen{t.minutes ? ` in ${t.minutes} Minuten` : ''}
        </Text>
      </Hero>

      <View style={[s.row, { alignItems: 'stretch' }]}>
        <Tile icon="time" value={t.minutes != null ? `${t.minutes}` : '–'} label="Minuten" color={C.accent2} />
        <Tile icon="layers" value={`${t.sets}`} label="Sätze" color={C.blue} />
        <Tile icon="repeat" value={`${t.reps}`} label="Wdh." color={C.purple} />
        <Tile icon="barbell" value={t.volume >= 1000 ? `${(t.volume / 1000).toFixed(1).replace('.', ',')} t` : `${Math.round(t.volume)} kg`} label="Volumen" />
      </View>

      <Card>
        <CardTitle icon="body" title="Belastete Muskeln" color={C.accent} />
        <BodyMap
          values={load.total}
          full={8}
          legend={['leicht', 'sehr intensiv']}
          describe={(m, v) => (
            <Text style={{ color: C.text, fontWeight: '700' }}>
              {m}: {v.toFixed(1).replace('.', ',')} effektive Sätze{' '}
              <Text style={{ color: C.muted, fontWeight: '500' }}>
                ({Object.entries(load.byExercise[m]).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([id]) => exName(id)).join(', ') || '–'})
              </Text>
            </Text>
          )}
        />
      </Card>

      {prs.length > 0 && (
        <Card style={{ borderColor: '#5A3A12' }}>
          <CardTitle icon="trophy" title="Persönliche Rekorde" color={C.warn} />
          {prs.map((p) => (
            <View key={p.exerciseId} style={[s.row, { justifyContent: 'space-between' }]}>
              <View style={{ flex: 1 }}>
                <Text style={[s.text, { fontWeight: '700' }]}>{exName(p.exerciseId)}</Text>
                <Muted style={{ fontSize: 13 }}>
                  {fmt(p.weight)} kg × {p.reps}
                </Muted>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ color: C.warn, fontWeight: '800', fontSize: 16 }}>{fmt(Math.round(p.e1rm))} kg</Text>
                <Muted style={{ fontSize: 12 }}>e1RM, vorher {fmt(Math.round(p.previous))}</Muted>
              </View>
            </View>
          ))}
        </Card>
      )}

      <Card>
        <CardTitle icon="list" title="Übungen" color={C.blue} />
        {w.entries.map((e, k) => {
          const sets = workingSets(e.sets);
          if (!sets.length) return null;
          return (
            <View key={k} style={{ gap: 2, paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: C.border }}>
              <View style={s.row}>
                {prs.some((p) => p.exerciseId === e.exerciseId) && <Ionicons name="trophy" size={14} color={C.warn} />}
                <Text style={[s.text, { fontWeight: '600' }]}>{exName(e.exerciseId)}</Text>
              </View>
              <Muted style={{ fontSize: 13 }}>{sets.map((x) => `${fmt(x.weight)}×${x.reps}${x.rir != null ? ` @${x.rir}` : ''}`).join('   ')}</Muted>
            </View>
          );
        })}
      </Card>

      {(w.note || w.rating) && (
        <Card>
          <CardTitle icon="chatbubble-ellipses" title="Notizen" color={C.purple} />
          {w.rating ? <Muted>Anstrengung: {w.rating} / 5</Muted> : null}
          {w.note ? <Text style={s.text}>{w.note}</Text> : null}
        </Card>
      )}

      <Button title="Fertig" icon="checkmark" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <Button title="Einheit bearbeiten" icon="create-outline" variant="secondary" onPress={() => router.replace(`/workout/${w.id}`)} />
      <Button
        title="Einheit löschen"
        icon="trash-outline"
        variant="danger"
        onPress={() =>
          showAlert('Einheit löschen?', `${w.name} vom ${date}`, [
            { text: 'Abbrechen', style: 'cancel' },
            {
              text: 'Löschen',
              style: 'destructive',
              onPress: () => {
                deleteWorkout(w.id);
                router.canGoBack() ? router.back() : router.replace('/');
              },
            },
          ])
        }
      />
    </ScrollView>
  );
}
