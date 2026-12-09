import { useState } from 'react';
import { Platform, Pressable, ScrollView, Share, Switch, Text, TextInput, View } from 'react-native';
import { Button, C, Card, CardTitle, Chips, Field, Muted, s } from '../components/ui';
import { showAlert } from '../lib/alert';
import { canKeepScreenOn } from '../lib/keepAwake';
import { buildIcs } from '../lib/reminders';
import { useStore, type BackupData } from '../lib/store';
import { ACCENTS, IS_DARK, saveTheme, THEME, type AccentKey, type ThemeMode } from '../lib/theme';

const DAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

function Toggle({ title, text, value, onChange }: { title: string; text: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={[s.row, { justifyContent: 'space-between' }]}>
      <View style={{ flex: 1 }}>
        <Text style={s.text}>{title}</Text>
        <Muted style={{ fontSize: 13 }}>{text}</Muted>
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: C.accent, false: C.cardAlt }} />
    </View>
  );
}

export default function SettingsScreen() {
  const { profile, setProfile, exportData, importData, resetAll, workouts, measurements, activeProgram } = useStore();

  const changeTheme = (next: { mode?: ThemeMode; accent?: AccentKey }) => {
    if (!saveTheme({ ...THEME, ...next })) showAlert('Nur in der Web-App', 'Die Darstellung lässt sich hier noch nicht ändern.');
  };

  const toggleDay = (d: number) => {
    const days = profile.reminderDays.includes(d) ? profile.reminderDays.filter((x) => x !== d) : [...profile.reminderDays, d].sort();
    setProfile({ reminderDays: days });
  };
  const programDays = activeProgram?.schedule?.map((x, i) => (x ? i : -1)).filter((i) => i >= 0) ?? [];

  const addToCalendar = () => {
    if (!profile.reminderDays.length) {
      showAlert('Keine Tage gewählt', 'Wähle mindestens einen Trainingstag.');
      return;
    }
    const ics = buildIcs(profile.reminderDays, profile.reminderTime);
    if (Platform.OS === 'web') {
      const blob = new Blob([ics], { type: 'text/calendar' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'fitlab-training.ics';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      return;
    }
    Share.share({ title: 'fitlab-training.ics', message: ics });
  };
  const [importText, setImportText] = useState('');

  const doExport = async () => {
    const json = JSON.stringify(exportData(), null, 1);
    const fileName = `fitlab-sicherung-${new Date().toISOString().slice(0, 10)}.json`;
    if (Platform.OS === 'web') {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }
    await Share.share({ title: fileName, message: json });
  };

  const doImport = () => {
    try {
      const data = JSON.parse(importText) as BackupData;
      showAlert(
        'Sicherung einspielen?',
        `${data.workouts?.length ?? 0} Einheiten und ${data.measurements?.length ?? 0} Messungen. Deine aktuellen Daten werden ersetzt.`,
        [
          { text: 'Abbrechen', style: 'cancel' },
          {
            text: 'Einspielen',
            style: 'destructive',
            onPress: () => {
              try {
                importData(data);
                setImportText('');
                showAlert('Fertig', 'Die Sicherung wurde eingespielt.');
              } catch (e) {
                showAlert('Fehler', (e as Error).message);
              }
            },
          },
        ],
      );
    } catch {
      showAlert('Ungültige Daten', 'Bitte füge den kompletten Inhalt einer FitLab-Sicherung ein.');
    }
  };

  const pickFile = () => {
    if (Platform.OS !== 'web') return;
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.onchange = async () => {
      const f = input.files?.[0];
      if (f) setImportText(await f.text());
    };
    input.click();
  };

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <Card>
        <CardTitle icon="person" title="Profil" color={C.accent} />
        <Field label="Dein Name" defaultValue={profile.name} placeholder="für die Begrüßung" onChangeText={(t) => setProfile({ name: t.trim() })} />
      </Card>

      <Card>
        <CardTitle icon="barbell" title="Training" color={C.blue} />
        <View style={[s.row, { justifyContent: 'space-between' }]}>
          <View style={{ flex: 1 }}>
            <Text style={s.text}>Pausentimer</Text>
            <Muted style={{ fontSize: 13 }}>Startet automatisch nach jedem abgehakten Satz.</Muted>
          </View>
          <Switch value={profile.restTimer} onValueChange={(v) => setProfile({ restTimer: v })} trackColor={{ true: C.accent, false: C.cardAlt }} />
        </View>
        <Toggle
          title="Aufwärmsätze vorschlagen"
          text="Bei Grundübungen kommen automatisch 2–3 leichtere Sätze (ca. 40, 60 und 80 % vom Arbeitsgewicht) davor."
          value={profile.autoWarmup}
          onChange={(v) => setProfile({ autoWarmup: v })}
        />
        <Toggle
          title="Große Tasten im Training"
          text="Größere Felder und Haken – leichter zu treffen mit schwitzigen Fingern."
          value={profile.bigButtons}
          onChange={(v) => setProfile({ bigButtons: v })}
        />
        <Toggle
          title="Bildschirm bleibt an"
          text={
            canKeepScreenOn()
              ? 'Während eines laufenden Trainings geht der Bildschirm nicht aus.'
              : 'Während eines laufenden Trainings geht der Bildschirm nicht aus. (Dein Browser unterstützt das leider nicht – am iPhone ab iOS 16.4.)'
          }
          value={profile.keepAwake}
          onChange={(v) => setProfile({ keepAwake: v })}
        />
        <Text style={s.label}>Gewicht deiner Langhantelstange</Text>
        <Chips options={[10, 15, 20].map((n) => ({ value: n, label: `${n} kg` }))} value={profile.barWeight} onChange={(v) => setProfile({ barWeight: v })} />
      </Card>

      <Card>
        <CardTitle icon="notifications" title="Erinnerungen" color={C.warn} />
        <Toggle
          title="An Trainingstage erinnern"
          text="Auf der Startseite steht an diesen Tagen „Heute ist Trainingstag“."
          value={profile.remindersOn}
          onChange={(v) => setProfile({ remindersOn: v })}
        />
        <Text style={s.label}>Trainingstage</Text>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {DAYS.map((d, i) => {
            const on = profile.reminderDays.includes(i);
            return (
              <Pressable
                key={d}
                onPress={() => toggleDay(i)}
                style={{ flex: 1, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.warn : C.cardAlt, borderWidth: 1, borderColor: on ? C.warn : C.border }}
              >
                <Text style={{ color: on ? C.onAccent : C.text, fontWeight: '700' }}>{d}</Text>
              </Pressable>
            );
          })}
        </View>
        {programDays.length > 0 && programDays.join() !== profile.reminderDays.join() && (
          <Pressable onPress={() => setProfile({ reminderDays: programDays })}>
            <Text style={{ color: C.blue, fontWeight: '600' }}>Tage aus deinem Programm übernehmen ({programDays.map((i) => DAYS[i]).join(', ')})</Text>
          </Pressable>
        )}
        <Text style={s.label}>Uhrzeit</Text>
        <Chips
          options={['06:30', '08:00', '12:00', '17:00', '18:00', '19:00', '20:00'].map((v) => ({ value: v, label: v }))}
          value={profile.reminderTime}
          onChange={(v) => setProfile({ reminderTime: v })}
          color={C.warn}
        />
        <Field
          label="Eigene Uhrzeit"
          defaultValue={profile.reminderTime}
          placeholder="z. B. 17:30"
          onChangeText={(v) => /^([01]?\d|2[0-3]):[0-5]\d$/.test(v.trim()) && setProfile({ reminderTime: v.trim().padStart(5, '0') })}
        />
        <View style={{ backgroundColor: C.cardAlt, borderRadius: 12, padding: 12, gap: 8 }}>
          <Text style={[s.text, { fontWeight: '700' }]}>Erinnerung aufs Handy</Text>
          <Muted style={{ fontSize: 13 }}>
            Eine Web-App darf am iPhone keine Benachrichtigungen zu festen Zeiten senden. Trag deine Trainingstage deshalb als wiederkehrenden Termin in den
            Kalender ein: Das iPhone erinnert dich dann 30 Minuten vorher, auch wenn FitLab geschlossen ist.
          </Muted>
          <Button title="In Kalender eintragen" icon="calendar" small onPress={addToCalendar} />
          <Muted style={{ fontSize: 12 }}>Änderst du Tage oder Uhrzeit, lösche den alten Termin im Kalender und trag ihn neu ein.</Muted>
        </View>
      </Card>

      <Card>
        <CardTitle icon="color-palette" title="Darstellung" color={C.pink} />
        <Text style={s.label}>Modus</Text>
        <Chips
          options={[
            { value: 'dark' as const, label: '🌙 Dunkel' },
            { value: 'light' as const, label: '☀️ Hell' },
            { value: 'auto' as const, label: 'Wie das Handy' },
          ]}
          value={THEME.mode}
          onChange={(m) => m !== THEME.mode && changeTheme({ mode: m })}
        />
        <Text style={s.label}>Akzentfarbe</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {(Object.keys(ACCENTS) as AccentKey[]).map((k) => {
            const on = THEME.accent === k;
            const [a, b] = ACCENTS[k][IS_DARK ? 'dark' : 'light'];
            return (
              <Pressable key={k} onPress={() => !on && changeTheme({ accent: k })} style={{ alignItems: 'center', gap: 4, width: 52 }} accessibilityLabel={ACCENTS[k].label}>
                <View style={{ width: 40, height: 40, borderRadius: 20, borderWidth: on ? 3 : 0, borderColor: C.text, overflow: 'hidden', flexDirection: 'row' }}>
                  <View style={{ flex: 1, backgroundColor: a }} />
                  <View style={{ width: 12, backgroundColor: b }} />
                </View>
                <Text style={{ color: on ? C.text : C.muted, fontSize: 11, fontWeight: '700' }}>{ACCENTS[k].label}</Text>
              </Pressable>
            );
          })}
        </View>
        <Muted style={{ fontSize: 12 }}>Die App lädt nach einer Änderung kurz neu. Deine Daten bleiben erhalten.</Muted>
      </Card>

      <Card>
        <CardTitle icon="cloud-download" title="Datensicherung" color={C.purple} />
        <Muted>
          Deine Daten liegen nur auf diesem Gerät ({workouts.filter((w) => w.finishedAt).length} Einheiten, {measurements.length} Messungen). Mit
          einer Sicherung kannst du sie aufbewahren oder z. B. vom iPhone auf den PC übertragen.
        </Muted>
        <Button title={Platform.OS === 'web' ? 'Sicherung herunterladen' : 'Sicherung teilen'} icon="share-outline" variant="secondary" onPress={doExport} />
        <Text style={s.label}>Sicherung einspielen</Text>
        {Platform.OS === 'web' && <Button title="Datei auswählen" icon="document-outline" variant="secondary" small onPress={pickFile} />}
        <TextInput
          value={importText}
          onChangeText={setImportText}
          placeholder="Inhalt der Sicherung hier einfügen"
          placeholderTextColor={C.muted}
          multiline
          style={[s.inputWrap, s.input, { minHeight: 80, paddingHorizontal: 12, textAlignVertical: 'top', fontSize: 12 }]}
        />
        <Button title="Einspielen" icon="download-outline" small onPress={doImport} />
      </Card>

      <Card>
        <CardTitle icon="warning" title="Zurücksetzen" color={C.danger} />
        <Button
          title="Alle Daten löschen"
          variant="danger"
          small
          onPress={() =>
            showAlert('Wirklich alles löschen?', 'Einheiten, Messungen, Pläne und Einstellungen werden gelöscht. Mach vorher eine Sicherung.', [
              { text: 'Abbrechen', style: 'cancel' },
              { text: 'Löschen', style: 'destructive', onPress: resetAll },
            ])
          }
        />
      </Card>
      <Muted style={{ textAlign: 'center', fontSize: 12 }}>FitLab 3.0 · alle Daten bleiben lokal</Muted>
    </ScrollView>
  );
}
