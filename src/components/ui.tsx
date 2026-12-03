import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { type ComponentProps, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps, type ViewStyle } from 'react-native';

export const C = {
  bg: '#0A0C0F',
  card: '#14171C',
  cardAlt: '#1C2027',
  cardHi: '#232831',
  border: '#262B33',
  text: '#F3F5F8',
  muted: '#8E98A6',
  accent: '#3DDC97',
  accent2: '#22B8CF',
  accentDim: '#173B2C',
  warn: '#F5B84C',
  danger: '#F2665C',
  blue: '#5AA9FF',
  purple: '#A78BFA',
  pink: '#F472B6',
};

export const GRADIENT = [C.accent, C.accent2] as const;
export const GRADIENT_WARM = ['#F59E0B', '#F2665C'] as const;
export const GRADIENT_COOL = ['#6366F1', '#22B8CF'] as const;

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
}

/** Kartentitel mit farbigem Icon und optionaler Aktion rechts. */
export function CardTitle({
  icon,
  title,
  color = C.accent,
  action,
}: {
  icon: IconName;
  title: string;
  color?: string;
  action?: ReactNode;
}) {
  return (
    <View style={[s.row, { justifyContent: 'space-between' }]}>
      <View style={[s.row, { gap: 10, flex: 1 }]}>
        <View style={[s.iconBubble, { backgroundColor: color + '22' }]}>
          <Ionicons name={icon} size={16} color={color} />
        </View>
        <Text style={s.h} numberOfLines={1}>
          {title}
        </Text>
      </View>
      {action}
    </View>
  );
}

export function Hero({
  colors = GRADIENT,
  children,
  style,
}: {
  colors?: readonly [string, string, ...string[]];
  children: ReactNode;
  style?: ViewStyle;
}) {
  return (
    <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[s.hero, style]}>
      {children}
    </LinearGradient>
  );
}

export function H({ children }: { children: ReactNode }) {
  return <Text style={s.h}>{children}</Text>;
}

export function Label({ children }: { children: ReactNode }) {
  return <Text style={s.label}>{children}</Text>;
}

export function Muted({ children, style }: { children: ReactNode; style?: object }) {
  return <Text style={[s.muted, style]}>{children}</Text>;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  small,
  icon,
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  small?: boolean;
  icon?: IconName;
  style?: ViewStyle;
}) {
  const fg = variant === 'primary' ? '#04140C' : variant === 'danger' ? C.danger : variant === 'ghost' ? C.blue : C.text;
  const content = (
    <View style={[s.row, { gap: 8, justifyContent: 'center' }]}>
      {icon ? <Ionicons name={icon} size={small ? 16 : 18} color={fg} /> : null}
      <Text style={[s.btnText, small && { fontSize: 14 }, { color: fg }]}>{title}</Text>
    </View>
  );
  if (variant === 'primary') {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [{ opacity: pressed ? 0.8 : 1, borderRadius: 14 }, style]}>
        <LinearGradient colors={GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[s.btn, small && s.btnSmall]}>
          {content}
        </LinearGradient>
      </Pressable>
    );
  }
  const bg = variant === 'danger' ? '#2A1616' : variant === 'ghost' ? 'transparent' : C.cardAlt;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        s.btn,
        small && s.btnSmall,
        { backgroundColor: bg, opacity: pressed ? 0.7 : 1, borderWidth: variant === 'secondary' ? 1 : 0, borderColor: C.border },
        style,
      ]}
    >
      {content}
    </Pressable>
  );
}

export function IconButton({
  icon,
  onPress,
  color = C.muted,
  size = 20,
  label,
}: {
  icon: IconName;
  onPress: () => void;
  color?: string;
  size?: number;
  label?: string;
}) {
  return (
    <Pressable onPress={onPress} hitSlop={10} accessibilityLabel={label} style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1, padding: 2 })}>
      <Ionicons name={icon} size={size} color={color} />
    </Pressable>
  );
}

export function Field({ label, suffix, ...props }: TextInputProps & { label: string; suffix?: string }) {
  return (
    <View style={{ flex: 1, minWidth: 90 }}>
      <Label>{label}</Label>
      <View style={s.inputWrap}>
        <TextInput placeholderTextColor={C.muted} style={s.input} {...props} />
        {suffix ? <Text style={s.suffix}>{suffix}</Text> : null}
      </View>
    </View>
  );
}

export function Chips<T extends string | number>({
  options,
  value,
  onChange,
  color = C.accent,
}: {
  options: { value: T; label: string }[];
  value: T | null;
  onChange: (v: T) => void;
  color?: string;
}) {
  return (
    <View style={s.chips}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            onPress={() => onChange(o.value)}
            style={[s.chip, active && { backgroundColor: color, borderColor: color }]}
          >
            <Text style={[s.chipText, active && { color: '#04140C' }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Bewertung 1–5 als Punkte, z. B. für Energie oder Schlafqualität. */
export function Rating({
  value,
  onChange,
  color = C.accent,
  labels,
}: {
  value?: number;
  onChange: (v: number) => void;
  color?: string;
  labels?: [string, string];
}) {
  return (
    <View style={{ gap: 4 }}>
      <View style={[s.row, { gap: 6 }]}>
        {[1, 2, 3, 4, 5].map((n) => {
          const on = n === value;
          return (
            <Pressable
              key={n}
              onPress={() => onChange(n)}
              accessibilityLabel={`${n} von 5`}
              style={{
                flex: 1,
                height: 30,
                borderRadius: 8,
                backgroundColor: on ? color : C.cardAlt,
                borderWidth: 1,
                borderColor: on ? color : C.border,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ color: on ? '#04140C' : C.muted, fontWeight: '700' }}>{n}</Text>
            </Pressable>
          );
        })}
      </View>
      {labels && (
        <View style={[s.row, { justifyContent: 'space-between' }]}>
          <Text style={{ color: C.muted, fontSize: 11 }}>{labels[0]}</Text>
          <Text style={{ color: C.muted, fontSize: 11 }}>{labels[1]}</Text>
        </View>
      )}
    </View>
  );
}

export function Stat({
  label,
  value,
  unit,
  color,
  small,
}: {
  label: string;
  value: string;
  unit?: string;
  color?: string;
  small?: boolean;
}) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={s.label}>{label}</Text>
      <Text style={[s.statValue, small && { fontSize: 20 }, color ? { color } : null]}>
        {value}
        {unit ? <Text style={s.statUnit}> {unit}</Text> : null}
      </Text>
    </View>
  );
}

/** Kleine Kachel mit Icon, Wert und Beschriftung. */
export function Tile({ icon, value, label, color = C.accent }: { icon: IconName; value: string; label: string; color?: string }) {
  return (
    <View style={s.tile}>
      <Ionicons name={icon} size={18} color={color} />
      <Text style={s.tileValue} numberOfLines={1}>
        {value}
      </Text>
      <Text style={s.tileLabel} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

/** Balken mit Zielbereich (z. B. 10–20 Sätze pro Woche). */
export function RangeBar({ value, min, max, scale }: { value: number; min: number; max: number; scale: number }) {
  const pct = (v: number) => `${Math.min(100, (v / scale) * 100)}%` as const;
  const color = value < min ? C.warn : value > max ? C.danger : C.accent;
  return (
    <View style={{ height: 10, borderRadius: 5, backgroundColor: C.cardAlt, overflow: 'hidden' }}>
      <View
        style={{ position: 'absolute', left: pct(min), width: `${((max - min) / scale) * 100}%`, top: 0, bottom: 0, backgroundColor: C.accentDim }}
      />
      <View style={{ width: pct(value), height: '100%', backgroundColor: color, borderRadius: 5 }} />
    </View>
  );
}

/** Parst deutsche und englische Dezimalzahlen ("82,5" oder "82.5"). */
export function num(text: string): number {
  const n = parseFloat(text.replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
}

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  content: { padding: 16, gap: 14, paddingBottom: 48, width: '100%', maxWidth: 760, alignSelf: 'center' },
  card: { backgroundColor: C.card, borderRadius: 20, padding: 16, gap: 12, borderWidth: 1, borderColor: C.border },
  hero: { borderRadius: 22, padding: 18, gap: 10 },
  h: { color: C.text, fontSize: 17, fontWeight: '700', flexShrink: 1 },
  label: { color: C.muted, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 4 },
  muted: { color: C.muted, fontSize: 14, lineHeight: 20 },
  text: { color: C.text, fontSize: 15, lineHeight: 22 },
  row: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  iconBubble: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  btn: { borderRadius: 14, paddingVertical: 14, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  btnSmall: { paddingVertical: 9, paddingHorizontal: 12, borderRadius: 11 },
  btnText: { fontSize: 16, fontWeight: '700' },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.cardAlt,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 12,
  },
  input: { flex: 1, color: C.text, fontSize: 16, paddingVertical: 10, minWidth: 0 },
  suffix: { color: C.muted, fontSize: 14, marginLeft: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 7, paddingHorizontal: 12, borderRadius: 999, backgroundColor: C.cardAlt, borderWidth: 1, borderColor: C.border },
  chipActive: { backgroundColor: C.accent, borderColor: C.accent },
  chipText: { color: C.text, fontSize: 14, fontWeight: '600' },
  statValue: { color: C.text, fontSize: 26, fontWeight: '800' },
  statUnit: { color: C.muted, fontSize: 13, fontWeight: '600' },
  tile: { flex: 1, backgroundColor: C.cardAlt, borderRadius: 14, padding: 12, gap: 4, borderWidth: 1, borderColor: C.border },
  tileValue: { color: C.text, fontSize: 20, fontWeight: '800' },
  tileLabel: { color: C.muted, fontSize: 12, fontWeight: '600' },
  heroTitle: { color: '#04140C', fontSize: 22, fontWeight: '800' },
  heroText: { color: '#04140CCC', fontSize: 14, fontWeight: '600' },
});
