import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { C, Card, CardTitle, Chips, GRADIENT_PURPLE, Hero, Muted, s, type IconName } from '../components/ui';
import { fmt } from '../lib/progression';
import { levelFor, totalPoints, volumeComparison, yearStats } from '../lib/motivation';
import { useStore } from '../lib/store';

const MONTHS = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
const MONTHS_LONG = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const WEEKDAYS_LONG = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
const de = (n: number, d = 0) => n.toLocaleString('de-DE', { maximumFractionDigits: d, minimumFractionDigits: d });

/** Jahresrückblick „Dein Jahr in Zahlen“. */
export default function YearScreen() {
  const { workouts, exercises } = useStore();
  const exName = (id: string) => exercises.find((e) => e.id === id)?.name ?? id;
  const years = useMemo(() => {
    const ys = new Set(workouts.filter((w) => w.finishedAt).map((w) => new Date(w.startedAt).getFullYear()));
    ys.add(new Date().getFullYear());
    return [...ys].sort((a, b) => b - a);
  }, [workouts]);
  const [year, setYear] = useState(years[0]);
  const y = useMemo(() => yearStats(workouts, exercises, year), [workouts, exercises, year]);
  const lv = levelFor(totalPoints(workouts.filter((w) => new Date(w.startedAt).getFullYear() <= year)));
  const tons = y.volume / 1000;
  const hours = y.minutes / 60;
  const maxMonth = Math.max(1, ...y.perMonth);

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content}>
      {years.length > 1 && <Chips options={years.map((v) => ({ value: v, label: String(v) }))} value={year} onChange={setYear} color={C.pink} />}

      <Hero colors={GRADIENT_PURPLE}>
        <Text style={[s.heroText, { color: '#FFFFFFCC' }]}>JAHRESRÜCKBLICK</Text>
        <Text style={{ color: '#fff', fontSize: 30, fontWeight: '900', letterSpacing: -0.5 }}>Dein Jahr {year} in Zahlen</Text>
        {y.workouts > 0 ? (
          <Text style={{ color: '#FFFFFFE6', fontSize: 15, lineHeight: 21 }}>
            {y.workouts} Einheiten an {y.trainingDays} Tagen
            {hours >= 1 ? `, ${de(hours, hours < 10 ? 1 : 0)} Stunden im Gym` : ''} und {de(tons, tons < 10 ? 1 : 0)} Tonnen bewegt.
            {y.year === new Date().getFullYear() ? ' Und das Jahr ist noch nicht vorbei!' : ''}
          </Text>
        ) : (
          <Text style={{ color: '#FFFFFFE6', fontSize: 15 }}>In diesem Jahr gibt es noch keine abgeschlossenen Einheiten. Leg los, dann füllt sich dein Rückblick!</Text>
        )}
      </Hero>

      {y.workouts > 0 && (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            <Big icon="barbell" color={C.accent} value={de(y.workouts)} label="Einheiten" />
            <Big icon="time" color={C.cyan} value={de(hours, 1)} label="Stunden" />
            <Big icon="layers" color={C.blue} value={de(y.sets)} label="Sätze" />
            <Big icon="repeat" color={C.purple} value={de(y.reps)} label="Wdh." />
            <Big icon="cube" color={C.pink} value={de(tons, 1)} label="Tonnen" />
            <Big icon="trophy" color={C.warn} value={de(y.prs)} label="Rekorde" />
          </View>

          {volumeComparison(y.volume) ? (
            <Card style={{ borderColor: C.pink + '66' }}>
              <Text style={[s.text, { fontWeight: '800', fontSize: 17 }]}>
                {de(tons, 1)} Tonnen – {volumeComparison(y.volume)}!
              </Text>
              <Muted style={{ fontSize: 13 }}>Summe aus Gewicht × Wiederholungen aller Arbeitssätze.</Muted>
            </Card>
          ) : null}

          <Card>
            <CardTitle icon="calendar" title="Einheiten pro Monat" color={C.accent} />
            <View style={{ height: 130, flexDirection: 'row', alignItems: 'flex-end', gap: 4 }}>
              {y.perMonth.map((v, i) => (
                <View key={i} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
                  {v > 0 && <Text style={{ color: C.muted, fontSize: 10, fontWeight: '700' }}>{v}</Text>}
                  <View
                    style={{
                      width: '100%',
                      height: Math.max(3, (v / maxMonth) * 90),
                      borderRadius: 5,
                      backgroundColor: i === y.bestMonth ? C.accent : C.accent + '55',
                    }}
                  />
                  <Text style={{ color: C.muted, fontSize: 10 }}>{MONTHS[i]}</Text>
                </View>
              ))}
            </View>
            {y.bestMonth != null && (
              <Muted style={{ fontSize: 13 }}>
                Dein stärkster Monat war der {MONTHS_LONG[y.bestMonth]} mit {y.perMonth[y.bestMonth]} Einheiten.
              </Muted>
            )}
          </Card>

          <Card>
            <CardTitle icon="sparkles" title="Highlights" color={C.pink} />
            {y.favorite && <Fact icon="heart" color={C.pink} title="Lieblingsübung" text={`${exName(y.favorite.exerciseId)} – ${y.favorite.sessions}× trainiert`} />}
            {y.strongest && (
              <Fact icon="barbell" color={C.warn} title="Stärkste Übung" text={`${exName(y.strongest.exerciseId)} – geschätztes Maximum ${fmt(Math.round(y.strongest.e1rm))} kg`} />
            )}
            {y.topMuscle && <Fact icon="body" color={C.accent} title="Meist trainierter Muskel" text={y.topMuscle} />}
            {y.longestStreak > 0 && (
              <Fact icon="flame" color={C.warn} title="Längste Serie" text={`${y.longestStreak} ${y.longestStreak === 1 ? 'Woche' : 'Wochen'} in Folge trainiert`} />
            )}
            {y.favoriteWeekday != null && <Fact icon="today" color={C.blue} title="Dein Trainingstag" text={`Am liebsten am ${WEEKDAYS_LONG[y.favoriteWeekday]}`} />}
            <Fact icon="star" color={C.accent} title="Punkte im Jahr" text={`${de(y.points)} Punkte · Level heute: ${lv.name}`} />
            {y.firstDate && (
              <Fact
                icon="flag"
                color={C.cyan}
                title="Erstes Training im Jahr"
                text={new Date(y.firstDate).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })}
              />
            )}
          </Card>
        </>
      )}

      <Pressable onPress={() => router.push('/progress?tab=erfolge')} style={[s.row, { justifyContent: 'center', paddingVertical: 6 }]}>
        <Text style={{ color: C.blue, fontWeight: '700' }}>Zu deinen Abzeichen</Text>
        <Ionicons name="chevron-forward" size={16} color={C.blue} />
      </Pressable>
    </ScrollView>
  );
}

function Big({ icon, color, value, label }: { icon: IconName; color: string; value: string; label: string }) {
  return (
    <View style={{ width: '31%', flexGrow: 1, backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.border, padding: 12, gap: 4 }}>
      <Ionicons name={icon} size={18} color={color} />
      <Text style={{ color: C.text, fontSize: 22, fontWeight: '900' }} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={{ color: C.muted, fontSize: 12, fontWeight: '600' }} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

function Fact({ icon, color, title, text }: { icon: IconName; color: string; title: string; text: string }) {
  return (
    <View style={[s.row, { gap: 12, paddingVertical: 4 }]}>
      <View style={[s.iconBubble, { backgroundColor: color + '22' }]}>
        <Ionicons name={icon} size={16} color={color} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: C.muted, fontSize: 12, fontWeight: '700' }}>{title}</Text>
        <Text style={[s.text, { fontWeight: '700' }]}>{text}</Text>
      </View>
    </View>
  );
}
