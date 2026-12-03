import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { BarChart } from '../../components/LineChart';
import { BodyMap } from '../../components/BodyMap';
import { Greeting } from '../../components/Greeting';
import { Button, C, Card, CardTitle, Chips, Hero, IconButton, Muted, RangeBar, Tile, s } from '../../components/ui';
import { NewsCard } from '../../components/NewsCard';
import { MUSCLES, type Muscle } from '../../data/exercises';
import { showAlert } from '../../lib/alert';
import { elapsed } from '../../lib/format';
import { muscleLoad, startOfWeek, VOLUME_TARGET, weekStreak, workoutTotals } from '../../lib/stats';
import { uid, useStore } from '../../lib/store';

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' });
}

export default function TrainingScreen() {
  const { plans, workouts, exercises, activeWorkoutId, startWorkout, deleteWorkout, profile, activeProgram, endProgram } = useStore();
  const [showAll, setShowAll] = useState(false);
  const [now, setNow] = useState(Date.now());
  const active = workouts.find((w) => w.id === activeWorkoutId);
  const finished = workouts.filter((w) => w.finishedAt);
  const exName = (id: string) => exercises.find((e) => e.id === id)?.name ?? id;

  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [active]);

  const week = startOfWeek();
  const thisWeek = finished.filter((w) => new Date(w.startedAt) >= week);
  const weekTotals = thisWeek.map(workoutTotals).reduce(
    (a, t) => ({ sets: a.sets + t.sets, volume: a.volume + t.volume, minutes: a.minutes + (t.minutes ?? 0) }),
    { sets: 0, volume: 0, minutes: 0 },
  );
  const streak = weekStreak(workouts);
  const [period, setPeriod] = useState<7 | 28>(7);
  const [showBars, setShowBars] = useState(false);
  const perMuscle = useMemo(() => {
    const { total, byExercise } = muscleLoad(workouts, exercises, new Date(Date.now() - period * 86400000));
    const weeks = period / 7;
    const scale = (v: number) => Math.round((v / weeks) * 10) / 10;
    return {
      total: Object.fromEntries(Object.entries(total).map(([m, v]) => [m, scale(v)])) as typeof total,
      byExercise: Object.fromEntries(
        Object.entries(byExercise).map(([m, r]) => [m, Object.fromEntries(Object.entries(r).map(([k, v]) => [k, scale(v)]))]),
      ) as typeof byExercise,
    };
  }, [workouts, exercises, period]);
  const describeMuscle = (m: Muscle, v: number) => {
    const status =
      v <= 0 ? 'noch nicht trainiert' : v < VOLUME_TARGET.min ? 'unter dem Ziel' : v <= VOLUME_TARGET.max ? 'im Zielbereich' : 'sehr hoch – auf Erholung achten';
    const top = Object.entries(perMuscle.byExercise[m])
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([id, x]) => `${exName(id)} ${x.toFixed(1).replace('.', ',')}`);
    return (
      <View style={{ alignItems: 'center', gap: 2 }}>
        <Text style={{ color: C.text, fontWeight: '700' }}>
          {m}: {v.toFixed(1).replace('.', ',')} effektive Sätze · <Text style={{ color: C.muted, fontWeight: '500' }}>{status}</Text>
        </Text>
        {top.length > 0 && <Text style={{ color: C.muted, fontSize: 12, textAlign: 'center' }}>aus {top.join(' · ')}</Text>}
      </View>
    );
  };

  // Volumen der letzten 8 Wochen
  const weeks = useMemo(() => {
    const out: { label: string; volume: number }[] = [];
    for (let k = 7; k >= 0; k--) {
      const start = new Date(+week - k * 7 * 86400000);
      const end = new Date(+start + 7 * 86400000);
      const vol = finished
        .filter((w) => new Date(w.startedAt) >= start && new Date(w.startedAt) < end)
        .reduce((a, w) => a + workoutTotals(w).volume, 0);
      out.push({ label: `${start.getDate()}.${start.getMonth() + 1}.`, volume: vol });
    }
    return out;
  }, [finished, week]);

  // Aktives Programm: Fortschritt und nächste Einheit in der Reihenfolge des Programms
  const progPlans = activeProgram ? activeProgram.planIds.map((id) => plans.find((p) => p.id === id)).filter((p) => !!p) : [];
  const progDone = activeProgram
    ? finished.filter((w) => w.planId && activeProgram.planIds.includes(w.planId) && w.startedAt >= activeProgram.startedAt)
    : [];
  const progWeek = activeProgram ? Math.floor((Date.now() - +new Date(activeProgram.startedAt)) / (7 * 86400000)) + 1 : 0;
  const progTarget = activeProgram ? activeProgram.weeks * activeProgram.perWeek : 0;

  // Nächster Plan: im Programm der nächste Programmtag, sonst der auf den zuletzt trainierten folgende Plan
  let nextPlan = undefined as (typeof plans)[number] | undefined;
  if (progPlans.length) {
    const lastProg = finished.find((w) => w.planId && activeProgram!.planIds.includes(w.planId));
    const i = progPlans.findIndex((p) => p.id === lastProg?.planId);
    nextPlan = progPlans[(i + 1) % progPlans.length];
  } else {
    const lastPlanIdx = plans.findIndex((p) => p.id === finished[0]?.planId);
    nextPlan = plans.length ? plans[(lastPlanIdx + 1) % plans.length] : undefined;
  }
  const todayIdx = (new Date().getDay() + 6) % 7;


  const start = (planId?: string) => {
    const id = startWorkout(planId);
    router.push(`/workout/${id}`);
  };

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content}>
      <Greeting name={profile.name} streak={streak} doneThisWeek={thisWeek.length} perWeek={profile.sessionsPerWeek} />
      {active ? (
        <Pressable onPress={() => router.push(`/workout/${active.id}`)}>
          <Hero>
            <View style={[s.row, { justifyContent: 'space-between' }]}>
              <Text style={s.heroText}>LÄUFT GERADE</Text>
              <Text style={[s.heroTitle, { fontVariant: ['tabular-nums'] }]}>{elapsed(active.startedAt, now)}</Text>
            </View>
            <Text style={s.heroTitle}>{active.name}</Text>
            <Text style={s.heroText}>
              {active.entries.reduce((a, e) => a + e.sets.filter((x) => x.done && !x.warmup).length, 0)} von{' '}
              {active.entries.reduce((a, e) => a + e.sets.filter((x) => !x.warmup).length, 0)} Sätzen erledigt · Tippen zum
              Weitermachen
            </Text>
          </Hero>
        </Pressable>
      ) : (
        <Hero>
          <Text style={s.heroText}>DEIN NÄCHSTES TRAINING</Text>
          <Text style={s.heroTitle}>{nextPlan ? `${activeProgram?.schedule && !activeProgram.schedule[todayIdx] ? 'Nächstes' : 'Heute'}: ${nextPlan.name}` : 'Leg deinen ersten Plan an'}</Text>
          {nextPlan && (
            <Text style={s.heroText} numberOfLines={2}>
              {nextPlan.exerciseIds.map(exName).join(' · ')}
            </Text>
          )}
          <Pressable
            onPress={() => (nextPlan ? start(nextPlan.id) : start())}
            style={({ pressed }) => ({
              backgroundColor: '#04140C',
              borderRadius: 14,
              paddingVertical: 13,
              alignItems: 'center',
              flexDirection: 'row',
              justifyContent: 'center',
              gap: 8,
              opacity: pressed ? 0.8 : 1,
              marginTop: 4,
            })}
          >
            <Ionicons name="play" size={18} color={C.accent} />
            <Text style={{ color: C.accent, fontWeight: '800', fontSize: 16 }}>{nextPlan ? 'Training starten' : 'Freies Training'}</Text>
          </Pressable>
        </Hero>
      )}

      <View style={[s.row, { alignItems: 'stretch' }]}>
        <Tile icon="calendar" value={`${thisWeek.length}/${profile.sessionsPerWeek}`} label="Einheiten" />
        <Tile icon="flame" value={`${streak}`} label={streak === 1 ? "Woche" : "Wochen"} color={C.warn} />
        <Tile icon="layers" value={`${weekTotals.sets}`} label="Sätze" color={C.blue} />
        <Tile
          icon="barbell"
          value={weekTotals.volume >= 1000 ? `${(weekTotals.volume / 1000).toFixed(1).replace('.', ',')} t` : `${Math.round(weekTotals.volume)} kg`}
          label="Volumen"
          color={C.purple}
        />
      </View>

      {activeProgram && (
        <Card>
          <CardTitle
            icon="calendar-number"
            title={activeProgram.name}
            color={C.purple}
            action={
              <Pressable
                hitSlop={8}
                onPress={() =>
                  showAlert('Programm beenden?', 'Die Pläne und alle Einheiten bleiben erhalten.', [
                    { text: 'Abbrechen', style: 'cancel' },
                    { text: 'Beenden', style: 'destructive', onPress: endProgram },
                  ])
                }
              >
                <Text style={{ color: C.muted, fontWeight: '600' }}>Beenden</Text>
              </Pressable>
            }
          />
          <View style={[s.row, { justifyContent: 'space-between' }]}>
            <Text style={[s.text, { fontWeight: '700' }]}>
              {progWeek > activeProgram.weeks ? 'Programm geschafft!' : `Woche ${progWeek} von ${activeProgram.weeks}`}
            </Text>
            <Muted style={{ fontSize: 13 }}>
              {progDone.length} von {progTarget} Einheiten
            </Muted>
          </View>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: C.cardAlt, overflow: 'hidden' }}>
            <View style={{ height: '100%', width: `${Math.min(100, (progDone.length / Math.max(1, progTarget)) * 100)}%`, backgroundColor: C.purple }} />
          </View>
          {activeProgram.schedule && (
            <View style={{ flexDirection: 'row', gap: 4 }}>
              {['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((d, i) => {
                const label = activeProgram.schedule![i];
                const today = i === todayIdx;
                return (
                  <View
                    key={d}
                    style={{
                      flex: 1,
                      alignItems: 'center',
                      paddingVertical: 6,
                      borderRadius: 10,
                      backgroundColor: label ? C.purple + '26' : C.cardAlt,
                      borderWidth: today ? 1.5 : 0,
                      borderColor: C.text,
                    }}
                  >
                    <Text style={{ color: C.muted, fontSize: 10, fontWeight: '700' }}>{d}</Text>
                    <Text style={{ color: label ? C.text : C.muted, fontSize: 11, fontWeight: '700' }} numberOfLines={1}>
                      {label || '–'}
                    </Text>
                  </View>
                );
              })}
            </View>
          )}
          {progWeek > activeProgram.weeks && (
            <Muted style={{ fontSize: 13 }}>Zeit für einen neuen Reiz: Starte ein anderes Programm oder mach eine lockere Woche (Deload).</Muted>
          )}
        </Card>
      )}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {(
          [
            ['albums', 'Programme', '/templates', C.purple],
            ['calendar', 'Kalender', '/calendar', C.accent2],
            ['trending-up', 'Fortschritt', '/progress', C.accent],
            ['trophy', 'Rekorde', '/progress?tab=rekorde', C.warn],
            ['camera', 'Fotos', '/photos', C.pink],
            ['calculator', '1RM-Rechner', '/calculator', C.blue],
          ] as const
        ).map(([icon, label, href, color]) => (
          <Pressable
            key={label}
            onPress={() => router.push(href)}
            style={({ pressed }) => ({
              width: '31%',
              flexGrow: 1,
              backgroundColor: C.card,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: C.border,
              paddingVertical: 14,
              alignItems: 'center',
              gap: 6,
              opacity: pressed ? 0.7 : 1,
            })}
          >
            <View style={[s.iconBubble, { backgroundColor: color + '22' }]}>
              <Ionicons name={icon} size={18} color={color} />
            </View>
            <Text style={{ color: C.text, fontWeight: '700', fontSize: 13 }}>{label}</Text>
          </Pressable>
        ))}
      </View>

      <NewsCard />

      <Card>
        <CardTitle icon="body" title="Muskel-Karte" color={C.accent} />
        <Chips
          options={[
            { value: 7, label: 'Letzte 7 Tage' },
            { value: 28, label: 'Ø pro Woche (4 Wochen)' },
          ]}
          value={period}
          onChange={setPeriod}
        />
        <BodyMap values={perMuscle.total} full={VOLUME_TARGET.max} describe={describeMuscle} />
        <Muted style={{ fontSize: 12 }}>
          Jede Übung belastet mehrere Muskeln unterschiedlich stark (z. B. Bankdrücken: Brust 100 %, Trizeps 60 %, Schulter 50 %). Sätze nahe am
          Muskelversagen zählen voller als lockere. Rot = 20+ effektive Sätze pro Woche.
        </Muted>
        <Pressable onPress={() => setShowBars(!showBars)} style={[s.row, { justifyContent: 'space-between' }]}>
          <Text style={{ color: C.blue, fontWeight: '600' }}>{showBars ? 'Balken ausblenden' : 'Alle Muskeln als Balken'}</Text>
          <Ionicons name={showBars ? 'chevron-up' : 'chevron-down'} size={18} color={C.blue} />
        </Pressable>
        {showBars && (
          <>
            <Muted style={{ fontSize: 13 }}>
              Grüner Bereich = {VOLUME_TARGET.min}–{VOLUME_TARGET.max} effektive Sätze pro Woche.
            </Muted>
            {MUSCLES.map((m) => (
              <View key={m} style={[s.row, { gap: 8 }]}>
                <Text style={{ color: C.text, width: 88, fontSize: 13 }}>{m}</Text>
                <View style={{ flex: 1 }}>
                  <RangeBar value={perMuscle.total[m]} min={VOLUME_TARGET.min} max={VOLUME_TARGET.max} scale={26} />
                </View>
                <Text style={{ color: C.muted, width: 32, textAlign: 'right', fontSize: 13, fontVariant: ['tabular-nums'] }}>
                  {Number.isInteger(perMuscle.total[m]) ? perMuscle.total[m] : perMuscle.total[m].toFixed(1).replace('.', ',')}
                </Text>
              </View>
            ))}
          </>
        )}
      </Card>

      <Card>
        <CardTitle
          icon="list"
          title="Trainingspläne"
          color={C.blue}
          action={<IconButton icon="add-circle" color={C.blue} size={26} label="Neuer Plan" onPress={() => router.push(`/plan/new-${uid()}`)} />}
        />
        {plans.map((p) => (
          <View key={p.id} style={styles.planRow}>
            <Pressable style={{ flex: 1, gap: 2 }} onPress={() => router.push(`/plan/${p.id}`)}>
              <Text style={[s.text, { fontWeight: '700' }]}>{p.name}</Text>
              <Muted style={{ fontSize: 13 }} >
                {p.exerciseIds.length} Übungen · {p.exerciseIds.slice(0, 3).map(exName).join(', ')}
                {p.exerciseIds.length > 3 ? ' …' : ''}
              </Muted>
            </Pressable>
            {!active && (
              <Pressable onPress={() => start(p.id)} style={styles.play} accessibilityLabel={`${p.name} starten`}>
                <Ionicons name="play" size={18} color="#04140C" />
              </Pressable>
            )}
          </View>
        ))}
        <View style={s.row}>
          <Button title="Programme" icon="albums" variant="secondary" small style={{ flex: 1 }} onPress={() => router.push('/templates')} />
          <Button title="Übungen" icon="barbell" variant="secondary" small style={{ flex: 1 }} onPress={() => router.push('/exercises')} />
          {!active && <Button title="Frei" icon="flash" variant="secondary" small style={{ flex: 1 }} onPress={() => start()} />}
        </View>
      </Card>

      <Card>
        <CardTitle icon="stats-chart" title="Volumen pro Woche" color={C.purple} />
        <BarChart values={weeks.map((w) => w.volume)} labels={weeks.map((w) => w.label)} color={C.purple} />
      </Card>


      <Card>
        <CardTitle
          icon="time"
          title="Verlauf"
          color={C.accent2}
          action={
            <Pressable onPress={() => router.push('/log')} style={[s.row, { gap: 4 }]} hitSlop={8}>
              <Ionicons name="add-circle" size={20} color={C.accent2} />
              <Text style={{ color: C.accent2, fontWeight: '700' }}>Nachtragen</Text>
            </Pressable>
          }
        />
        {finished.length === 0 ? <Muted>Noch keine abgeschlossenen Einheiten. Ältere Trainings kannst du über „Nachtragen“ ergänzen.</Muted> : null}
        {(showAll ? finished : finished.slice(0, 5)).map((w) => {
          const t = workoutTotals(w);
          return (
            <Pressable
              key={w.id}
              onLongPress={() =>
                showAlert('Einheit löschen?', `${w.name} vom ${fmtDate(w.startedAt)}`, [
                  { text: 'Abbrechen', style: 'cancel' },
                  { text: 'Löschen', style: 'destructive', onPress: () => deleteWorkout(w.id) },
                ])
              }
              onPress={() => router.push(`/summary/${w.id}`)}
              style={styles.histRow}
            >
              <View style={styles.dateBadge}>
                <Text style={{ color: C.text, fontWeight: '800', fontSize: 16 }}>{new Date(w.startedAt).getDate()}</Text>
                <Text style={{ color: C.muted, fontSize: 10, fontWeight: '700' }}>
                  {new Date(w.startedAt).toLocaleDateString('de-DE', { month: 'short' }).toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[s.text, { fontWeight: '600' }]}>{w.name}</Text>
                <Muted style={{ fontSize: 13 }}>
                  {t.sets} {t.sets === 1 ? 'Satz' : 'Sätze'} · {Math.round(t.volume).toLocaleString('de-DE')} kg
                  {t.minutes ? ` · ${t.minutes} min` : ''}
                </Muted>
              </View>
              <Ionicons name="chevron-forward" size={18} color={C.muted} />
            </Pressable>
          );
        })}
        {finished.length > 5 && (
          <Pressable onPress={() => setShowAll(!showAll)}>
            <Text style={{ color: C.blue, fontWeight: '600' }}>{showAll ? 'Weniger anzeigen' : `Alle ${finished.length} anzeigen`}</Text>
          </Pressable>
        )}
      </Card>
    </ScrollView>
  );
}

const styles = {
  planRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    backgroundColor: C.cardAlt,
    borderRadius: 14,
    padding: 12,
  },
  play: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: C.accent,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  histRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  dateBadge: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: C.cardAlt,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
};
