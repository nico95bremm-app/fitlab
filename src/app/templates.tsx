import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Button, C, Card, CardTitle, Chips, Muted, s } from '../components/ui';
import { PLAN_LIBRARY, type ProgramTemplate } from '../data/exercises';
import { showAlert } from '../lib/alert';
import { useStore } from '../lib/store';

const DAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const LEVEL_COLOR: Record<ProgramTemplate['level'], string> = { Einsteiger: C.accent, Fortgeschritten: C.warn, Alle: C.blue };

export default function ProgramsScreen() {
  const { exercises, addPlans, startProgram, activeProgram } = useStore();
  const exName = (id: string) => exercises.find((e) => e.id === id)?.name ?? id;
  const [days, setDays] = useState<number>(0);
  const [equip, setEquip] = useState<ProgramTemplate['equipment'] | 'Alle'>('Alle');
  const [level, setLevel] = useState<'Alle' | 'Einsteiger' | 'Fortgeschritten'>('Alle');
  const [open, setOpen] = useState<string | null>(null);
  const list = PLAN_LIBRARY.filter(
    (p) =>
      (!days || p.perWeek === days) &&
      (equip === 'Alle' || p.equipment === equip) &&
      (level === 'Alle' || p.level === level || p.level === 'Alle'),
  );

  const begin = (p: ProgramTemplate) => {
    const go = () => {
      startProgram({ name: p.name, weeks: p.weeks, perWeek: p.perWeek, plans: p.plans, schedule: p.schedule });
      router.back();
    };
    if (activeProgram) {
      showAlert('Programm wechseln?', `„${activeProgram.name}“ wird beendet. Deine Einheiten bleiben erhalten.`, [
        { text: 'Abbrechen', style: 'cancel' },
        { text: 'Wechseln', onPress: go },
      ]);
    } else go();
  };

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content}>
      <Muted>
        Fertige Programme nach aktuellem Wissensstand. „Starten“ legt die Pläne an und zeigt dir auf der Startseite Woche, Fortschritt und den
        nächsten Trainingstag. Alles bleibt frei anpassbar.
      </Muted>
      <Card>
        <Text style={s.label}>Tage pro Woche</Text>
        <Chips options={[0, 2, 3, 4, 5, 6].map((n) => ({ value: n, label: n ? `${n}×` : 'Alle' }))} value={days} onChange={setDays} />
        <Text style={s.label}>Geräte</Text>
        <Chips
          options={(['Alle', 'Maschinen', 'Freihantel', 'Kurzhanteln', 'Gemischt'] as const).map((v) => ({ value: v, label: v }))}
          value={equip}
          onChange={setEquip}
          color={C.blue}
        />
        <Text style={s.label}>Erfahrung</Text>
        <Chips
          options={(['Alle', 'Einsteiger', 'Fortgeschritten'] as const).map((v) => ({ value: v, label: v }))}
          value={level}
          onChange={setLevel}
          color={C.warn}
        />
        <Muted style={{ fontSize: 13 }}>
          {list.length} von {PLAN_LIBRARY.length} Programmen
        </Muted>
      </Card>
      {list.length === 0 && <Muted>Kein Programm passt zu allen Filtern. Lockere einen Filter oder stell dir einen eigenen Plan zusammen.</Muted>}
      {list.map((p) => {
        const running = activeProgram?.name === p.name;
        const expanded = open === p.name;
        return (
          <Card key={p.name} style={running ? { borderColor: C.accent } : undefined}>
            <CardTitle icon="albums" title={p.name} color={LEVEL_COLOR[p.level]} />
            <View style={[s.row, { gap: 6, flexWrap: 'wrap' }]}>
              {[p.level === 'Alle' ? 'Für alle' : p.level, p.equipment, `${p.perWeek}× pro Woche`, `${p.weeks} Wochen`].map((t) => (
                <View key={t} style={{ backgroundColor: C.cardAlt, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 }}>
                  <Text style={{ color: C.text, fontSize: 12, fontWeight: '700' }}>{t}</Text>
                </View>
              ))}
            </View>
            <Muted>{p.description}</Muted>
            <View style={{ flexDirection: 'row', gap: 4 }}>
              {p.schedule.map((d, i) => (
                <View key={i} style={{ flex: 1, alignItems: 'center', gap: 3 }}>
                  <Text style={{ color: C.muted, fontSize: 11, fontWeight: '700' }}>{DAYS[i]}</Text>
                  <View
                    style={{
                      width: '100%',
                      height: 30,
                      borderRadius: 8,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: d ? `${LEVEL_COLOR[p.level]}26` : C.cardAlt,
                    }}
                  >
                    <Text style={{ color: d ? LEVEL_COLOR[p.level] : C.muted, fontSize: 10, fontWeight: '800' }} numberOfLines={1}>
                      {d || '·'}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
            {expanded ? (
              <>
                {p.plans.map((pl) => (
                  <View key={pl.id} style={{ backgroundColor: C.cardAlt, borderRadius: 12, padding: 10, gap: 2 }}>
                    <Text style={[s.text, { fontWeight: '700' }]}>{pl.name}</Text>
                    <Muted style={{ fontSize: 13 }}>
                      {pl.exerciseIds.map((id, i) => `${exName(id)}${pl.links?.includes(i) ? ' ⇄' : ''}`).join(' · ')}
                    </Muted>
                  </View>
                ))}
                <Muted style={{ fontSize: 12 }}>⇄ = Supersatz mit der folgenden Übung</Muted>
              </>
            ) : null}
            <Pressable onPress={() => setOpen(expanded ? null : p.name)}>
              <Text style={{ color: C.blue, fontWeight: '600' }}>
                {expanded ? 'Übungen ausblenden' : `${p.plans.length} Pläne · Übungen anzeigen`}
              </Text>
            </Pressable>
            <View style={s.row}>
              <Button title={running ? 'Läuft gerade' : 'Programm starten'} icon="play" small style={{ flex: 1 }} onPress={() => !running && begin(p)} />
              <Pressable
                onPress={() => {
                  addPlans(p.plans);
                  showAlert('Übernommen', `${p.plans.length} Pläne wurden hinzugefügt.`);
                }}
                style={{ paddingHorizontal: 12, paddingVertical: 10 }}
              >
                <Text style={{ color: C.blue, fontWeight: '700' }}>Nur Pläne</Text>
              </Pressable>
            </View>
          </Card>
        );
      })}
    </ScrollView>
  );
}
