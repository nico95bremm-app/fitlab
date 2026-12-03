import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  BULK_SURPLUS,
  CARDIO_TYPES,
  CUT_RATES,
  GOAL_LABEL,
  PAL_OPTIONS,
  TRAINING_INTENSITY,
  ageFromBirthYear,
  energyExpenditurePlus,
  goalCalories,
  macrosFor,
  microsFor,
  type Goal,
} from '../lib/calories';
import { fmt } from '../lib/progression';
import { useStore, type Profile } from '../lib/store';
import { ConfirmSheet } from './ConfirmSheet';
import { Button, C, Card, CardTitle, Chips, Field, Muted, num, s } from './ui';

const GOALS: { goal: Goal; icon: 'trending-down' | 'remove' | 'trending-up'; color: string }[] = [
  { goal: 'cut', icon: 'trending-down', color: C.warn },
  { goal: 'maintain', icon: 'remove', color: C.accent },
  { goal: 'bulk', icon: 'trending-up', color: C.blue },
];
const MACRO_COLOR = { protein: '#F2665C', fat: '#F5B84C', carbs: '#5AA9FF' };
const kcalStr = (n: number) => n.toLocaleString('de-DE');

// Beschriftung für das Bestätigungs-Popup
const PROFILE_LABELS: Partial<Record<keyof Profile, { label: string; show: (v: never) => string }>> = {
  sex: { label: 'Geschlecht', show: (v: string) => (v === 'w' ? 'Frau' : 'Mann') },
  goal: { label: 'Ziel', show: (v: Goal) => GOAL_LABEL[v] },
  cutRate: { label: 'Abnehm-Tempo', show: (v: number) => `${fmt(v)} % pro Woche` },
  bulkSurplus: { label: 'Überschuss', show: (v: number) => `+${v} kcal/Tag` },
  stepsPerDay: { label: 'Schritte pro Tag', show: (v?: number) => (v ? kcalStr(v) : 'keine Angabe') },
  trainingMet: { label: 'Trainingsintensität', show: (v: number) => TRAINING_INTENSITY.find((x) => x.value === v)?.label ?? String(v) },
  cardioMinutes: { label: 'Ausdauer pro Woche', show: (v: number) => (v ? `${v} min` : 'keine') },
  cardioMet: { label: 'Ausdauer-Art', show: (v: number) => CARDIO_TYPES.find((x) => x.value === v)?.label ?? String(v) },
  birthYear: { label: 'Geburtsjahr', show: (v: number) => String(v) },
  heightCm: { label: 'Größe', show: (v: number) => `${fmt(v)} cm` },
  pal: { label: 'Alltagsaktivität', show: (v: number) => PAL_OPTIONS.find((x) => x.value === v)?.label ?? String(v) },
  sessionsPerWeek: { label: 'Krafttraining', show: (v: number) => `${v}× pro Woche` },
  sessionMinutes: { label: 'Trainingsdauer', show: (v: number) => `${v} min` },
};

function Toggle({ open, onPress, label, color = C.blue }: { open: boolean; onPress: () => void; label: string; color?: string }) {
  return (
    <Pressable onPress={onPress} style={[s.row, { justifyContent: 'space-between', paddingVertical: 4 }]}>
      <Text style={{ color, fontWeight: '700' }}>{label}</Text>
      <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={color} />
    </Pressable>
  );
}

function Row({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <View style={[s.row, { justifyContent: 'space-between' }]}>
      <Text style={[s.muted, { flexShrink: 1 }]}>
        {label}
        {hint ? <Text style={{ fontSize: 12 }}> ({hint})</Text> : null}
      </Text>
      <Text style={[s.text, { fontWeight: '600' }]}>{value}</Text>
    </View>
  );
}

/** Kalorienumsatz, Ziele (Abnehmen/Halten/Aufbau) und Nährstoffempfehlung. */
export function EnergyCard() {
  const { profile: storedProfile, setProfile: saveProfile, measurements, checkins } = useStore();
  // Änderungen werden sofort im Rechner angezeigt, aber erst nach Bestätigung gespeichert
  const [draft, setDraft] = useState<Partial<Profile>>({});
  const [confirm, setConfirm] = useState(false);
  const setProfile = (p: Partial<Profile>) => setDraft((d) => ({ ...d, ...p }));
  const changedKeys = (Object.keys(draft) as (keyof Profile)[]).filter((k) => draft[k] !== storedProfile[k]);
  const rawProfile = { ...storedProfile, ...draft };
  const profile = { ...rawProfile, goal: (['cut', 'maintain', 'bulk'] as Goal[]).includes(rawProfile.goal) ? rawProfile.goal : 'maintain' };
  const [showMicros, setShowMicros] = useState(false);
  const [showPrecise, setShowPrecise] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  const saveUi = (
    <>
        {changedKeys.length > 0 && <Button title="Änderungen speichern" icon="save-outline" onPress={() => setConfirm(true)} />}
        <ConfirmSheet
          visible={confirm}
          title="Angaben speichern?"
          icon="flame"
          color={C.accent}
          rows={changedKeys.map((k) => {
            const l = PROFILE_LABELS[k];
            return { label: l?.label ?? k, value: l ? (l.show as (v: unknown) => string)(draft[k]) : String(draft[k]) };
          })}
          note="Damit rechnet FitLab ab jetzt deinen Kalorienbedarf."
          onConfirm={() => {
            saveProfile(Object.fromEntries(changedKeys.map((k) => [k, draft[k]])) as Partial<Profile>);
            setDraft({});
            setConfirm(false);
          }}
          onCancel={() => setConfirm(false)}
        />
    </>
  );

  const latest = measurements[measurements.length - 1];
  const measuredFat = [...measurements].reverse().find((m) => m.bodyFatPct != null)?.bodyFatPct;
  const bodyFat = measuredFat ?? profile.bodyFatPct;
  // Schritte: Ø der letzten 14 Tage aus der Tagesform (ab 3 Einträgen), sonst Profilangabe
  const cutoff = new Date(Date.now() - 14 * 86400000).toISOString().slice(0, 10);
  const stepLogs = checkins.filter((c) => c.steps && c.date >= cutoff).map((c) => c.steps as number);
  const stepsAvg = stepLogs.length >= 3 ? Math.round(stepLogs.reduce((a, b) => a + b, 0) / stepLogs.length) : undefined;
  const steps = stepsAvg ?? profile.stepsPerDay;

  if (!latest) {
    return (
      <Card>
        <CardTitle icon="flame" title="Kalorien & Nährstoffe" color={C.danger} />
        <Chips
          options={[
            { value: 'm' as const, label: 'Mann' },
            { value: 'w' as const, label: 'Frau' },
          ]}
          value={profile.sex}
          onChange={(v) => setProfile({ sex: v })}
          color={C.blue}
        />
        {saveUi}
        <Muted>Trag unten dein aktuelles Gewicht ein, dann berechne ich Umsatz, Kalorienziele und Nährstoffe.</Muted>
      </Card>
    );
  }

  const w = latest.weightKg;
  const e = energyExpenditurePlus({
    sex: profile.sex,
    weightKg: w,
    heightCm: profile.heightCm,
    ageYears: ageFromBirthYear(profile.birthYear),
    bodyFatPct: bodyFat,
    pal: profile.pal,
    sessionsPerWeek: profile.sessionsPerWeek,
    sessionMinutes: profile.sessionMinutes,
    steps,
    trainingMet: profile.trainingMet,
    cardioMinutesPerWeek: profile.cardioMinutes,
    cardioMet: profile.cardioMet,
  });
  const goals = Object.fromEntries(
    GOALS.map(({ goal }) => [goal, goalCalories(e.tdee, goal, w, profile.cutRate, profile.bulkSurplus, e.bmr)]),
  ) as Record<Goal, ReturnType<typeof goalCalories>>;
  const g = goals[profile.goal];
  const trainMinPerDay = (profile.sessionsPerWeek * profile.sessionMinutes + profile.cardioMinutes) / 7;
  const mac = macrosFor(g.kcal, profile.goal, w, profile.heightCm, trainMinPerDay);
  const pct = (gram: number, kcalPerG: number) => Math.round(((gram * kcalPerG) / g.kcal) * 100);
  const precisionLabel = ['Grundschätzung', 'Gut', 'Genau', 'Sehr genau'][e.precision];
  const goalColor = GOALS.find((x) => x.goal === profile.goal)!.color;

  return (
    <Card>
      <CardTitle
        icon="flame"
        title="Kalorien & Nährstoffe"
        color={C.danger}
        action={
          <View style={{ backgroundColor: C.cardAlt, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, flexDirection: 'row', gap: 4, alignItems: 'center' }}>
            {[0, 1, 2].map((k) => (
              <View key={k} style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: k < e.precision ? C.accent : C.border }} />
            ))}
            <Text style={{ color: C.muted, fontSize: 11, fontWeight: '700', marginLeft: 2 }}>{precisionLabel}</Text>
          </View>
        }
      />

      <Chips
        options={[
          { value: 'm' as const, label: 'Mann' },
          { value: 'w' as const, label: 'Frau' },
        ]}
        value={profile.sex}
        onChange={(v) => setProfile({ sex: v })}
        color={C.blue}
      />

      <View style={{ alignItems: 'center', gap: 2, paddingVertical: 4 }}>
        <Text style={s.label}>Dein Gesamtumsatz</Text>
        <Text style={{ color: C.text, fontSize: 38, fontWeight: '800', letterSpacing: -0.5 }}>
          {kcalStr(e.tdee)}
          <Text style={{ color: C.muted, fontSize: 15, fontWeight: '700' }}> kcal/Tag</Text>
        </Text>
      </View>
      <View style={{ gap: 4, backgroundColor: C.cardAlt, borderRadius: 14, padding: 12 }}>
        <Row label="Grundumsatz" value={`${kcalStr(e.bmr)} kcal`} hint={e.bmrMethod} />
        <Row label={e.everydayMethod === 'Schritte' ? `inkl. Alltag (${kcalStr(steps!)} Schritte)` : `inkl. Alltag (PAL ${fmt(profile.pal)})`} value={`${kcalStr(e.everyday)} kcal`} />
        <Row label="+ Krafttraining (Ø/Tag)" value={`${e.trainingPerDay} kcal`} hint={`${profile.sessionsPerWeek}× ${profile.sessionMinutes} min`} />
        {e.cardioPerDay > 0 && <Row label="+ Ausdauer (Ø/Tag)" value={`${e.cardioPerDay} kcal`} hint={`${profile.cardioMinutes} min/Woche`} />}
      </View>

      <Text style={s.label}>Dein Ziel</Text>
      <View style={[s.row, { alignItems: 'stretch' }]}>
        {GOALS.map(({ goal, icon, color }) => {
          const on = profile.goal === goal;
          return (
            <Pressable
              key={goal}
              onPress={() => setProfile({ goal })}
              style={{
                flex: 1,
                borderRadius: 14,
                padding: 10,
                gap: 2,
                alignItems: 'center',
                borderWidth: 1.5,
                borderColor: on ? color : C.border,
                backgroundColor: on ? `${color}22` : C.cardAlt,
              }}
            >
              <Ionicons name={icon} size={18} color={color} />
              <Text style={{ color: on ? color : C.text, fontWeight: '800', fontSize: 17 }}>{kcalStr(goals[goal].kcal)}</Text>
              <Text style={{ color: C.muted, fontSize: 11, fontWeight: '700' }}>{GOAL_LABEL[goal].toUpperCase()}</Text>
            </Pressable>
          );
        })}
      </View>
      {profile.goal === 'cut' && (
        <>
          <Text style={s.label}>Tempo (pro Woche)</Text>
          <Chips options={CUT_RATES.map((r) => ({ value: r, label: `${fmt(r)} %` }))} value={profile.cutRate} onChange={(v) => setProfile({ cutRate: v })} color={C.warn} />
        </>
      )}
      {profile.goal === 'bulk' && (
        <>
          <Text style={s.label}>Überschuss pro Tag</Text>
          <Chips
            options={BULK_SURPLUS.map((r) => ({ value: r, label: r === 150 ? '+150 (sauber)' : r === 250 ? '+250 (normal)' : '+400 (zügig)' }))}
            value={profile.bulkSurplus}
            onChange={(v) => setProfile({ bulkSurplus: v })}
            color={C.blue}
          />
        </>
      )}
      <Muted style={{ fontSize: 13 }}>
        {profile.goal === 'maintain'
          ? 'Gewicht halten – ideal für Rekomposition: mit hartem Training und viel Eiweiß Fett ab- und Muskeln aufbauen.'
          : profile.goal === 'cut'
            ? `${kcalStr(-g.delta)} kcal Defizit ≈ ${fmt(Math.round(-g.weeklyKg * 100) / 100)} kg weniger pro Woche. 0,5–1 % pro Woche schützt die Muskeln am besten.`
            : `Ca. ${fmt(Math.round(g.weeklyKg * 4.3 * 10) / 10)} kg Zunahme pro Monat. Fortgeschrittene eher +150, Einsteiger vertragen mehr.`}
      </Muted>
      {g.belowBmr && (
        <Text style={{ color: C.danger, fontSize: 13, fontWeight: '600' }}>Achtung: liegt unter deinem Grundumsatz. Lieber ein langsameres Tempo wählen.</Text>
      )}

      <View style={{ gap: 10, backgroundColor: C.cardAlt, borderRadius: 14, padding: 12 }}>
        <View style={[s.row, { justifyContent: 'space-between' }]}>
          <Text style={[s.text, { fontWeight: '800' }]}>Makronährstoffe</Text>
          <Text style={{ color: goalColor, fontWeight: '800' }}>{kcalStr(g.kcal)} kcal</Text>
        </View>
        <View style={{ flexDirection: 'row', height: 12, borderRadius: 6, overflow: 'hidden' }}>
          <View style={{ flex: pct(mac.proteinG, 4), backgroundColor: MACRO_COLOR.protein }} />
          <View style={{ flex: pct(mac.fatG, 9), backgroundColor: MACRO_COLOR.fat }} />
          <View style={{ flex: Math.max(1, pct(mac.carbsG, 4)), backgroundColor: MACRO_COLOR.carbs }} />
        </View>
        <View style={s.row}>
          {[
            { label: 'Eiweiß', g: mac.proteinG, c: MACRO_COLOR.protein, sub: `${fmt(Math.round((mac.proteinG / w) * 10) / 10)} g/kg · ${pct(mac.proteinG, 4)} %` },
            { label: 'Fett', g: mac.fatG, c: MACRO_COLOR.fat, sub: `${pct(mac.fatG, 9)} %` },
            { label: 'Kohlenh.', g: mac.carbsG, c: MACRO_COLOR.carbs, sub: `${pct(mac.carbsG, 4)} %` },
          ].map((x) => (
            <View key={x.label} style={{ flex: 1, gap: 1 }}>
              <View style={[s.row, { gap: 5 }]}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: x.c }} />
                <Text style={{ color: C.muted, fontSize: 11, fontWeight: '700' }} numberOfLines={1}>
                  {x.label.toUpperCase()}
                </Text>
              </View>
              <Text style={{ color: C.text, fontSize: 20, fontWeight: '800' }}>
                {x.g}
                <Text style={{ fontSize: 13, color: C.muted }}> g</Text>
              </Text>
              <Text style={{ color: C.muted, fontSize: 11 }}>{x.sub}</Text>
            </View>
          ))}
        </View>
        <View style={[s.row, { gap: 16 }]}>
          <Text style={{ color: C.muted, fontSize: 13 }}>
            <Ionicons name="leaf" size={13} color={C.accent} /> Ballaststoffe ≥ {mac.fiberG} g
          </Text>
          <Text style={{ color: C.muted, fontSize: 13 }}>
            <Ionicons name="water" size={13} color={C.accent2} /> Wasser ≈ {fmt(mac.waterL)} l
          </Text>
        </View>
        <Muted style={{ fontSize: 12 }}>
          Eiweiß {fmt(mac.proteinPerKg)} g/kg {profile.goal === 'cut' ? '(in der Diät höher, schützt Muskeln)' : '(reicht für maximalen Muskelaufbau)'}, auf 3–5 Mahlzeiten
          mit je 0,4 g/kg verteilt. Fett mind. 0,6 g/kg für Hormone. Den Rest liefern Kohlenhydrate als Trainingsenergie.
        </Muted>
      </View>

      <Toggle open={showMicros} onPress={() => setShowMicros(!showMicros)} label="Mikronährstoffe (Tagesbedarf)" color={C.accent} />
      {showMicros && (
        <View style={{ gap: 8 }}>
          {microsFor(profile.sex, profile.goal).map((m) => (
            <View key={m.name} style={{ gap: 1, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: C.border }}>
              <View style={[s.row, { justifyContent: 'space-between' }]}>
                <Text style={[s.text, { fontWeight: '700' }]}>{m.name}</Text>
                <Text style={{ color: C.accent, fontWeight: '700' }}>{m.amount}</Text>
              </View>
              <Text style={{ color: C.muted, fontSize: 12 }}>{m.why}</Text>
              <Text style={{ color: C.muted, fontSize: 12 }}>
                <Text style={{ fontWeight: '700' }}>Gut in: </Text>
                {m.sources}
              </Text>
            </View>
          ))}
          <Muted style={{ fontSize: 12 }}>Referenzwerte der DGE für Erwachsene. Mit abwechslungsreicher Kost meist gut erreichbar; Vitamin D im Winter oft nicht.</Muted>
        </View>
      )}

      <Toggle open={showPrecise} onPress={() => setShowPrecise(!showPrecise)} label="Genauer berechnen (optional)" color={C.purple} />
      {showPrecise && (
        <View style={{ gap: 10 }}>
          <Muted style={{ fontSize: 13 }}>Jede Angabe macht die Schätzung genauer. Leer lassen ist okay.</Muted>
          <View style={s.row}>
            <View style={{ flex: 1, minWidth: 90 }}>
              <Text style={s.label}>Körperfett</Text>
              <View style={{ backgroundColor: C.cardAlt, borderRadius: 12, borderWidth: 1, borderColor: C.border, paddingHorizontal: 12, paddingVertical: 10 }}>
                <Text style={{ color: bodyFat != null ? C.text : C.muted, fontSize: 16 }}>{bodyFat != null ? `${fmt(bodyFat)} %` : '–'}</Text>
              </View>
            </View>
            <Field
              label="Schritte pro Tag"
              defaultValue={profile.stepsPerDay ? String(profile.stepsPerDay) : ''}
              placeholder={stepsAvg ? `${kcalStr(stepsAvg)} (Ø Tagesform)` : 'z. B. 8000'}
              editable={!stepsAvg}
              keyboardType="number-pad"
              onChangeText={(txt) => {
                const v = Math.round(num(txt));
                setProfile({ stepsPerDay: v >= 500 ? v : undefined });
              }}
            />
          </View>
          <Muted style={{ fontSize: 12 }}>
            Körperfett kommt aus deiner letzten Messung (unten bei „Neue Messung“, dort auch schätzbar) und ergibt den Grundumsatz über die fettfreie Masse (Katch-McArdle). Schritte ersetzen die grobe Alltags-Schätzung; trägst du sie in der
            Tagesform ein, nehme ich automatisch den 14-Tage-Schnitt.
          </Muted>
          <Text style={s.label}>Wie intensiv trainierst du?</Text>
          <Chips options={TRAINING_INTENSITY.map((x) => ({ value: x.value, label: x.label }))} value={profile.trainingMet} onChange={(v) => setProfile({ trainingMet: v })} color={C.purple} />
          <Muted style={{ fontSize: 12 }}>{TRAINING_INTENSITY.find((x) => x.value === profile.trainingMet)?.hint}</Muted>
          <Text style={s.label}>Ausdauer pro Woche</Text>
          <Chips
            options={[0, 30, 60, 90, 120, 180, 240].map((n) => ({ value: n, label: n === 0 ? 'keine' : `${n} min` }))}
            value={profile.cardioMinutes}
            onChange={(v) => setProfile({ cardioMinutes: v })}
            color={C.purple}
          />
          {profile.cardioMinutes > 0 && (
            <Chips options={CARDIO_TYPES.map((x) => ({ value: x.value, label: x.label }))} value={profile.cardioMet} onChange={(v) => setProfile({ cardioMet: v })} color={C.purple} />
          )}
        </View>
      )}

      <Toggle open={showProfile} onPress={() => setShowProfile(!showProfile)} label="Profil (Alter, Größe, Alltag)" />
      {showProfile && (
        <View style={{ gap: 10 }}>
          <View style={s.row}>
            <Field
              label="Geburtsjahr"
              defaultValue={String(profile.birthYear)}
              keyboardType="number-pad"
              onChangeText={(txt) => {
                const y = Math.round(num(txt));
                if (y > 1920 && y < new Date().getFullYear() - 10) setProfile({ birthYear: y });
              }}
            />
            <Field
              label="Größe"
              suffix="cm"
              defaultValue={String(profile.heightCm)}
              keyboardType="number-pad"
              onChangeText={(txt) => {
                const h = num(txt);
                if (h > 100 && h < 250) setProfile({ heightCm: h });
              }}
            />
          </View>
          <Text style={s.label}>Alltagsaktivität (ohne Sport)</Text>
          <Chips options={PAL_OPTIONS.map((p) => ({ value: p.value, label: p.label }))} value={profile.pal} onChange={(v) => setProfile({ pal: v })} />
          <Muted style={{ fontSize: 13 }}>
            {PAL_OPTIONS.find((p) => p.value === profile.pal)?.hint}
            {steps ? ' · wird gerade durch deine Schritte ersetzt' : ''}
          </Muted>
          <Text style={s.label}>Krafttraining pro Woche</Text>
          <Chips options={[0, 1, 2, 3, 4, 5, 6].map((n) => ({ value: n, label: `${n}×` }))} value={profile.sessionsPerWeek} onChange={(v) => setProfile({ sessionsPerWeek: v })} />
          <Chips options={[45, 60, 75, 90, 120].map((n) => ({ value: n, label: `${n} min` }))} value={profile.sessionMinutes} onChange={(v) => setProfile({ sessionMinutes: v })} />
        </View>
      )}
      {saveUi}
      <Muted style={{ fontSize: 12 }}>
        Formeln sind Schätzungen (±10 %). Bleibt dein 7-Tage-Schnitt bei „Halten“ 2–3 Wochen stabil, kennst du deinen echten Bedarf.
      </Muted>
    </Card>
  );
}
