import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { tipOfDay } from '../data/tips';
import type { Muscle } from '../data/exercises';
import { kg } from '../lib/format';
import { goalStreak, levelFor, totalPoints, weekReview } from '../lib/motivation';
import { fmt, suggestNext } from '../lib/progression';
import { muscleLoad, startOfWeek, weekStreak } from '../lib/stats';
import { exerciseHistory, today, useStore, type Plan } from '../lib/store';
import { C, Card, CardTitle, Hero, Muted, s } from './ui';

const DAY = 86400000;
export const WEEKDAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Große Karte „Nächstes Training“: Plan, Übungen und Zielgewichte für heute. */
export function NextWorkoutCard({ plan, label, onStart }: { plan?: Plan; label: string; onStart: () => void }) {
  const { exercises, workouts, profile } = useStore();
  const todayIdx = (new Date().getDay() + 6) % 7;
  const trainedToday = workouts.some((w) => w.finishedAt && w.startedAt.slice(0, 10) === today());
  const reminderToday = profile.remindersOn && profile.reminderDays.includes(todayIdx) && !trainedToday;
  const rows = useMemo(
    () =>
      (plan?.exerciseIds ?? [])
        .map((id) => exercises.find((e) => e.id === id))
        .filter((e) => !!e)
        .map((ex) => {
          const sug = suggestNext(
            exerciseHistory(workouts, ex.id).map((h) => h.sets),
            ex,
          );
          return { ex, sug };
        }),
    [plan, exercises, workouts],
  );
  const shown = rows.slice(0, 7);
  return (
    <Hero>
      <View style={[s.row, { justifyContent: 'space-between' }]}>
        <Text style={s.heroText}>{reminderToday ? `HEUTE IST TRAININGSTAG · ${profile.reminderTime} UHR` : 'DEIN NÄCHSTES TRAINING'}</Text>
        {rows.length > 0 && <Text style={s.heroText}>{rows.length} Übungen</Text>}
      </View>
      <Text style={s.heroTitle}>{plan ? `${label}: ${plan.name}` : 'Leg deinen ersten Plan an'}</Text>
      {shown.length > 0 && (
        <View style={{ backgroundColor: C.onAccent + '14', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6 }}>
          {shown.map(({ ex, sug }, k) => (
            <View
              key={ex.id + k}
              style={[s.row, { justifyContent: 'space-between', paddingVertical: 5, borderTopWidth: k ? 1 : 0, borderTopColor: C.onAccent + '1F' }]}
            >
              <Text style={{ color: C.onAccent, fontWeight: '700', fontSize: 14, flex: 1 }} numberOfLines={1}>
                {ex.name}
              </Text>
              <Text style={{ color: C.onAccent, fontWeight: '800', fontSize: 14, fontVariant: ['tabular-nums'] }}>
                {sug ? `${ex.sets} × ${sug.targetReps} · ${fmt(sug.weight)} kg` : `${ex.sets} × ${ex.repMin}–${ex.repMax}`}
              </Text>
              {sug && (sug.action === 'increase' || sug.action === 'increase-big') ? (
                <Ionicons name="arrow-up-circle" size={16} color={C.onAccent} />
              ) : (
                <View style={{ width: 16 }} />
              )}
            </View>
          ))}
          {rows.length > shown.length && <Text style={[s.heroText, { paddingVertical: 4 }]}>+ {rows.length - shown.length} weitere</Text>}
        </View>
      )}
      {shown.some((r) => !r.sug) && (
        <Text style={[s.heroText, { fontSize: 12 }]}>Ohne Gewicht = neue Übung. Wähle ein Gewicht, das du sauber im Bereich schaffst.</Text>
      )}
      {shown.some((r) => r.sug?.action === 'increase' || r.sug?.action === 'increase-big') && (
        <Text style={[s.heroText, { fontSize: 12 }]}>↑ = Gewicht steigt, weil du letztes Mal alle Wiederholungen geschafft hast.</Text>
      )}
      <Pressable
        onPress={onStart}
        style={({ pressed }) => ({
          backgroundColor: C.onAccent,
          borderRadius: 14,
          paddingVertical: 14,
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'center',
          gap: 8,
          opacity: pressed ? 0.8 : 1,
          marginTop: 4,
        })}
      >
        <Ionicons name="play" size={18} color={C.accent} />
        <Text style={{ color: C.accent, fontWeight: '800', fontSize: 16 }}>{plan ? 'Training starten' : 'Freies Training'}</Text>
      </Pressable>
    </Hero>
  );
}

/** Tipp des Tages aus der Wissenschaft. */
export function TipCard() {
  const [offset, setOffset] = useState(0);
  const tip = tipOfDay(new Date(), offset);
  return (
    <Card>
      <CardTitle
        icon="bulb"
        title="Tipp des Tages"
        color={C.warn}
        action={
          <Pressable onPress={() => setOffset(offset + 1)} hitSlop={8} style={[s.row, { gap: 4 }]} accessibilityLabel="Nächster Tipp">
            <Text style={{ color: C.muted, fontWeight: '600', fontSize: 13 }}>Noch einer</Text>
            <Ionicons name="refresh" size={15} color={C.muted} />
          </Pressable>
        }
      />
      <Text style={[s.text, { fontWeight: '800' }]}>{tip.title}</Text>
      <Text style={s.text}>{tip.text}</Text>
      <Muted style={{ fontSize: 12 }}>Quelle: {tip.source}</Muted>
    </Card>
  );
}

/** Punkte, Level und Serie – kompakt, führt zu den Abzeichen. */
export function LevelCard() {
  const { workouts, profile } = useStore();
  const lv = useMemo(() => levelFor(totalPoints(workouts)), [workouts]);
  const streak = weekStreak(workouts);
  const goalRun = goalStreak(workouts, profile.sessionsPerWeek);
  return (
    <Pressable onPress={() => router.push('/progress?tab=erfolge')} style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}>
      <Card style={{ gap: 10 }}>
        <View style={[s.row, { gap: 12 }]}>
          <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: C.accent + '26', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: C.accent, fontWeight: '900', fontSize: 18 }}>{lv.level + 1}</Text>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[s.label, { marginBottom: 0 }]}>Dein Level</Text>
            <Text style={[s.h, { fontSize: 19 }]}>{lv.name}</Text>
          </View>
          <View style={{ alignItems: 'center', minWidth: 54 }}>
            <View style={[s.row, { gap: 3 }]}>
              <Ionicons name="flame" size={18} color={streak ? C.warn : C.muted} />
              <Text style={{ color: streak ? C.warn : C.muted, fontWeight: '900', fontSize: 18 }}>{streak}</Text>
            </View>
            <Text style={{ color: C.muted, fontSize: 11, fontWeight: '600' }}>{streak === 1 ? 'Woche' : 'Wochen'} Serie</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={C.muted} />
        </View>
        <View style={{ height: 8, borderRadius: 4, backgroundColor: C.cardAlt, overflow: 'hidden' }}>
          <View style={{ height: '100%', width: `${Math.round(lv.progress * 100)}%`, backgroundColor: C.accent, borderRadius: 4 }} />
        </View>
        <Muted style={{ fontSize: 12 }}>
          {lv.points.toLocaleString('de-DE')} Punkte
          {lv.next != null ? ` · noch ${(lv.next - lv.points).toLocaleString('de-DE')} bis ${lv.nextName}` : ' · höchstes Level erreicht!'}
          {goalRun >= 2 ? ` · Wochenziel ${goalRun}× in Folge` : ''}
        </Muted>
      </Card>
    </Pressable>
  );
}

// ---------- Wochen-Check: einfaches Wochenvolumen ----------

const GROUPS: { label: string; muscles: Muscle[] }[] = [
  { label: 'Brust', muscles: ['Brust'] },
  { label: 'Rücken', muscles: ['Rücken'] },
  { label: 'Schultern', muscles: ['Schultern'] },
  { label: 'Arme', muscles: ['Bizeps', 'Trizeps'] },
  { label: 'Beine', muscles: ['Quadrizeps', 'Beinbeuger', 'Waden'] },
  { label: 'Po', muscles: ['Gesäß'] },
];

export function volumeStatus(v: number) {
  if (v < 0.5) return { text: 'offen', color: C.muted, icon: 'ellipse-outline' as const };
  if (v < 4) return { text: 'wenig', color: C.warn, icon: 'alert-circle' as const };
  if (v < 10) return { text: 'gut', color: C.accent2, icon: 'checkmark-circle' as const };
  if (v <= 20) return { text: 'sehr gut', color: C.accent, icon: 'checkmark-circle' as const };
  return { text: 'sehr viel', color: C.danger, icon: 'warning' as const };
}

/** Sätze pro Muskelgruppe in dieser Woche, als einfache Ampel. */
export function WeekCheck() {
  const { workouts, exercises } = useStore();
  const since = startOfWeek();
  const values = useMemo(() => {
    const t = muscleLoad(workouts, exercises, since).total;
    return GROUPS.map((g) => ({ ...g, value: Math.round(g.muscles.reduce((a, m) => a + (t[m] ?? 0), 0) / g.muscles.length) }));
  }, [workouts, exercises, +since]);
  const dayOfWeek = (new Date().getDay() + 6) % 7;
  const low = values.filter((v) => v.value < 4);
  const advice =
    values.every((v) => v.value === 0)
      ? 'Noch kein Training diese Woche. Los geht’s!'
      : low.length && dayOfWeek >= 3
        ? `Diese Woche noch wenig: ${low.map((l) => l.label).join(', ')}. Plane eine passende Übung ein.`
        : low.length
          ? `Die Woche läuft noch – offen sind: ${low.map((l) => l.label).join(', ')}.`
          : values.some((v) => v.value > 20)
          ? 'Sehr viel Training für eine Muskelgruppe – achte auf Erholung.'
          : 'Gut verteilt. Ziel für Muskelaufbau: etwa 10 Sätze pro Muskel und Woche.';
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {values.map((v) => {
          const st = volumeStatus(v.value);
          return (
            <View key={v.label} style={{ width: '31%', flexGrow: 1, backgroundColor: C.cardAlt, borderRadius: 14, padding: 10, gap: 2 }}>
              <Text style={{ color: C.muted, fontSize: 12, fontWeight: '700' }}>{v.label}</Text>
              <Text style={{ color: C.text, fontSize: 20, fontWeight: '800' }}>
                {v.value} <Text style={{ color: C.muted, fontSize: 12, fontWeight: '600' }}>Sätze</Text>
              </Text>
              <View style={[s.row, { gap: 4 }]}>
                <Ionicons name={st.icon} size={13} color={st.color} />
                <Text style={{ color: st.color, fontSize: 12, fontWeight: '700' }}>{st.text}</Text>
              </View>
            </View>
          );
        })}
      </View>
      <Muted style={{ fontSize: 13 }}>{advice}</Muted>
    </View>
  );
}

// ---------- Wochenrückblick ----------

/** Welche Woche gerade zurückgeblickt wird: sonntags die laufende, Mo–Mi die letzte. */
export function reviewWeek(now = new Date()): Date | null {
  const dow = (now.getDay() + 6) % 7;
  if (dow === 6) return startOfWeek(now);
  if (dow <= 2) return startOfWeek(new Date(+startOfWeek(now) - 3 * DAY));
  return null;
}

export function WeekReviewCard({ force }: { force?: Date }) {
  const { workouts, exercises, profile, reviewDismissed, dismissReview } = useStore();
  const week = force ?? reviewWeek();
  const r = useMemo(() => (week ? weekReview(workouts, exercises, week, profile.sessionsPerWeek) : null), [workouts, exercises, week && +week, profile.sessionsPerWeek]);
  if (!week || !r) return null;
  const key = ymd(week);
  if (!force && (reviewDismissed === key || r.workouts === 0)) return null;
  const range = `${week.toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' })} – ${new Date(+week + 6 * DAY).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' })}`;
  const goalHit = r.goal > 0 && r.workouts >= r.goal;
  return (
    <Card style={{ borderColor: C.accent + '66' }}>
      <CardTitle
        icon="newspaper-outline"
        title={`Wochenrückblick ${range}`}
        color={C.accent}
        action={
          force ? undefined : (
            <Pressable onPress={() => dismissReview(key)} hitSlop={10} accessibilityLabel="Ausblenden">
              <Ionicons name="close" size={20} color={C.muted} />
            </Pressable>
          )
        }
      />
      <Text style={[s.text, { fontWeight: '700' }]}>{r.message}</Text>
      <View style={[s.row, { alignItems: 'stretch', gap: 8 }]}>
        <ReviewStat value={`${r.workouts}/${r.goal}`} label="Einheiten" color={goalHit ? C.accent : C.text} />
        <ReviewStat value={String(r.sets)} label="Sätze" />
        <ReviewStat value={kg(r.volume)} label="Volumen" />
        <ReviewStat value={String(r.prs)} label="Rekorde" color={r.prs ? C.warn : C.text} />
      </View>
      <View style={{ gap: 4 }}>
        {r.volumeChange != null && (
          <ReviewLine
            icon={r.volumeChange >= 0 ? 'trending-up' : 'trending-down'}
            color={r.volumeChange >= 0 ? C.accent : C.warn}
            text={`${r.volumeChange >= 0 ? '+' : ''}${r.volumeChange} % Volumen im Vergleich zur Woche davor`}
          />
        )}
        {r.topMuscle && <ReviewLine icon="body" color={C.blue} text={`Am meisten trainiert: ${r.topMuscle}`} />}
        {r.bestDay && r.workouts > 1 && <ReviewLine icon="star" color={C.warn} text={`Stärkste Einheit: ${r.bestDay.name} (${kg(r.bestDay.volume)})`} />}
        {r.missed.length > 0 && <ReviewLine icon="alert-circle" color={C.warn} text={`Kaum trainiert: ${r.missed.join(', ')}`} />}
        {r.minutes > 0 && <ReviewLine icon="time" color={C.cyan} text={`${r.minutes} Minuten im Gym`} />}
      </View>
      <Pressable onPress={() => router.push(`/progress?tab=bericht&week=${key}`)} hitSlop={6}>
        <Text style={{ color: C.blue, fontWeight: '700' }}>Ganzen Bericht ansehen</Text>
      </Pressable>
    </Card>
  );
}

function ReviewStat({ value, label, color = C.text }: { value: string; label: string; color?: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: C.cardAlt, borderRadius: 12, paddingVertical: 8, alignItems: 'center' }}>
      <Text style={{ color, fontWeight: '800', fontSize: 16 }} numberOfLines={1}>
        {value}
      </Text>
      <Text style={{ color: C.muted, fontSize: 11, fontWeight: '600' }}>{label}</Text>
    </View>
  );
}

function ReviewLine({ icon, color, text }: { icon: React.ComponentProps<typeof Ionicons>['name']; color: string; text: string }) {
  return (
    <View style={[s.row, { gap: 8 }]}>
      <Ionicons name={icon} size={15} color={color} />
      <Text style={{ color: C.text, fontSize: 14, flex: 1 }}>{text}</Text>
    </View>
  );
}
