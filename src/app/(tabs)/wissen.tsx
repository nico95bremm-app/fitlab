import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { C, Chips, Hero, Muted, s } from '../../components/ui';
import { CATEGORY_COLOR, type Article } from '../../data/articles';
import { useArticles } from '../../lib/news';
import { useStore } from '../../lib/store';

const CATEGORIES: (Article['category'] | 'Alle' | 'Ungelesen')[] = [
  'Alle',
  'Ungelesen',
  'Volumen',
  'Intensität',
  'Progression',
  'Frequenz',
  'Technik',
  'Regeneration',
  'Ernährung',
];

export default function WissenScreen() {
  const [cat, setCat] = useState<(typeof CATEGORIES)[number]>('Alle');
  const read = useStore((st) => st.readArticles);
  const ARTICLES = useArticles();
  const unread = ARTICLES.filter((a) => !read.includes(a.id));
  const featured = unread[0];
  const list = ARTICLES.filter((a) => (cat === 'Alle' ? true : cat === 'Ungelesen' ? !read.includes(a.id) : a.category === cat)).sort((a, b) =>
    b.date.localeCompare(a.date),
  );

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content}>
      {featured ? (
        <Pressable onPress={() => router.push(`/article/${featured.id}`)}>
          <Hero colors={['#6366F1', '#A78BFA']}>
            <View style={[s.row, { justifyContent: 'space-between' }]}>
              <Text style={[s.heroText, { color: '#FFFFFFCC' }]}>EMPFOHLEN · {featured.category.toUpperCase()}</Text>
              <Text style={[s.heroText, { color: '#FFFFFFCC' }]}>
                {read.length}/{ARTICLES.length} gelesen
              </Text>
            </View>
            <Text style={[s.heroTitle, { color: '#fff' }]}>{featured.title}</Text>
            <Text style={{ color: '#FFFFFFDD', fontSize: 14, lineHeight: 20 }} numberOfLines={3}>
              {featured.summary}
            </Text>
            <View style={[s.row, { gap: 6 }]}>
              <Text style={{ color: '#fff', fontWeight: '700' }}>Lesen</Text>
              <Ionicons name="arrow-forward" size={16} color="#fff" />
            </View>
          </Hero>
        </Pressable>
      ) : (
        <Hero colors={['#6366F1', '#A78BFA']}>
          <Text style={[s.heroTitle, { color: '#fff' }]}>Alles gelesen 🎓</Text>
          <Text style={{ color: '#FFFFFFDD' }}>Du kennst alle {ARTICLES.length} Studien-Karten. Neue Artikel lädt die App automatisch, sobald es welche gibt.</Text>
        </Hero>
      )}

      <Chips options={CATEGORIES.map((c) => ({ value: c, label: c === 'Ungelesen' ? `Ungelesen (${unread.length})` : c }))} value={cat} onChange={setCat} color={C.purple} />

      {list.map((a) => {
        const isRead = read.includes(a.id);
        const color = CATEGORY_COLOR[a.category];
        return (
          <Pressable key={a.id} onPress={() => router.push(`/article/${a.id}`)} style={({ pressed }) => [s.card, { opacity: pressed ? 0.85 : 1, borderLeftWidth: 4, borderLeftColor: color }]}>
            <View style={[s.row, { justifyContent: 'space-between' }]}>
              <Text style={{ color, fontWeight: '800', fontSize: 11, letterSpacing: 0.6 }}>{a.category.toUpperCase()}</Text>
              {isRead ? (
                <Ionicons name="checkmark-done" size={16} color={C.muted} />
              ) : (
                <View style={{ backgroundColor: C.accent, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 }}>
                  <Text style={{ color: C.onAccent, fontSize: 10, fontWeight: '800' }}>NEU</Text>
                </View>
              )}
            </View>
            <Text style={[s.h, { fontSize: 17 }]}>{a.title}</Text>
            <Muted>{a.summary}</Muted>
            <Muted style={{ fontSize: 12 }}>
              {a.source.authors} · {a.source.journal} {a.source.year}
            </Muted>
          </Pressable>
        );
      })}
      {list.length === 0 && <Muted>Hier ist nichts mehr offen.</Muted>}
    </ScrollView>
  );
}
