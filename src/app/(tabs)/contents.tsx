import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import AppHeader from '@/components/app-header';
import { BodyText, Eyebrow, Heading, Page, useAppColors } from '@/components/ui';
import { Fonts, MaxContentWidth, Palette } from '@/constants/theme';
import { getTopicSummary, normalizeSearchText, type BookTopic } from '@/lib/content';
import { useEdition } from '@/lib/edition';
import { getCompletedTopics } from '@/lib/storage';

export default function ContentsScreen() {
  const router = useRouter();
  const colors = useAppColors();
  const { topics } = useEdition();
  const [query, setQuery] = useState('');
  const [completed, setCompleted] = useState<number[]>([]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getCompletedTopics().then((values) => {
        if (active) setCompleted(values);
      });
      return () => {
        active = false;
      };
    }, [])
  );

  const filtered = useMemo(() => {
    const normalized = normalizeSearchText(query);
    if (!normalized) return topics;
    return topics.filter((topic) =>
      normalizeSearchText(`${topic.id} ${topic.title} ${getTopicSummary(topic)}`).includes(normalized)
    );
  }, [query, topics]);

  const renderItem = ({ item, index }: { item: BookTopic; index: number }) => {
    const isComplete = completed.includes(item.id);
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push(`/read/${item.id}`)}
        style={({ pressed }) => [
          styles.row,
          index < filtered.length - 1 && { borderBottomColor: colors.border, borderBottomWidth: 1 },
          pressed && styles.pressed,
        ]}>
        <Text style={[styles.num, { color: Palette.accentStrong }]}>{String(item.id).padStart(2, '0')}</Text>
        <View style={styles.main}>
          <Text style={[styles.title, { color: colors.text }]}>{item.title}</Text>
          <Text style={[styles.summary, { color: colors.textSecondary }]} numberOfLines={2}>{getTopicSummary(item, 140)}</Text>
        </View>
        <Text style={[styles.status, { color: isComplete ? Palette.inkGreen : colors.textTertiary }]}>{isComplete ? 'Read' : 'Open'}</Text>
      </Pressable>
    );
  };

  return (
    <Page scroll={false} contentStyle={styles.page}>
      <AppHeader />
      <FlatList
        style={styles.flexList}
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        ListHeaderComponent={
          <View style={[styles.intro, { maxWidth: MaxContentWidth }]}>
            <Eyebrow>TOPICS</Eyebrow>
            <Heading style={styles.heading}>A clear path through the book</Heading>
            <BodyText style={styles.lead}>{topics.length} complete topics. Open any topic and read it from start to finish.</BodyText>
            <View style={[styles.searchWrap, { borderColor: colors.border, backgroundColor: colors.backgroundElement }]}>
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Find a topic"
                placeholderTextColor={colors.textTertiary}
                style={[styles.input, { color: colors.text }]}
              />
            </View>
            <Text style={[styles.count, { color: colors.textTertiary }]}>
              {filtered.length} {filtered.length === 1 ? 'topic' : 'topics'}
            </Text>
          </View>
        }
        contentContainerStyle={[styles.list, { borderColor: colors.border, backgroundColor: colors.backgroundElement }]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={<View style={styles.empty}><BodyText>No topic found.</BodyText></View>}
      />
    </Page>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, gap: 0, paddingBottom: 0 },
  flexList: { flex: 1 },
  intro: { gap: 8, paddingBottom: 14, width: '100%', alignSelf: 'center' },
  heading: { fontSize: 38, lineHeight: 44 },
  lead: { maxWidth: 620 },
  searchWrap: { marginTop: 8, borderWidth: 1, borderRadius: 6, paddingHorizontal: 14, minHeight: 48, justifyContent: 'center' },
  input: { fontSize: 14, minHeight: 48 },
  count: { fontSize: 11, fontWeight: '700', letterSpacing: 0.4, marginTop: 4 },
  list: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', borderWidth: 1, borderRadius: 6, paddingHorizontal: 16, marginBottom: 28 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 14, paddingVertical: 16 },
  num: { width: 30, fontSize: 12, fontWeight: '700', paddingTop: 4 },
  main: { flex: 1, gap: 4 },
  title: { fontFamily: Fonts.serif, fontSize: 21, lineHeight: 28 },
  summary: { fontSize: 13, lineHeight: 21 },
  status: { fontSize: 11, fontWeight: '700', paddingTop: 5, minWidth: 38, textAlign: 'right' },
  empty: { padding: 24, alignItems: 'center' },
  pressed: { opacity: 0.68 },
});
