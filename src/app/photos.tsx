import { Ionicons } from '@expo/vector-icons';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useMemo, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Button, C, Card, CardTitle, Chips, Muted, s } from '../components/ui';
import { showAlert } from '../lib/alert';
import { useStore, type Photo } from '../lib/store';

const POSES: { value: Photo['pose']; label: string }[] = [
  { value: 'vorne', label: 'Vorne' },
  { value: 'seite', label: 'Seite' },
  { value: 'hinten', label: 'Hinten' },
];
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit' });

/** Verkleinert das Bild und speichert es direkt in der App (als Text), damit es beim Export mitkommt. */
async function shrink(uri: string): Promise<string> {
  const ctx = ImageManipulator.manipulate(uri).resize({ width: 540 });
  const img = await ctx.renderAsync();
  const out = await img.saveAsync({ compress: 0.6, format: SaveFormat.JPEG, base64: true });
  return `data:image/jpeg;base64,${out.base64}`;
}

export default function PhotosScreen() {
  const { photos, addPhoto, deletePhoto, measurements } = useStore();
  const [pose, setPose] = useState<Photo['pose']>('vorne');
  const [busy, setBusy] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const ofPose = useMemo(() => photos.filter((p) => p.pose === pose), [photos, pose]);
  const [a, setA] = useState<string | null>(null);
  const [b, setB] = useState<string | null>(null);
  const left = ofPose.find((p) => p.id === a) ?? ofPose[0];
  const right = ofPose.find((p) => p.id === b) ?? ofPose.at(-1);

  const weightAt = (iso: string) => {
    const day = iso.slice(0, 10);
    return [...measurements].filter((m) => m.date.slice(0, 10) <= day).at(-1)?.weightKg;
  };

  const take = async (camera: boolean) => {
    if (busy) return;
    try {
      if (camera) {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) return showAlert('Kein Kamerazugriff', 'Erlaube FitLab den Kamerazugriff in den iPhone-Einstellungen.');
      }
      const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8, allowsEditing: true, aspect: [3, 4] };
      const res = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
      if (res.canceled || !res.assets[0]) return;
      setBusy(true);
      const uri = await shrink(res.assets[0].uri);
      const date = new Date().toISOString();
      addPhoto({ date, pose, uri, weightKg: weightAt(date) });
      setB(null);
    } catch (e) {
      showAlert('Foto konnte nicht gespeichert werden', String(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = (p: Photo) =>
    showAlert('Foto löschen?', `${POSES.find((x) => x.value === p.pose)?.label} vom ${fmtDate(p.date)}`, [
      { text: 'Abbrechen', style: 'cancel' },
      { text: 'Löschen', style: 'destructive', onPress: () => (deletePhoto(p.id), setSel(null)) },
    ]);

  const Side = ({ p, label }: { p?: Photo; label: string }) => (
    <View style={{ flex: 1, gap: 6 }}>
      <Text style={[s.label, { marginBottom: 0 }]}>{label}</Text>
      {p ? (
        <Image source={{ uri: p.uri }} style={{ width: '100%', aspectRatio: 3 / 4, borderRadius: 14, backgroundColor: C.cardAlt }} resizeMode="cover" />
      ) : (
        <View style={{ width: '100%', aspectRatio: 3 / 4, borderRadius: 14, backgroundColor: C.cardAlt, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="image-outline" size={32} color={C.muted} />
        </View>
      )}
      <Text style={[s.text, { fontWeight: '700' }]}>{p ? fmtDate(p.date) : '–'}</Text>
      <Muted style={{ fontSize: 12 }}>{p?.weightKg ? `${p.weightKg.toLocaleString('de-DE')} kg` : 'kein Gewicht'}</Muted>
    </View>
  );

  const days = left && right ? Math.round((+new Date(right.date) - +new Date(left.date)) / 86400000) : 0;

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content}>
      <Chips options={POSES} value={pose} onChange={(p) => (setPose(p), setA(null), setB(null))} />

      <Card>
        <CardTitle icon="git-compare" title="Vergleich" color={C.accent} />
        {ofPose.length < 2 ? (
          <Muted>Mit mindestens zwei Fotos derselben Ansicht siehst du hier vorher und nachher nebeneinander.</Muted>
        ) : (
          <>
            <View style={[s.row, { alignItems: 'flex-start' }]}>
              <Side p={left} label="Vorher" />
              <Side p={right} label="Nachher" />
            </View>
            <Muted style={{ fontSize: 13 }}>
              {days} Tage dazwischen
              {left?.weightKg && right?.weightKg
                ? ` · ${right.weightKg - left.weightKg >= 0 ? '+' : ''}${(right.weightKg - left.weightKg).toLocaleString('de-DE', { maximumFractionDigits: 1 })} kg`
                : ''}
              . Unten kannst du andere Fotos für den Vergleich wählen.
            </Muted>
          </>
        )}
      </Card>

      <Card>
        <CardTitle icon="camera" title="Neues Foto" color={C.blue} />
        <Muted style={{ fontSize: 13 }}>
          Tipp: gleiches Licht, gleicher Ort, gleiche Tageszeit (am besten morgens) – dann sind die Fotos gut vergleichbar. Alle 2–4 Wochen reicht.
        </Muted>
        <View style={s.row}>
          {Platform.OS !== 'web' && <Button title="Aufnehmen" icon="camera" small style={{ flex: 1 }} onPress={() => take(true)} />}
          <Button title={busy ? 'Speichert …' : 'Aus Galerie'} icon="images" variant="secondary" small style={{ flex: 1 }} onPress={() => take(false)} />
        </View>
        <Muted style={{ fontSize: 12 }}>Fotos bleiben nur auf deinem Gerät und werden verkleinert gespeichert.</Muted>
      </Card>

      <Card>
        <CardTitle icon="images" title={`Alle Fotos (${ofPose.length})`} color={C.purple} />
        {ofPose.length === 0 && <Muted>Noch keine Fotos in dieser Ansicht.</Muted>}
        {(() => {
          const p = ofPose.find((x) => x.id === sel);
          if (!p) return ofPose.length ? <Muted style={{ fontSize: 12 }}>Tippe ein Foto an, um es für den Vergleich zu wählen oder zu löschen.</Muted> : null;
          return (
            <View style={[s.row, { flexWrap: 'wrap' }]}>
              <Text style={[s.text, { fontWeight: '700' }]}>{fmtDate(p.date)}:</Text>
              <Button title="Als Vorher" variant="secondary" small onPress={() => (setA(p.id), setSel(null))} />
              <Button title="Als Nachher" variant="secondary" small onPress={() => (setB(p.id), setSel(null))} />
              <Button title="Löschen" variant="danger" small onPress={() => remove(p)} />
            </View>
          );
        })()}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {[...ofPose].reverse().map((p) => {
            const isL = p.id === left?.id;
            const isR = p.id === right?.id;
            return (
              <Pressable
                key={p.id}
                onPress={() => setSel(sel === p.id ? null : p.id)}
                style={{ width: '31%', gap: 4 }}
              >
                <Image
                  source={{ uri: p.uri }}
                  style={{ width: '100%', aspectRatio: 3 / 4, borderRadius: 10, borderWidth: 2, borderColor: sel === p.id ? C.text : isL ? C.blue : isR ? C.accent : 'transparent' }}
                />
                <Text style={{ color: C.muted, fontSize: 11, textAlign: 'center' }}>
                  {fmtDate(p.date)}
                  {isL ? ' · vorher' : isR ? ' · nachher' : ''}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Card>
    </ScrollView>
  );
}
