import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { C, Card, CardTitle, Chips, Muted, Stat, s, type IconName } from '../components/ui';
import { MUSCLES } from '../data/exercises';
import { achievements, bestByExercise, LEVELS, periodReport, STANDARD_GROUPS, STANDARDS, strengthLevel, type Report, type StandardGroup } from '../lib/progress';
import { fmt } from '../lib/progression';
import { startOfWeek, VOLUME_TARGET } from '../lib/stats';
import { useStore } from '../lib/store';
import { goalStreak, LEVEL_NAMES, LEVEL_POINTS, levelFor, longestWeekStreak, POINTS, totalPoints } from '../lib/motivation';
import { weekStreak } from '../lib/stats';

type Tab = 'bericht' | 'rekorde' | 'standards' | 'erfolge';
const LEVEL_COLORS = [C.muted, C.accent2, C.accent, C.blue, C.purple, C.warn];

const de = (n: number, d = 0) => n.toLocaleString('de-DE', { maximumFractionDigits: d, minimumFractionDigits: d });
const kg = (v: number) => (v >= 10000 ? `${de(v / 1000, 1)} t` : `${de(Math.round(v))} kg`);

function Delta({ now, before, unit = '', invert }: { now: number; before: number; unit?: string; invert?: boolean }) {
  if (!before && !now) return null;
  const d = now - before;
  const pct = before ? Math.round((d / before) * 100) : null;
  const good = invert ? d < 0 : d > 0;
  const color = d === 0 ? C.muted : good ? C.accent : C.warn;
  return (
    <Text style={{ color, fontSize: 12, fontWeight: '700' }}>
      {d > 0 ? '▲' : d < 0 ? '▼' : '='} {pct != null ? `${pct > 0 ? '+' : ''}${pct} %` : `${d > 0 ? '+' : ''}${de(d, 1)}${unit}`}
    </Text>
  );
}

export default function ProgressScreen() {
  const params = useLocalSearchParams<{ tab?: Tab; week?: string }>();
  const [tab, setTab] = useState<Tab>(params.tab ?? 'bericht');
  const [stdGroup, setStdGroup] = useState<'alle' | StandardGroup>('alle');
  const { workouts, exercises, profile, measurements } = useStore();
  const exName = (id: string) => exercises.find((e) => e.id === id)?.name ?? id;
  const bests = useMemo(() => bestByExercise(workouts), [workouts]);
  const bw = measurements.at(-1)?.weightKg;

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content}>
      <Chips
        options={[
          { value: 'bericht' as const, label: 'Bericht' },
          { value: 'rekorde' as const, label: 'Rekorde' },
          { value: 'standards' as const, label: 'Kraftstandards' },
          { value: 'erfolge' as const, label: 'Abzeichen & Level' },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'bericht' && <ReportView week={params.week} />}
      {tab === 'rekorde' && (
        <Card>
          <CardTitle icon="trophy" title="Persönliche Rekorde" color={C.warn} />
          {Object.keys(bests).length === 0 && <Muted>Sobald du Einheiten abschließt, erscheinen hier deine Bestleistungen.</Muted>}
          {Object.values(bests)
            .sort((a, b) => b.e1rm - a.e1rm)
            .map((b) => (
              <Pressable key={b.exerciseId} onPress={() => router.push(`/exercise/${b.exerciseId}`)} style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.border, gap: 2 }}>
                <View style={[s.row, { justifyContent: 'space-between' }]}>
                  <Text style={[s.text, { fontWeight: '700', flex: 1 }]} numberOfLines={1}>
                    {exName(b.exerciseId)}
                  </Text>
                  <Text style={{ color: C.warn, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{fmt(Math.round(b.e1rm))} kg</Text>
                </View>
                <Muted style={{ fontSize: 12 }}>
                  Bester Satz {fmt(b.weight)} kg × {b.reps} am {new Date(b.date).toLocaleDateString('de-DE')} · schwerstes Gewicht {fmt(b.maxWeight)} kg · meiste Wdh. {b.maxReps}
                </Muted>
              </Pressable>
            ))}
          <Muted style={{ fontSize: 12 }}>Sortiert nach geschätztem 1RM (e1RM). Tippe auf eine Übung für den Verlauf.</Muted>
        </Card>
      )}
      {tab === 'standards' && (
        <>
          <Card>
            <CardTitle icon="podium" title="Kraftstandards" color={C.purple} />
            {!bw ? (
              <Muted>Trag unter „Körper“ dein Gewicht ein, dann wird deine Kraft im Verhältnis zum Körpergewicht eingeordnet.</Muted>
            ) : (
              <Muted style={{ fontSize: 13 }}>
                Geschätztes 1RM im Verhältnis zu deinem Körpergewicht ({de(bw, 1)} kg), Richtwerte für {profile.sex === 'w' ? 'Frauen' : 'Männer'}.
              </Muted>
            )}
            <Chips
              options={[{ value: 'alle' as const, label: 'Alle' }, ...STANDARD_GROUPS.map((g) => ({ value: g.key, label: g.key }))]}
              value={stdGroup}
              onChange={setStdGroup}
              color={C.purple}
            />
            <View style={{ flexDirection: 'row', gap: 3 }}>
              {LEVELS.map((l, i) => (
                <Text key={l} style={{ flex: 1, color: LEVEL_COLORS[i + 1], fontSize: 10, fontWeight: '700', textAlign: 'center' }} numberOfLines={2}>
                  {l === 'Fortgeschritten' ? 'Fortge-\nschritten' : l}
                </Text>
              ))}
            </View>
          </Card>
          {STANDARD_GROUPS.filter((g) => stdGroup === 'alle' || stdGroup === g.key).map((g) => {
            const items = STANDARDS.filter((st) => st.group === g.key).map((st) => ({
              st,
              best: st.ids.map((id) => bests[id]).filter(Boolean).sort((a, b) => b.e1rm - a.e1rm)[0],
            }));
            const withData = items.filter((x) => x.best);
            const without = items.filter((x) => !x.best);
            return (
              <Card key={g.key}>
                <CardTitle icon={g.key === 'Langhantel' ? 'barbell' : g.key === 'Maschinen' ? 'construct' : g.key === 'Kabel' ? 'git-pull-request' : 'fitness'} title={g.label} color={C.purple} />
                {withData.map(({ st, best }) => {
                  const th = profile.sex === 'w' ? st.w : st.m;
                  const ratio = bw ? best!.e1rm / bw : 0;
                  const lv = strengthLevel(ratio, th);
                  const color = LEVEL_COLORS[lv.level + 1];
                  return (
                    <View key={st.key} style={{ gap: 6, paddingVertical: 6 }}>
                      <View style={[s.row, { justifyContent: 'space-between', alignItems: 'flex-start' }]}>
                        <View style={{ flex: 1 }}>
                          <Text style={[s.text, { fontWeight: '700' }]}>{st.label}</Text>
                          {st.ids.length > 1 && <Muted style={{ fontSize: 11 }}>gewertet: {exName(best!.exerciseId)}</Muted>}
                        </View>
                        <Text style={{ color, fontWeight: '800' }}>
                          {!bw ? `${fmt(Math.round(best!.e1rm))} kg` : `${de(ratio, 2)} × · ${lv.level < 0 ? 'Einstieg' : LEVELS[lv.level]}`}
                        </Text>
                      </View>
                      <View style={{ flexDirection: 'row', gap: 3 }}>
                        {th.map((_, i) => (
                          <View key={i} style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: C.cardAlt, overflow: 'hidden' }}>
                            <View
                              style={{
                                height: '100%',
                                width: i <= lv.level ? '100%' : i === lv.level + 1 ? `${Math.round(lv.toNext * 100)}%` : '0%',
                                backgroundColor: LEVEL_COLORS[i + 1],
                              }}
                            />
                          </View>
                        ))}
                      </View>
                      <View style={{ flexDirection: 'row', gap: 3 }}>
                        {th.map((x, i) => (
                          <Text key={i} style={{ flex: 1, color: C.muted, fontSize: 10, textAlign: 'center' }} numberOfLines={1}>
                            {bw ? `${fmt(Math.round(x * bw))} kg` : `${de(x, 2)}×`}
                          </Text>
                        ))}
                      </View>
                      {bw && lv.next ? (
                        <Muted style={{ fontSize: 12 }}>
                          Nächste Stufe ab {fmt(Math.round(lv.next * bw))} kg e1RM (noch {fmt(Math.max(0, Math.round(lv.next * bw - best!.e1rm)))} kg)
                        </Muted>
                      ) : null}
                    </View>
                  );
                })}
                {without.length > 0 && (
                  <View style={{ gap: 4 }}>
                    <Text style={[s.label, { marginBottom: 0, marginTop: withData.length ? 4 : 0 }]}>Noch nicht trainiert</Text>
                    {without.map(({ st }) => {
                      const th = profile.sex === 'w' ? st.w : st.m;
                      return (
                        <View key={st.key} style={[s.row, { justifyContent: 'space-between', paddingVertical: 3 }]}>
                          <Text style={{ color: C.text, fontSize: 14, flex: 1 }} numberOfLines={1}>
                            {st.label}
                          </Text>
                          <Text style={{ color: C.muted, fontSize: 12 }}>
                            Fortgeschritten ab {bw ? `${fmt(Math.round(th[2] * bw))} kg` : `${de(th[2], 2)} ×`}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                )}
                {g.note && <Muted style={{ fontSize: 12 }}>{g.note}</Muted>}
              </Card>
            );
          })}
          <Muted style={{ fontSize: 12 }}>
            Langhantel: gerundete Werte aus verbreiteten Kraftstandard-Tabellen. Maschinen, Kabel und Kurzhanteln: grobe Richtwerte aus großen Sammlungen von
            Nutzerdaten, dafür gibt es keine wissenschaftlich festgelegten Normen. Varianten derselben Bewegung zählen zusammen. „Fortgeschritten“ erreichen viele
            nach einigen Jahren regelmäßigem Training.
          </Muted>
        </>
      )}
      {tab === 'erfolge' && <BadgesView bw={bw} />}
    </ScrollView>
  );
}

function ReportView({ week }: { week?: string }) {
  const { workouts, exercises, measurements } = useStore();
  const [kind, setKind] = useState<'week' | 'month'>('week');
  const [back, setBack] = useState(() => {
    if (!week) return 0;
    const [y, m, d] = week.split('-').map(Number);
    const k = Math.round((+startOfWeek() - +new Date(y, m - 1, d)) / (7 * 86400000));
    return Number.isFinite(k) && k > 0 ? k : 0;
  });

  const range = (k: number) => {
    if (kind === 'week') {
      const from = new Date(+startOfWeek() - k * 7 * 86400000);
      return { from, to: new Date(+from + 7 * 86400000) };
    }
    const n = new Date();
    return { from: new Date(n.getFullYear(), n.getMonth() - k, 1), to: new Date(n.getFullYear(), n.getMonth() - k + 1, 1) };
  };
  const { from, to } = range(back);
  // Laufender Zeitraum: nur bis zum gleichen Zeitpunkt des Vorzeitraums vergleichen
  const full = range(back + 1);
  const prev = back === 0 ? { from: full.from, to: new Date(+full.from + (Date.now() - +from)) } : full;
  const r = useMemo(() => periodReport(workouts, exercises, from, to), [workouts, exercises, +from]);
  const p = useMemo(() => periodReport(workouts, exercises, prev.from, prev.to), [workouts, exercises, +prev.from]);

  const weightAt = (d: Date) => [...measurements].filter((m) => new Date(m.date) < d).at(-1)?.weightKg;
  const wStart = weightAt(from);
  const wEnd = weightAt(to);
  const title =
    kind === 'week'
      ? `${from.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })} – ${new Date(+to - 86400000).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })}`
      : from.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
  const weeks = kind === 'week' ? 1 : (+to - +from) / (7 * 86400000);

  return (
    <>
      <Chips
        options={[
          { value: 'week' as const, label: 'Woche' },
          { value: 'month' as const, label: 'Monat' },
        ]}
        value={kind}
        onChange={(k) => (setKind(k), setBack(0))}
        color={C.blue}
      />
      <Card>
        <View style={[s.row, { justifyContent: 'space-between' }]}>
          <Pressable onPress={() => setBack(back + 1)} hitSlop={10} accessibilityLabel="Früher">
            <Ionicons name="chevron-back" size={24} color={C.text} />
          </Pressable>
          <Text style={[s.h, { textAlign: 'center' }]}>{title}</Text>
          <Pressable onPress={() => back > 0 && setBack(back - 1)} hitSlop={10} accessibilityLabel="Später">
            <Ionicons name="chevron-forward" size={24} color={back > 0 ? C.text : C.border} />
          </Pressable>
        </View>
        <Muted style={{ fontSize: 12, textAlign: 'center' }}>
          {back === 0
            ? `Läuft noch · Pfeile vergleichen mit ${kind === 'week' ? 'der Vorwoche' : 'dem Vormonat'} bis zum gleichen Tag.`
            : `Pfeile zeigen den Vergleich ${kind === 'week' ? 'zur Vorwoche' : 'zum Vormonat'}.`}
        </Muted>
        <View style={s.row}>
          <View style={{ flex: 1 }}>
            <Stat label="Einheiten" value={String(r.workouts)} small />
            <Delta now={r.workouts} before={p.workouts} />
          </View>
          <View style={{ flex: 1 }}>
            <Stat label="Zeit" value={String(r.minutes)} unit="min" small />
            <Delta now={r.minutes} before={p.minutes} />
          </View>
        </View>
        <View style={s.row}>
          <View style={{ flex: 1 }}>
            <Stat label="Sätze" value={String(r.sets)} small />
            <Delta now={r.sets} before={p.sets} />
          </View>
          <View style={{ flex: 1 }}>
            <Stat label="Volumen" value={kg(r.volume)} small />
            <Delta now={r.volume} before={p.volume} />
          </View>
        </View>
        <View style={s.row}>
          <View style={{ flex: 1 }}>
            <Stat label="Neue Rekorde" value={String(r.prs)} small color={r.prs ? C.warn : undefined} />
          </View>
          <View style={{ flex: 1 }}>
            <Stat label="Körpergewicht" value={wEnd ? de(wEnd, 1) : '–'} unit={wEnd ? 'kg' : undefined} small />
            {wStart && wEnd ? (
              <Text style={{ color: C.muted, fontSize: 12, fontWeight: '700' }}>
                {wEnd - wStart >= 0 ? '+' : ''}
                {de(wEnd - wStart, 1)} kg im Zeitraum
              </Text>
            ) : null}
          </View>
        </View>
      </Card>

      <Card>
        <CardTitle icon="body" title="Effektive Sätze pro Muskel" color={C.accent} />
        {r.workouts === 0 ? (
          <Muted>Kein Training in diesem Zeitraum.</Muted>
        ) : (
          MUSCLES.map((m) => {
            const v = (r.muscles[m] ?? 0) / weeks;
            const color = v < VOLUME_TARGET.min ? C.warn : v > VOLUME_TARGET.max ? C.danger : C.accent;
            return (
              <View key={m} style={[s.row, { gap: 8 }]}>
                <Text style={{ color: C.text, width: 88, fontSize: 13 }}>{m}</Text>
                <View style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: C.cardAlt, overflow: 'hidden' }}>
                  <View style={{ height: '100%', width: `${Math.min(100, (v / 25) * 100)}%`, backgroundColor: color }} />
                </View>
                <Text style={{ color: C.muted, width: 36, textAlign: 'right', fontSize: 13 }}>{de(v, 1)}</Text>
              </View>
            );
          })
        )}
        {kind === 'month' && r.workouts > 0 && <Muted style={{ fontSize: 12 }}>Im Monat als Durchschnitt pro Woche. Ziel: {VOLUME_TARGET.min}–{VOLUME_TARGET.max}.</Muted>}
      </Card>

      {r.workouts > 0 && <Balance r={r} />}
    </>
  );
}

function Balance({ r }: { r: Report }) {
  const bar = (a: number, b: number, la: string, lb: string, ca: string, cb: string) => {
    const tot = a + b || 1;
    const ratio = b ? a / b : 0;
    return (
      <View style={{ gap: 4 }}>
        <View style={[s.row, { justifyContent: 'space-between' }]}>
          <Text style={{ color: ca, fontWeight: '700', fontSize: 13 }}>
            {la} {Math.round((a / tot) * 100)} %
          </Text>
          <Text style={{ color: cb, fontWeight: '700', fontSize: 13 }}>
            {lb} {Math.round((b / tot) * 100)} %
          </Text>
        </View>
        <View style={{ flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden' }}>
          <View style={{ flex: a || 0.001, backgroundColor: ca }} />
          <View style={{ flex: b || 0.001, backgroundColor: cb }} />
        </View>
        {b > 0 && (ratio > 1.5 || ratio < 0.67) ? (
          <Muted style={{ fontSize: 12 }}>Deutliches Ungleichgewicht. Auf Dauer lohnt es sich, die schwächere Seite etwas mehr zu trainieren.</Muted>
        ) : null}
      </View>
    );
  };
  return (
    <Card>
      <CardTitle icon="git-compare" title="Balance" color={C.purple} />
      {bar(r.pushPull.push, r.pushPull.pull, 'Drücken', 'Ziehen', C.blue, C.purple)}
      {bar(r.upperLower.upper, r.upperLower.lower, 'Oberkörper', 'Beine', C.accent2, C.accent)}
      <Muted style={{ fontSize: 12 }}>Ein ausgewogenes Verhältnis von Drücken und Ziehen ist gut für gesunde Schultern.</Muted>
    </Card>
  );
}

function BadgesView({ bw }: { bw?: number }) {
  const { workouts, profile } = useStore();
  const bests = useMemo(() => bestByExercise(workouts), [workouts]);
  const list = useMemo(() => achievements(workouts, bests, bw, profile.sessionsPerWeek), [workouts, bests, bw, profile.sessionsPerWeek]);
  const lv = useMemo(() => levelFor(totalPoints(workouts)), [workouts]);
  const streak = weekStreak(workouts);
  const best = longestWeekStreak(workouts);
  const goalRun = goalStreak(workouts, profile.sessionsPerWeek);
  const groups = ['Training', 'Serien', 'Rekorde', 'Kraft', 'Besonderes'] as const;
  return (
    <>
      <Card>
        <CardTitle icon="podium" title={`Level ${lv.level + 1}: ${lv.name}`} color={C.accent} />
        <View style={{ height: 10, borderRadius: 5, backgroundColor: C.cardAlt, overflow: 'hidden' }}>
          <View style={{ height: '100%', width: `${Math.round(lv.progress * 100)}%`, backgroundColor: C.accent }} />
        </View>
        <Muted style={{ fontSize: 13 }}>
          {lv.points.toLocaleString('de-DE')} Punkte
          {lv.next != null ? ` · noch ${(lv.next - lv.points).toLocaleString('de-DE')} bis „${lv.nextName}“` : ' · höchstes Level!'}
        </Muted>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {LEVEL_NAMES.map((n, i) => {
            const reached = i <= lv.level;
            return (
              <View
                key={n}
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 999,
                  backgroundColor: i === lv.level ? C.accent : reached ? C.accentDim : C.cardAlt,
                }}
              >
                <Text style={{ color: i === lv.level ? C.onAccent : reached ? C.text : C.muted, fontSize: 12, fontWeight: '700' }}>
                  {n} · {LEVEL_POINTS[i].toLocaleString('de-DE')}
                </Text>
              </View>
            );
          })}
        </View>
        <Muted style={{ fontSize: 12 }}>
          So gibt es Punkte: {POINTS.workout} pro Training, {POINTS.set} pro Arbeitssatz, {POINTS.pr} pro neuem Rekord.
        </Muted>
      </Card>

      <Card>
        <CardTitle icon="flame" title="Serien" color={C.warn} />
        <View style={s.row}>
          <Stat label="Aktuell" value={String(streak)} unit={streak === 1 ? 'Woche' : 'Wochen'} small color={streak ? C.warn : undefined} />
          <Stat label="Rekord" value={String(best)} unit={best === 1 ? 'Woche' : 'Wochen'} small />
          <Stat label="Wochenziel" value={String(goalRun)} unit="× in Folge" small />
        </View>
        <Muted style={{ fontSize: 12 }}>
          Eine Woche zählt, sobald du mindestens einmal trainiert hast. Beim Wochenziel zählen nur Wochen mit {profile.sessionsPerWeek} oder mehr Einheiten.
        </Muted>
      </Card>

      <Muted style={{ fontSize: 13 }}>
        {list.filter((a) => a.done).length} von {list.length} Abzeichen freigeschaltet
      </Muted>
      {groups.map((g) => (
        <Card key={g}>
          <Text style={s.h}>{g}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {list
              .filter((a) => a.group === g)
              .map((a) => (
                <View
                  key={a.id}
                  style={{
                    width: '31%',
                    flexGrow: 1,
                    backgroundColor: C.cardAlt,
                    borderRadius: 14,
                    padding: 10,
                    alignItems: 'center',
                    gap: 4,
                    borderWidth: 1,
                    borderColor: a.done ? C.warn + '88' : 'transparent',
                  }}
                >
                  <View
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: a.done ? C.warn + '33' : C.border,
                    }}
                  >
                    <Ionicons name={a.icon as IconName} size={22} color={a.done ? C.warn : C.muted} />
                  </View>
                  <Text style={{ color: a.done ? C.text : C.muted, fontWeight: '700', fontSize: 13, textAlign: 'center' }} numberOfLines={2}>
                    {a.title}
                  </Text>
                  <Text style={{ color: C.muted, fontSize: 11, textAlign: 'center' }} numberOfLines={3}>
                    {a.text}
                  </Text>
                  {!a.done && (
                    <View style={{ height: 4, alignSelf: 'stretch', borderRadius: 2, backgroundColor: C.border, overflow: 'hidden' }}>
                      <View style={{ height: '100%', width: `${Math.round(a.progress * 100)}%`, backgroundColor: C.accent }} />
                    </View>
                  )}
                </View>
              ))}
          </View>
        </Card>
      ))}
    </>
  );
}
