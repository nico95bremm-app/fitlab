import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import { C, s } from './ui';

const QUOTES = [
  'Jede Wiederholung zählt.',
  'Konstanz schlägt Perfektion.',
  'Stark wird man Satz für Satz.',
  'Heute ist ein guter Tag für einen neuen Rekord.',
  'Kleine Schritte, große Wirkung.',
  'Erholung ist auch Training.',
  'Technik zuerst, dann das Gewicht.',
];

function daytime(h: number): { text: string; icon: 'sunny' | 'partly-sunny' | 'moon' | 'cloudy-night'; color: string } {
  if (h < 5) return { text: 'Gute Nacht', icon: 'moon', color: C.purple };
  if (h < 11) return { text: 'Guten Morgen', icon: 'sunny', color: C.warn };
  if (h < 18) return { text: 'Hallo', icon: 'partly-sunny', color: C.accent2 };
  if (h < 22) return { text: 'Guten Abend', icon: 'cloudy-night', color: C.blue };
  return { text: 'Gute Nacht', icon: 'moon', color: C.purple };
}

/** Persönliche Begrüßung oben auf der Startseite: Tageszeit, Name, Datum und ein Motivationssatz. */
export function Greeting({ name, streak, doneThisWeek, perWeek }: { name?: string; streak: number; doneThisWeek: number; perWeek: number }) {
  const now = new Date();
  const d = daytime(now.getHours());
  const date = now.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
  const dayOfYear = Math.floor((now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86400000);
  const left = Math.max(0, perWeek - doneThisWeek);
  const status =
    doneThisWeek >= perWeek && perWeek > 0
      ? 'Wochenziel geschafft – stark!'
      : streak >= 2
        ? `${streak} Wochen am Stück dabei. Weiter so!`
        : left > 0
          ? `Noch ${left} ${left === 1 ? 'Einheit' : 'Einheiten'} bis zum Wochenziel.`
          : QUOTES[dayOfYear % QUOTES.length];

  return (
    <View style={{ gap: 6, paddingTop: 2, paddingBottom: 2 }}>
      <View style={[s.row, { gap: 8 }]}>
        <Ionicons name={d.icon} size={16} color={d.color} />
        <Text style={{ color: C.muted, fontSize: 13, fontWeight: '600', textTransform: 'capitalize' }}>{date}</Text>
      </View>
      <Text style={{ color: C.text, fontSize: 28, fontWeight: '800', letterSpacing: -0.5 }}>
        {d.text}
        {name ? ', ' : ''}
        {name ? <Text style={{ color: C.accent }}>{name}</Text> : null}
        {' 👋'}
      </Text>
      <Text style={{ color: C.muted, fontSize: 15 }}>{status}</Text>
    </View>
  );
}
