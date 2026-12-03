import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { BodyFatEstimator } from '../../components/BodyFatEstimator';
import { ConfirmSheet } from '../../components/ConfirmSheet';
import { EnergyCard } from '../../components/EnergyCard';
import { LineChart } from '../../components/LineChart';
import { Button, C, Card, CardTitle, Chips, Field, GRADIENT_COOL, Hero, Muted, Rating, Stat, num, s } from '../../components/ui';
import { showAlert } from '../../lib/alert';
import { bmi } from '../../lib/calories';
import { fmt } from '../../lib/progression';
import { movingAverage, weeklyRate } from '../../lib/stats';
import { today, useStore, type Measurement } from '../../lib/store';

type MetricKey = 'weightKg' | 'bodyFatPct' | 'waistCm' | 'chestCm' | 'armCm' | 'thighCm' | 'hipCm' | 'neckCm' | 'restingHr';
const METRICS: { key: MetricKey; label: string; unit: string }[] = [
  { key: 'weightKg', label: 'Gewicht', unit: 'kg' },
  { key: 'bodyFatPct', label: 'Körperfett', unit: '%' },
  { key: 'waistCm', label: 'Bauch', unit: 'cm' },
  { key: 'chestCm', label: 'Brust', unit: 'cm' },
  { key: 'armCm', label: 'Oberarm', unit: 'cm' },
  { key: 'thighCm', label: 'Oberschenkel', unit: 'cm' },
  { key: 'hipCm', label: 'Hüfte', unit: 'cm' },
  { key: 'neckCm', label: 'Hals', unit: 'cm' },
  { key: 'restingHr', label: 'Ruhepuls', unit: 'bpm' },
];

const round1 = (v: number) => Math.round(v * 10) / 10;

export default function KoerperScreen() {
  const { profile, measurements, addMeasurement, deleteMeasurement, checkins, upsertCheckin } = useStore();
  const [form, setForm] = useState<Partial<Record<MetricKey, string>>>({});
  const [more, setMore] = useState(false);
  const [showFat, setShowFat] = useState(false);
  const [metric, setMetric] = useState<MetricKey>('weightKg');
  const [pending, setPending] = useState<Omit<Measurement, 'id'> | null>(null);

  const latest = measurements[measurements.length - 1];
  // Letzter gespeicherter Wert je Maß – wird als Vorschlag angezeigt und von der Körperfett-Schätzung genutzt
  const lastOf = (k: MetricKey) => [...measurements].reverse().find((m) => m[k] != null)?.[k] as number | undefined;
  const weights = measurements.map((m) => ({ date: m.date, value: m.weightKg }));
  const avg = movingAverage(weights, 7);
  const avgNow = avg[avg.length - 1]?.value;
  const rate = weeklyRate(weights, 28);
  const ratePct = rate != null && avgNow ? (rate / avgNow) * 100 : null;

  const todayKey = today();
  const saved = checkins.find((c) => c.date === todayKey) ?? { date: todayKey };
  // Tagesform wird erst nach Bestätigung gespeichert
  const [ciDraft, setCiDraft] = useState<Partial<typeof saved>>({});
  const [confirmCi, setConfirmCi] = useState(false);
  const ci = { ...saved, ...ciDraft };
  const ciChanged = Object.keys(ciDraft).some((k) => (ciDraft as Record<string, unknown>)[k] !== (saved as unknown as Record<string, unknown>)[k]);
  const ciRows = [
    ciDraft.sleepH !== undefined && { label: 'Schlaf', value: `${ci.sleepH} h` },
    ciDraft.energy !== undefined && { label: 'Energie', value: `${ci.energy} von 5` },
    ciDraft.soreness !== undefined && { label: 'Muskelkater', value: `${ci.soreness} von 5` },
    ciDraft.stress !== undefined && { label: 'Stress', value: `${ci.stress} von 5` },
    'steps' in ciDraft && { label: 'Schritte', value: ci.steps ? ci.steps.toLocaleString('de-DE') : 'keine' },
  ].filter(Boolean) as { label: string; value: string }[];
  const readiness =
    ci.energy && ci.soreness && ci.sleepH
      ? Math.round(((ci.energy + (6 - ci.soreness) + (ci.stress ? 6 - ci.stress : 3) + Math.min(5, Math.max(1, ci.sleepH - 3))) / 20) * 100)
      : null;

  const save = () => {
    // Ohne neues Gewicht (z. B. nur Körperfett oder Maße) gilt das letzte Gewicht weiter
    const w = num(form.weightKg ?? '') || (Object.entries(form).some(([k, v]) => k !== 'weightKg' && v && num(v) > 0) ? (latest?.weightKg ?? 0) : 0);
    if (w < 25 || w > 350) {
      showAlert('Gewicht prüfen', 'Bitte ein gültiges Körpergewicht in kg eingeben.');
      return;
    }
    const m: Omit<Measurement, 'id'> = { date: new Date().toISOString(), weightKg: w };
    for (const { key } of METRICS) {
      if (key === 'weightKg') continue;
      const v = form[key];
      if (v && num(v) > 0) (m as unknown as Record<string, number>)[key] = num(v);
    }
    setPending(m);
  };

  const confirmSave = () => {
    if (!pending) return;
    addMeasurement(pending);
    setPending(null);
    setForm({});
  };

  const pendingRows = pending
    ? METRICS.filter(({ key }) => pending[key] != null).map(({ key, label, unit }) => ({
        label: key === 'weightKg' && !num(form.weightKg ?? '') ? `${label} (letzter Wert)` : label,
        value: `${fmt(pending[key] as number)} ${unit}`,
      }))
    : [];

  const metaOf = METRICS.find((x) => x.key === metric)!;
  const series = measurements.filter((m) => m[metric] != null).map((m) => ({ x: new Date(m.date).getTime(), y: m[metric] as number }));
  const trend = metric === 'weightKg' && avg.length > 2 ? avg.map((a) => ({ x: new Date(a.date).getTime(), y: a.value })) : undefined;
  const firstVal = series[0]?.y;
  const lastVal = series[series.length - 1]?.y;

  const sleepPts = checkins.filter((c) => c.sleepH != null).slice(-21).map((c) => ({ x: new Date(c.date).getTime(), y: c.sleepH! }));

  const rateText = () => {
    if (rate == null || ratePct == null) return 'Ab 3 Messungen in 4 Wochen zeige ich dein Tempo.';
    const abs = Math.abs(ratePct);
    if (abs < 0.15) return 'Stabil – du bist etwa bei deinem Erhaltungsbedarf.';
    if (rate < 0) return abs > 1 ? 'Schneller Abbau (> 1 %/Woche) – Muskelverlust wird wahrscheinlicher.' : 'Gutes Diät-Tempo (0,5–1 %/Woche ist ideal).';
    return abs > 0.5 ? 'Schneller Aufbau – ein Teil davon ist wahrscheinlich Fett.' : 'Moderater Aufbau – gut für Muskelzuwachs.';
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={s.screen} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <ConfirmSheet
          visible={!!pending}
          title="Körperwerte speichern?"
          icon="body"
          color={C.accent}
          rows={pendingRows}
          note={`Eintrag für ${new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}`}
          onConfirm={confirmSave}
          onCancel={() => setPending(null)}
        />
        <Hero colors={GRADIENT_COOL}>
          <Text style={[s.heroText, { color: '#FFFFFFCC' }]}>AKTUELLES GEWICHT</Text>
          <View style={[s.row, { alignItems: 'flex-end' }]}>
            <Text style={{ color: '#fff', fontSize: 40, fontWeight: '800' }}>{latest ? fmt(latest.weightKg) : '–'}</Text>
            <Text style={{ color: '#FFFFFFCC', fontSize: 16, fontWeight: '700', marginBottom: 8 }}>kg</Text>
            {avgNow && measurements.length > 2 ? (
              <Text style={{ color: '#FFFFFFCC', fontSize: 13, fontWeight: '600', marginBottom: 9, marginLeft: 8 }}>Ø 7 Tage {fmt(round1(avgNow))}</Text>
            ) : null}
          </View>
          <View style={[s.row, { gap: 8 }]}>
            {rate != null && (
              <View style={{ backgroundColor: '#FFFFFF26', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, flexDirection: 'row', gap: 4, alignItems: 'center' }}>
                <Ionicons name={rate < -0.05 ? 'trending-down' : rate > 0.05 ? 'trending-up' : 'remove'} size={14} color="#fff" />
                <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13 }}>
                  {rate > 0 ? '+' : ''}
                  {fmt(Math.round(rate * 100) / 100)} kg/Woche
                </Text>
              </View>
            )}
          </View>
          <Text style={{ color: '#FFFFFFDD', fontSize: 13 }}>{rateText()}</Text>
        </Hero>

        <EnergyCard />

        <Card>
          <CardTitle
            icon="sunny"
            title="Tagesform heute"
            color={C.warn}
            action={readiness != null ? <Text style={{ color: readiness >= 65 ? C.accent : readiness >= 45 ? C.warn : C.danger, fontWeight: '800' }}>{readiness} %</Text> : null}
          />
          <Text style={s.label}>Schlaf letzte Nacht</Text>
          <Chips
            options={[5, 6, 7, 8, 9, 10].map((h) => ({ value: h, label: h === 5 ? '≤5 h' : h === 10 ? '10+ h' : `${h} h` }))}
            value={ci.sleepH ?? null}
            onChange={(v) => setCiDraft((d) => ({ ...d, sleepH: v }))}
            color={C.purple}
          />
          <Text style={s.label}>Energie</Text>
          <Rating value={ci.energy} onChange={(v) => setCiDraft((d) => ({ ...d, energy: v }))} labels={['platt', 'top fit']} />
          <Text style={s.label}>Muskelkater</Text>
          <Rating value={ci.soreness} onChange={(v) => setCiDraft((d) => ({ ...d, soreness: v }))} color={C.danger} labels={['keiner', 'stark']} />
          <Text style={s.label}>Stress</Text>
          <Rating value={ci.stress} onChange={(v) => setCiDraft((d) => ({ ...d, stress: v }))} color={C.warn} labels={['entspannt', 'sehr hoch']} />
          <Field
            label="Schritte heute"
            defaultValue={ci.steps ? String(ci.steps) : ''}
            keyboardType="number-pad"
            placeholder="optional"
            onChangeText={(txt) => setCiDraft((d) => ({ ...d, steps: Math.round(num(txt)) || undefined }))}
          />
          {readiness != null && (
            <Muted style={{ fontSize: 13 }}>
              {readiness >= 65
                ? 'Gute Voraussetzungen – heute darfst du auf Rekorde gehen.'
                : readiness >= 45
                  ? 'Mittlere Tagesform – trainiere wie geplant, aber mit etwas mehr RIR.'
                  : 'Eher schwacher Tag – weniger Sätze oder ein Gang zurück sind heute klug.'}
            </Muted>
          )}
          {ciChanged && <Button title="Tagesform speichern" icon="save-outline" onPress={() => setConfirmCi(true)} />}
          <ConfirmSheet
            visible={confirmCi}
            title="Tagesform speichern?"
            icon="sunny"
            color={C.warn}
            rows={ciRows}
            note={`Für heute, ${new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}`}
            onConfirm={() => {
              upsertCheckin({ ...ciDraft, date: todayKey });
              setCiDraft({});
              setConfirmCi(false);
            }}
            onCancel={() => setConfirmCi(false)}
          />
        </Card>

        <Card>
          <CardTitle icon="create" title="Neue Messung" color={C.accent} />
          <View style={[s.row, { flexWrap: 'wrap' }]}>
            {METRICS.filter((m, k) => more || k < 3).map((m) => (
              <View key={m.key} style={{ flexBasis: '30%', flexGrow: 1 }}>
                <Field
                  label={m.label}
                  suffix={m.unit}
                  value={form[m.key] ?? ''}
                  onChangeText={(t) => setForm((f) => ({ ...f, [m.key]: t }))}
                  keyboardType="decimal-pad"
                  placeholder={lastOf(m.key) != null ? fmt(lastOf(m.key)!) : 'opt.'}
                />
              </View>
            ))}
          </View>
          <Pressable onPress={() => setMore(!more)} style={s.row}>
            <Ionicons name={more ? 'remove-circle-outline' : 'add-circle-outline'} size={18} color={C.blue} />
            <Text style={{ color: C.blue, fontWeight: '600' }}>{more ? 'Weniger Felder' : 'Mehr Maße (Brust, Arm, Bein, Hüfte, Hals, Ruhepuls)'}</Text>
          </Pressable>
          <Pressable onPress={() => setShowFat(!showFat)} style={[s.row, { backgroundColor: C.pink + '1A', borderRadius: 12, padding: 10 }]}>
            <Ionicons name="body" size={18} color={C.pink} />
            <Text style={{ color: C.pink, fontWeight: '700', flex: 1 }}>Körperfett schätzen (ohne Waage)</Text>
            <Ionicons name={showFat ? 'chevron-up' : 'chevron-down'} size={18} color={C.pink} />
          </Pressable>
          {showFat && (
            <BodyFatEstimator
              weight={num(form.weightKg ?? '') || latest?.weightKg}
              values={{ neckCm: form.neckCm, waistCm: form.waistCm, hipCm: form.hipCm }}
              lastValues={{ neckCm: lastOf('neckCm'), waistCm: lastOf('waistCm'), hipCm: lastOf('hipCm') }}
              onChange={(k, v) => setForm((f) => ({ ...f, [k]: v }))}
              onUse={(pct) => {
                setForm((f) => ({ ...f, bodyFatPct: fmt(pct) }));
                setShowFat(false);
              }}
            />
          )}
          <Muted style={{ fontSize: 12 }}>
            Grau = dein letzter Wert. Was du hier speicherst, nutzen Kalorienrechner, Kraftstandards und Fortschritt automatisch. Tipp: Morgens nach dem Aufstehen
            wiegen.
          </Muted>
          <Button title="Speichern" icon="save-outline" onPress={save} />
        </Card>

        <Card>
          <CardTitle
            icon="analytics"
            title="Verlauf"
            color={C.blue}
            action={
              firstVal != null && lastVal != null && series.length > 1 ? (
                <Text style={{ color: lastVal - firstVal <= 0 ? C.accent : C.blue, fontWeight: '700' }}>
                  {lastVal - firstVal > 0 ? '+' : ''}
                  {fmt(round1(lastVal - firstVal))} {metaOf.unit}
                </Text>
              ) : null
            }
          />
          <Chips options={METRICS.map((m) => ({ value: m.key, label: m.label }))} value={metric} onChange={setMetric} color={C.blue} />
          <LineChart points={series} trend={trend} unit={metaOf.unit} color={C.blue} />
          {trend && <Muted style={{ fontSize: 12 }}>Linie = 7-Tage-Durchschnitt, Punkte = einzelne Messungen.</Muted>}
          {latest && (
            <Muted style={{ fontSize: 13 }}>BMI {fmt(round1(bmi(latest.weightKg, profile.heightCm)))} · bei viel Muskelmasse nur bedingt aussagekräftig</Muted>
          )}
          {[...measurements]
            .reverse()
            .slice(0, 8)
            .map((m) => (
              <Pressable
                key={m.id}
                onLongPress={() =>
                  showAlert('Messung löschen?', new Date(m.date).toLocaleDateString('de-DE'), [
                    { text: 'Abbrechen', style: 'cancel' },
                    { text: 'Löschen', style: 'destructive', onPress: () => deleteMeasurement(m.id) },
                  ])
                }
                style={[s.row, { justifyContent: 'space-between', paddingVertical: 4 }]}
              >
                <Muted>{new Date(m.date).toLocaleDateString('de-DE')}</Muted>
                <Text style={[s.text, { flexShrink: 1, textAlign: 'right' }]}>
                  {METRICS.filter((x) => m[x.key] != null)
                    .map((x) => `${fmt(m[x.key] as number)} ${x.unit}`)
                    .join(' · ')}
                </Text>
              </Pressable>
            ))}
          {measurements.length > 0 && <Muted style={{ fontSize: 12 }}>Lange drücken, um eine Messung zu löschen.</Muted>}
        </Card>

        <Card>
          <CardTitle icon="moon" title="Schlaf (letzte 3 Wochen)" color={C.purple} />
          <LineChart points={sleepPts} unit="h" color={C.purple} height={130} />
          <Muted style={{ fontSize: 12 }}>7–9 Stunden Schlaf unterstützen Regeneration und Kraftleistung.</Muted>
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
