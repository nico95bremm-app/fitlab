import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { CATEGORY_COLOR } from '../data/articles';
import { useArticles } from '../lib/news';
import { useStore } from '../lib/store';
import { C, Card, CardTitle, s } from './ui';

/** Neueste Wissens-News auf der Startseite: ungelesene zuerst, dann nach Datum. */
export function NewsCard({ count = 3 }: { count?: number }) {
  const read = useStore((st) => st.readArticles);
  const ARTICLES = useArticles();
  const unread = ARTICLES.filter((a) => !read.includes(a.id)).length;
  const list = [...ARTICLES]
    .map((a, i) => ({ a, i }))
    .sort((x, y) => Number(read.includes(x.a.id)) - Number(read.includes(y.a.id)) || y.a.date.localeCompare(x.a.date) || y.a.source.year - x.a.source.year || x.i - y.i)
    .slice(0, count)
    .map((x) => x.a);

  return (
    <Card>
      <CardTitle
        icon="newspaper"
        title="Neues Wissen"
        color={C.warn}
        action={
          <Pressable onPress={() => router.push('/wissen')} hitSlop={8} style={[s.row, { gap: 2 }]}>
            {unread > 0 && (
              <View style={{ backgroundColor: C.warn, borderRadius: 999, paddingHorizontal: 7, paddingVertical: 1, marginRight: 4 }}>
                <Text style={{ color: '#1A1203', fontWeight: '800', fontSize: 11 }}>{unread} neu</Text>
              </View>
            )}
            <Text style={{ color: C.warn, fontWeight: '700' }}>Alle</Text>
            <Ionicons name="chevron-forward" size={16} color={C.warn} />
          </Pressable>
        }
      />
      {list.map((a, k) => {
        const isNew = !read.includes(a.id);
        const col = CATEGORY_COLOR[a.category];
        return (
          <Pressable
            key={a.id}
            onPress={() => router.push(`/article/${a.id}`)}
            style={({ pressed }) => ({
              flexDirection: 'row',
              gap: 12,
              paddingTop: k ? 12 : 0,
              borderTopWidth: k ? 1 : 0,
              borderTopColor: C.border,
              opacity: pressed ? 0.7 : 1,
            })}
          >
            <View style={{ width: 4, borderRadius: 2, backgroundColor: col }} />
            <View style={{ flex: 1, gap: 4 }}>
              <View style={[s.row, { gap: 6 }]}>
                <Text style={{ color: col, fontSize: 11, fontWeight: '800', letterSpacing: 0.5 }}>{a.category.toUpperCase()}</Text>
                <Text style={{ color: C.muted, fontSize: 11 }}>
                  · {a.source.journal} {a.source.year}
                </Text>
                {isNew && <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: C.warn, marginLeft: 'auto' }} />}
              </View>
              <Text style={{ color: C.text, fontWeight: isNew ? '800' : '600', fontSize: 15, lineHeight: 20 }}>{a.title}</Text>
              <Text style={{ color: C.muted, fontSize: 13, lineHeight: 18 }} numberOfLines={2}>
                {a.practice}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </Card>
  );
}
