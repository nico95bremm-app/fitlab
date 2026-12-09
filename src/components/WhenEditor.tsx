import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { C, Field, s } from './ui';

const DAY = 86400000;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const pad = (n: number) => String(n).padStart(2, '0');

/** "18:30", "18.30" oder "18" → [18, 30] */
export function parseTime(t: string): [number, number] | null {
  const m = t.trim().match(/^(\d{1,2})(?:[:.](\d{1,2}))?$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2] ?? 0);
  return h < 24 && min < 60 ? [h, min] : null;
}

/** Datum (mit Tageswechsel-Pfeilen und Schnellwahl), Uhrzeit und Dauer einer Einheit. */
export function WhenEditor({
  startedAt,
  minutes,
  onChange,
}: {
  startedAt: string;
  minutes: number;
  onChange: (startedAt: string, minutes: number) => void;
}) {
  const start = new Date(startedAt);
  const [timeText, setTimeText] = useState(`${pad(start.getHours())}:${pad(start.getMinutes())}`);
  const [minText, setMinText] = useState(String(minutes));
  const today = startOfDay(new Date());
  const day = startOfDay(start);
  const daysAgo = Math.round((today.getTime() - day.getTime()) / DAY);

  const emit = (d: Date, h = start.getHours(), m = start.getMinutes(), dur = minutes) =>
    onChange(new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m).toISOString(), dur);
  const setDaysAgo = (n: number) => emit(new Date(today.getTime() - Math.max(0, n) * DAY));

  const quick = [
    { n: 0, label: 'Heute' },
    { n: 1, label: 'Gestern' },
    { n: 2, label: 'Vorgestern' },
    { n: 7, label: 'Vor 1 Woche' },
  ];

  return (
    <View style={{ gap: 10 }}>
      <View style={[s.row, { justifyContent: 'space-between', backgroundColor: C.cardAlt, borderRadius: 14, padding: 6 }]}>
        <Pressable accessibilityLabel="Einen Tag früher" onPress={() => setDaysAgo(daysAgo + 1)} style={arrow}>
          <Ionicons name="chevron-back" size={22} color={C.text} />
        </Pressable>
        <View style={{ alignItems: 'center', flex: 1, minWidth: 0 }}>
          <Text style={{ color: C.text, fontWeight: '800', fontSize: 16, textAlign: 'center' }}>
            {start.toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}
          </Text>
          <Text style={{ color: C.muted, fontSize: 12 }}>{daysAgo === 0 ? 'heute' : daysAgo === 1 ? 'gestern' : `vor ${daysAgo} Tagen`}</Text>
        </View>
        <Pressable
          accessibilityLabel="Einen Tag später"
          disabled={daysAgo <= 0}
          onPress={() => setDaysAgo(daysAgo - 1)}
          style={[arrow, { opacity: daysAgo <= 0 ? 0.3 : 1 }]}
        >
          <Ionicons name="chevron-forward" size={22} color={C.text} />
        </Pressable>
      </View>
      <View style={s.chips}>
        {quick.map((q) => (
          <Pressable
            key={q.n}
            onPress={() => setDaysAgo(q.n)}
            style={[s.chip, daysAgo === q.n && { backgroundColor: C.accent, borderColor: C.accent }]}
          >
            <Text style={[s.chipText, daysAgo === q.n && { color: C.onAccent }]}>{q.label}</Text>
          </Pressable>
        ))}
        <Pressable onPress={() => setDaysAgo(daysAgo + 7)} style={s.chip}>
          <Text style={s.chipText}>− 7 Tage</Text>
        </Pressable>
      </View>
      <View style={s.row}>
        <Field
          label="Uhrzeit"
          value={timeText}
          placeholder="18:00"
          keyboardType="numbers-and-punctuation"
          onChangeText={(t) => {
            setTimeText(t);
            const p = parseTime(t);
            if (p) emit(day, p[0], p[1]);
          }}
        />
        <Field
          label="Dauer"
          suffix="min"
          value={minText}
          keyboardType="number-pad"
          onChangeText={(t) => {
            setMinText(t);
            const n = parseInt(t, 10);
            if (n > 0 && n < 600) emit(day, start.getHours(), start.getMinutes(), n);
          }}
        />
      </View>
    </View>
  );
}

const arrow = { width: 44, height: 44, borderRadius: 12, alignItems: 'center' as const, justifyContent: 'center' as const, backgroundColor: C.card };
