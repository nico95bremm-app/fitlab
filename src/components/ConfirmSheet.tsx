import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, Text, View } from 'react-native';
import { C, s, type IconName } from './ui';

export type ConfirmRow = { label: string; value: string };

/** Schönes Bestätigungs-Popup (statt Browser-Dialog): zeigt, was gespeichert wird, mit Abbrechen / Speichern. */
export function ConfirmSheet({
  visible,
  title,
  icon = 'checkmark-circle',
  color = C.accent,
  rows,
  note,
  confirmText = 'Speichern',
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  title: string;
  icon?: IconName;
  color?: string;
  rows: ConfirmRow[];
  note?: string;
  confirmText?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable onPress={onCancel} style={{ flex: 1, backgroundColor: '#000000B3', justifyContent: 'center', padding: 24 }}>
        <Pressable
          onPress={() => {}}
          style={{ backgroundColor: C.card, borderRadius: 22, borderWidth: 1, borderColor: C.border, padding: 20, gap: 14, width: '100%', maxWidth: 420, alignSelf: 'center' }}
        >
          <View style={{ alignItems: 'center', gap: 10 }}>
            <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: color + '22', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name={icon} size={28} color={color} />
            </View>
            <Text style={{ color: C.text, fontSize: 19, fontWeight: '800', textAlign: 'center' }}>{title}</Text>
          </View>
          <View style={{ backgroundColor: C.cardAlt, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 4 }}>
            {rows.map((r, i) => (
              <View
                key={r.label}
                style={[s.row, { justifyContent: 'space-between', paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: C.border }]}
              >
                <Text style={{ color: C.muted, fontSize: 15 }}>{r.label}</Text>
                <Text style={{ color: C.text, fontSize: 15, fontWeight: '700' }}>{r.value}</Text>
              </View>
            ))}
          </View>
          {note ? <Text style={{ color: C.muted, fontSize: 13, textAlign: 'center' }}>{note}</Text> : null}
          <View style={[s.row, { gap: 10 }]}>
            <Pressable
              onPress={onCancel}
              style={({ pressed }) => ({ flex: 1, paddingVertical: 13, borderRadius: 14, backgroundColor: C.cardHi, alignItems: 'center', opacity: pressed ? 0.7 : 1 })}
            >
              <Text style={{ color: C.text, fontWeight: '700', fontSize: 16 }}>Abbrechen</Text>
            </Pressable>
            <Pressable
              onPress={onConfirm}
              style={({ pressed }) => ({ flex: 1, paddingVertical: 13, borderRadius: 14, backgroundColor: color, alignItems: 'center', opacity: pressed ? 0.8 : 1 })}
            >
              <Text style={{ color: C.onAccent, fontWeight: '800', fontSize: 16 }}>{confirmText}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
