import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { Linking, ScrollView, Text, View } from 'react-native';
import { Button, C, Card, H, Muted, s } from '../../components/ui';
import { CATEGORY_COLOR, pubmedUrl } from '../../data/articles';
import { useArticles } from '../../lib/news';
import { useStore } from '../../lib/store';

export default function ArticleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const markRead = useStore((st) => st.markArticleRead);
  const ARTICLES = useArticles();
  const a = ARTICLES.find((x) => x.id === id);

  useEffect(() => {
    if (a) markRead(a.id);
  }, [a, markRead]);

  if (!a) return <Muted>Artikel nicht gefunden.</Muted>;

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content}>
      <Stack.Screen options={{ title: a.category }} />
      <Text style={{ color: CATEGORY_COLOR[a.category], fontWeight: '700', fontSize: 12, textTransform: 'uppercase' }}>
        {a.category}
      </Text>
      <Text style={{ color: C.text, fontSize: 24, fontWeight: '800' }}>{a.title}</Text>
      <Text style={s.text}>{a.summary}</Text>

      <Card>
        <H>Ergebnisse</H>
        {a.findings.map((f) => (
          <View key={f} style={[s.row, { alignItems: 'flex-start' }]}>
            <Text style={{ color: C.accent, fontSize: 15, lineHeight: 22 }}>•</Text>
            <Text style={[s.text, { flex: 1 }]}>{f}</Text>
          </View>
        ))}
      </Card>

      <Card style={{ borderColor: C.accentDim, backgroundColor: C.accentDim }}>
        <H>Für dein Training</H>
        <Text style={s.text}>{a.practice}</Text>
      </Card>

      <Card>
        <H>Quelle</H>
        <Muted>
          {a.source.authors} ({a.source.year}). {a.source.title}. {a.source.journal}.
        </Muted>
        <Button title="Studie auf PubMed öffnen" variant="secondary" small onPress={() => Linking.openURL(pubmedUrl(a.source.title))} />
      </Card>
    </ScrollView>
  );
}
