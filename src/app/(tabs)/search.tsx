import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import AppHeader from '@/components/app-header';
import { BodyText, Card, Eyebrow, Heading, Page, useAppColors } from '@/components/ui';
import { Fonts, Palette } from '@/constants/theme';
import { brand } from '@/lib/brand';
import { type SearchResult } from '@/lib/content';
import { useEdition } from '@/lib/edition';

export default function SearchScreen() {
  const router = useRouter();
  const colors = useAppColors();
  const { topics, searchBook } = useEdition();
  const [query, setQuery] = useState('');
  const results = useMemo(() => searchBook(query), [query, searchBook]);
  const inputRef = useRef<TextInput>(null);

  useFocusEffect(
    useCallback(() => {
      const timer = setTimeout(() => inputRef.current?.focus(), 0);
      return () => clearTimeout(timer);
    }, [])
  );

  return (
    <Page contentStyle={styles.page}>
      <AppHeader showSearch={false} />
      <View style={styles.intro}>
        <Eyebrow>SEARCH</Eyebrow>
        <Heading style={styles.title}>Find a word or topic</Heading>
        <BodyText>Search across {topics.length} complete topics. Results open the full topic for reading.</BodyText>
      </View>

      <View style={[styles.searchBox, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
        <TextInput
          ref={inputRef}
          value={query}
          onChangeText={setQuery}
          placeholder="Search a word or phrase"
          placeholderTextColor={colors.textTertiary}
          style={[styles.input, { color: colors.text }]}
          returnKeyType="search"
        />
      </View>

      {query.trim() ? (
        <View style={styles.results}>
          <Text style={[styles.resultCount, { color: colors.textTertiary }]}>
            {results.length ? `${results.length} ${results.length === 1 ? 'result' : 'results'}` : 'No matches found'}
          </Text>
          {results.map((result) => (
            <ResultCard key={result.key} result={result} onPress={() => router.push(`/read/${result.topic.id}`)} />
          ))}
          {results.length === 0 ? <Card style={styles.empty}><BodyText>Try a different spelling or a shorter phrase.</BodyText></Card> : null}
        </View>
      ) : (
        <Card style={styles.hint}>
          <Eyebrow>SUGGESTIONS</Eyebrow>
          <Text style={[styles.hintText, { color: colors.textSecondary }]}>
            Try {brand.ui.searchSuggestions.map((suggestion, index) => (
              <Text key={suggestion}>
                {index > 0 ? (index === brand.ui.searchSuggestions.length - 1 ? ', or ' : ', ') : ''}&quot;{suggestion}&quot;
              </Text>
            ))}.
          </Text>
        </Card>
      )}
    </Page>
  );
}

function ResultCard({ result, onPress }: { result: SearchResult; onPress: () => void }) {
  const colors = useAppColors();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.resultCard, { backgroundColor: colors.backgroundElement, borderColor: colors.border }, pressed && styles.pressed]}>
      <View style={styles.resultMeta}>
        <Text style={[styles.resultNum, { color: Palette.accentStrong }]}>Topic {result.topic.id}</Text>
      </View>
      <Text style={[styles.resultTitle, { color: colors.text }]}>{result.topic.title}</Text>
      <Text style={[styles.snippet, { color: colors.textSecondary }]}>{result.snippet}</Text>
      <Text style={[styles.open, { color: Palette.accentStrong }]}>Open topic</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { gap: 16 },
  intro: { gap: 8 },
  title: { fontSize: 38, lineHeight: 44 },
  searchBox: { borderRadius: 6, borderWidth: 1, paddingHorizontal: 14 },
  input: { minHeight: 50, fontSize: 15 },
  results: { gap: 10 },
  resultCount: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5, textTransform: 'uppercase' },
  resultCard: { borderRadius: 6, borderWidth: 1, padding: 16, gap: 8 },
  resultMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  resultNum: { fontSize: 11, fontWeight: '700', letterSpacing: 0.4 },
  resultTitle: { fontFamily: Fonts.serif, fontSize: 22, lineHeight: 28 },
  snippet: { fontSize: 13, lineHeight: 22 },
  open: { fontSize: 12, fontWeight: '700', marginTop: 2 },
  hint: { gap: 8, padding: 20 },
  hintText: { fontSize: 14, lineHeight: 24 },
  empty: { alignItems: 'flex-start', padding: 20 },
  pressed: { opacity: 0.72 },
});
