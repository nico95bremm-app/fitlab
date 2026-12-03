import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Button, C, Card, CardTitle, Muted, Stat, s } from '../components/ui';
import { workoutTotals } from '../lib/stats';
import { useStore } from '../lib/store';

const DAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const COLORS = [C.accent, C.blue, C.purple, C.warn, C.pink, C.accent2];

const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export default function CalendarScreen() {
  const { workouts, plans, activeProgram } = useStore();
  const today = new Date();
  const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState(dayKey(today));

  const finished = workouts.filter((w) => w.finishedAt);
  const byDay = useMemo(() => {
    const m = new Map<string, typeof finished>();
    for (const w of finished) {
      const k = dayKey(new Date(w.startedAt));
      m.set(k, [...(m.get(k) ?? []), w]);
    }
    return m;
  }, [finished]);

  // Farbe je Plan, damit man den Rhythmus (z. B. Push/Pull/Beine) sieht
  const colorOf = (planId?: string) => {
    const i = plans.findIndex((p) => p.id === planId);
    return i < 0 ? C.muted : COLORS[i % COLORS.length];
  };

  const first = month;
  const offset = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [...Array(offset).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => new Date(first.getFullYear(), first.getMonth(), i + 1))];
  while (cells.length % 7) cells.push(null);

  const inMonth = finished.filter((w) => {
    const d = new Date(w.startedAt);
    return d.getFullYear() === first.getFullYear() && d.getMonth() === first.getMonth();
  });
  const trainedDays = new Set(inMonth.map((w) => dayKey(new Date(w.startedAt)))).size;
  const minutes = inMonth.reduce((a, w) => a + (workoutTotals(w).minutes ?? 0), 0);
  const dayList = byDay.get(selected) ?? [];
  const selDate = new Date(selected + 'T12:00:00');
  const scheduleToday = activeProgram?.schedule?.[(selDate.getDay() + 6) % 7];

  const shift = (n: number) => setMonth(new Date(first.getFullYear(), first.getMonth() + n, 1));

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content}>
      <Card>
        <View style={[s.row, { justifyContent: 'space-between' }]}>
          <Pressable onPress={() => shift(-1)} hitSlop={10} accessibilityLabel="Vorheriger Monat">
            <Ionicons name="chevron-back" size={24} color={C.text} />
          </Pressable>
          <Text style={[s.h, { fontSize: 18 }]}>{first.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}</Text>
          <Pressable onPress={() => shift(1)} hitSlop={10} accessibilityLabel="Nächster Monat">
            <Ionicons name="chevron-forward" size={24} color={C.text} />
          </Pressable>
        </View>
        <View style={{ flexDirection: 'row' }}>
          {DAYS.map((d) => (
            <Text key={d} style={{ flex: 1, textAlign: 'center', color: C.muted, fontWeight: '700', fontSize: 12 }}>
              {d}
            </Text>
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {cells.map((d, i) => {
            if (!d) return <View key={i} style={{ width: `${100 / 7}%`, aspectRatio: 1 }} />;
            const k = dayKey(d);
            const ws = byDay.get(k) ?? [];
            const isToday = k === dayKey(today);
            const isSel = k === selected;
            return (
              <Pressable key={i} onPress={() => setSelected(k)} style={{ width: `${100 / 7}%`, aspectRatio: 1, padding: 3 }}>
                <View
                  style={{
                    flex: 1,
                    borderRadius: 12,
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 3,
                    backgroundColor: ws.length ? colorOf(ws[0].planId) + '2A' : C.cardAlt,
                    borderWidth: isSel ? 2 : 1,
                    borderColor: isSel ? C.text : isToday ? C.accent : 'transparent',
                  }}
                >
                  <Text style={{ color: ws.length ? C.text : C.muted, fontWeight: ws.length ? '800' : '500', fontSize: 14 }}>{d.getDate()}</Text>
                  <View style={{ flexDirection: 'row', gap: 2, height: 6 }}>
                    {ws.slice(0, 3).map((w) => (
                      <View key={w.id} style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colorOf(w.planId) }} />
                    ))}
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>
        <View style={s.row}>
          <Stat label="Einheiten" value={String(inMonth.length)} small />
          <Stat label="Trainingstage" value={String(trainedDays)} small />
          <Stat label="Zeit" value={minutes >= 60 ? `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}` : String(minutes)} unit={minutes >= 60 ? 'h' : 'min'} small />
        </View>
      </Card>

      <Card>
        <CardTitle icon="today" title={selDate.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })} color={C.accent2} />
        {scheduleToday ? <Muted style={{ fontSize: 13 }}>Laut Wochenplan von „{activeProgram!.name}“: {scheduleToday}</Muted> : null}
        {dayList.length === 0 && <Muted>An diesem Tag kein Training.</Muted>}
        {dayList.map((w) => {
          const t = workoutTotals(w);
          return (
            <Pressable key={w.id} onPress={() => router.push(`/summary/${w.id}`)} style={[s.row, { backgroundColor: C.cardAlt, borderRadius: 14, padding: 12 }]}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colorOf(w.planId) }} />
              <View style={{ flex: 1 }}>
                <Text style={[s.text, { fontWeight: '700' }]}>{w.name}</Text>
                <Muted style={{ fontSize: 13 }}>
                  {new Date(w.startedAt).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr · {t.sets} Sätze ·{' '}
                  {Math.round(t.volume).toLocaleString('de-DE')} kg{t.minutes ? ` · ${t.minutes} min` : ''}
                </Muted>
              </View>
              <Ionicons name="chevron-forward" size={18} color={C.muted} />
            </Pressable>
          );
        })}
        {selDate <= today && (
          <Button title="Training für diesen Tag nachtragen" icon="add-circle" variant="secondary" small onPress={() => router.push(`/log?date=${selected}`)} />
        )}
      </Card>
    </ScrollView>
  );
}
