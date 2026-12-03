import { useState } from 'react';
import { Platform, ScrollView, Share, Switch, Text, TextInput, View } from 'react-native';
import { Button, C, Card, CardTitle, Chips, Field, Muted, s } from '../components/ui';
import { showAlert } from '../lib/alert';
import { useStore, type BackupData } from '../lib/store';

export default function SettingsScreen() {
  const { profile, setProfile, exportData, importData, resetAll, workouts, measurements } = useStore();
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
        <Text style={s.label}>Gewicht deiner Langhantelstange</Text>
        <Chips options={[10, 15, 20].map((n) => ({ value: n, label: `${n} kg` }))} value={profile.barWeight} onChange={(v) => setProfile({ barWeight: v })} />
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
      <Muted style={{ textAlign: 'center', fontSize: 12 }}>FitLab 2.0 · alle Daten bleiben lokal</Muted>
    </ScrollView>
  );
}
