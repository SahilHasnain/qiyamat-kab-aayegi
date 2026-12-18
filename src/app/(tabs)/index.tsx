import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import AppHeader from '@/components/app-header';
import { AppButton, BodyText, Card, Eyebrow, Heading, Page, ProgressTrack, useAppColors } from '@/components/ui';
import { Fonts, Palette } from '@/constants/theme';
import { brand } from '@/lib/brand';
import { getTopicSummary } from '@/lib/content';
import { useEdition } from '@/lib/edition';
import { getBookmarks, getCompletedTopics, getSavedProgress, type SavedBookmark, type SavedProgress } from '@/lib/storage';

export default function HomeScreen() {
  const router = useRouter();
  const colors = useAppColors();
  const { bookMeta, getTopic, topics } = useEdition();
  const [progress, setProgress] = useState<SavedProgress | null>(null);
  const [completed, setCompleted] = useState<number[]>([]);
  const [bookmarks, setBookmarks] = useState<SavedBookmark[]>([]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([getSavedProgress(), getCompletedTopics(), getBookmarks()]).then(([nextProgress, nextCompleted, nextBookmarks]) => {
        if (!active) return;
        setProgress(nextProgress);
        setCompleted(nextCompleted);
        setBookmarks(nextBookmarks);
      });
      return () => {
        active = false;
      };
    }, [])
  );

  const continueTopic = progress ? getTopic(progress.topicId) : undefined;
  const featuredIds = brand.ui.featuredTopicIds ?? topics.slice(0, 5).map((topic) => topic.id);
  const featured = featuredIds
    .map(getTopic)
    .filter((topic): topic is NonNullable<typeof topic> => Boolean(topic));
  const readPercent = topics.length ? completed.length / topics.length : 0;

  return (
    <Page scroll={false} contentStyle={styles.pageShell}>
      <AppHeader />
      <ScrollView
        style={styles.homeScroll}
        contentContainerStyle={styles.page}
        showsVerticalScrollIndicator={false}>

      <View style={styles.hero}>
        <View style={styles.heroCopy}>
          <Eyebrow>{brand.ui.tagline.toUpperCase()}</Eyebrow>
          <Text style={[styles.heroTitle, { color: colors.text }]}>{bookMeta.title}</Text>
          <Text style={[styles.heroBody, { color: colors.textSecondary }]}>{brand.ui.homeDescription}</Text>
          <View style={styles.heroActions}>
            <AppButton onPress={() => router.push(`/read/${continueTopic?.id ?? 1}`)} style={styles.primaryAction}>
              {continueTopic ? 'Continue reading' : 'Start reading'}
            </AppButton>
            <AppButton variant="secondary" onPress={() => router.push('/contents')} style={styles.secondaryAction}>
              Browse topics
            </AppButton>
          </View>
          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Text style={[styles.statValue, { color: colors.text }]}>{topics.length}</Text>
              <Text style={[styles.statLabel, { color: colors.textTertiary }]}>Topics</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
            <View style={styles.stat}>
              <Text style={[styles.statValue, { color: colors.text }]}>{bookMeta.language}</Text>
              <Text style={[styles.statLabel, { color: colors.textTertiary }]}>Language</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
            <View style={styles.stat}>
              <Text style={[styles.statValue, { color: colors.text }]}>{bookmarks.length}</Text>
              <Text style={[styles.statLabel, { color: colors.textTertiary }]}>Saved</Text>
            </View>
          </View>
        </View>

        <Card style={styles.resumeCard}>
          <Eyebrow>YOUR READING</Eyebrow>
          <Heading style={styles.resumeTitle}>{continueTopic ? 'Continue where you left off' : 'Begin with the first topic'}</Heading>
          <Text style={[styles.resumeTopic, { color: colors.text }]} numberOfLines={2}>
            {continueTopic?.title ?? topics[0]?.title}
          </Text>
          <BodyText style={styles.resumeBody}>
            {continueTopic ? getTopicSummary(continueTopic, 120) : 'Your place will be saved automatically as you read.'}
          </BodyText>
          <View style={styles.progressMeta}>
            <Text style={[styles.progressText, { color: colors.textTertiary }]}>{completed.length} of {topics.length} completed</Text>
            <Text style={[styles.progressText, { color: colors.textTertiary }]}>{Math.round(readPercent * 100)}%</Text>
          </View>
          <ProgressTrack value={readPercent} />
          <AppButton variant="secondary" onPress={() => router.push(`/read/${continueTopic?.id ?? 1}`)}>
            {continueTopic ? 'Open topic' : 'Start reading'}
          </AppButton>
        </Card>
      </View>

      <View style={[styles.section, { borderTopColor: colors.border }]}>
        <View style={styles.sectionHead}>
          <View>
            <Eyebrow>TOPICS</Eyebrow>
            <Heading style={styles.sectionTitle}>Read by topic</Heading>
          </View>
          <Pressable accessibilityRole="button" onPress={() => router.push('/contents')} style={({ pressed }) => pressed && styles.pressed}>
            <Text style={styles.link}>View all topics</Text>
          </Pressable>
        </View>

        <View style={[styles.topicList, { borderColor: colors.border, backgroundColor: colors.backgroundElement }]}>
          {featured.map((topic, index) => (
            <Pressable
              key={topic.id}
              accessibilityRole="button"
              onPress={() => router.push(`/read/${topic.id}`)}
              style={({ pressed }) => [
                styles.topicRow,
                index < featured.length - 1 && { borderBottomColor: colors.border, borderBottomWidth: 1 },
                pressed && styles.pressed,
              ]}>
              <Text style={[styles.topicNum, { color: Palette.accentStrong }]}>{String(topic.id).padStart(2, '0')}</Text>
              <View style={styles.topicMain}>
                <Text style={[styles.topicTitle, { color: colors.text }]}>{topic.title}</Text>
                <Text style={[styles.topicSummary, { color: colors.textSecondary }]} numberOfLines={2}>
                  {getTopicSummary(topic, 110)}
                </Text>
              </View>
              <Text style={[styles.topicAction, { color: colors.textTertiary }]}>Read</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={[styles.about, { borderTopColor: colors.border }]}>
        <Eyebrow>ABOUT THIS BOOK</Eyebrow>
        <Heading style={styles.aboutTitle}>{bookMeta.title}</Heading>
        <BodyText style={styles.aboutBody}>{brand.ui.aboutDescription}</BodyText>
      </View>
      </ScrollView>
    </Page>
  );
}

const styles = StyleSheet.create({
  pageShell: { flex: 1, gap: 0, paddingBottom: 0 },
  homeScroll: { flex: 1 },
  page: { gap: 28, paddingBottom: 40 },
  hero: { flexDirection: 'row', flexWrap: 'wrap', gap: 28, paddingTop: 10, alignItems: 'stretch' },
  heroCopy: { flex: 1, minWidth: 280, gap: 14, paddingVertical: 8 },
  heroTitle: { fontFamily: Fonts.serif, fontSize: 46, lineHeight: 52, fontWeight: '400', maxWidth: 560 },
  heroBody: { fontSize: 15, lineHeight: 27, maxWidth: 560 },
  heroActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 6 },
  primaryAction: { minWidth: 160 },
  secondaryAction: { minWidth: 150 },
  statsRow: { flexDirection: 'row', alignItems: 'center', gap: 18, marginTop: 10, flexWrap: 'wrap' },
  stat: { gap: 2, minWidth: 54 },
  statValue: { fontSize: 15, fontWeight: '700' },
  statLabel: { fontSize: 11, letterSpacing: 0.3 },
  statDivider: { width: 1, height: 28 },
  resumeCard: { width: 340, maxWidth: '100%', flexGrow: 1, gap: 12, padding: 22, justifyContent: 'center' },
  resumeTitle: { fontSize: 28, lineHeight: 34 },
  resumeTopic: { fontFamily: Fonts.serif, fontSize: 20, lineHeight: 28 },
  resumeBody: { fontSize: 13, lineHeight: 22 },
  progressMeta: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  progressText: { fontSize: 11, fontWeight: '600' },
  section: { paddingTop: 22, gap: 16, borderTopWidth: 1 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16, flexWrap: 'wrap' },
  sectionTitle: { fontSize: 34, lineHeight: 40, marginTop: 4 },
  link: { color: Palette.accentStrong, fontSize: 12, fontWeight: '700' },
  topicList: { borderWidth: 1, borderRadius: 6, overflow: 'hidden' },
  topicRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 14, paddingHorizontal: 16, paddingVertical: 16 },
  topicNum: { width: 28, fontSize: 12, fontWeight: '700', paddingTop: 3 },
  topicMain: { flex: 1, gap: 4 },
  topicTitle: { fontFamily: Fonts.serif, fontSize: 20, lineHeight: 26 },
  topicSummary: { fontSize: 13, lineHeight: 21 },
  topicAction: { fontSize: 12, fontWeight: '700', paddingTop: 4 },
  about: { paddingTop: 22, gap: 10, borderTopWidth: 1 },
  aboutTitle: { fontSize: 30, lineHeight: 36 },
  aboutBody: { maxWidth: 720 },
  pressed: { opacity: 0.68 },
});
