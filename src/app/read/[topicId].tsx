import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Eyebrow, Heading, useAppColors } from '@/components/ui';
import MarkdownText from '@/components/markdown-text';
import { Fonts, MaxContentWidth, Palette, ReadingWidth } from '@/constants/theme';
import { useEdition } from '@/lib/edition';
import { getBookmarks, saveProgress, toggleBookmark, type SavedBookmark } from '@/lib/storage';

export default function ReaderScreen() {
  const router = useRouter();
  const colors = useAppColors();
  const { bookMeta, getTopic, topics } = useEdition();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ topicId?: string }>();
  const requestedId = Number(params.topicId) || 1;
  const requestedTopic = getTopic(requestedId) ?? topics[0];

  const scrollRef = useRef<ScrollView>(null);
  const offsets = useRef<Record<number, number>>({});
  const didInitialScroll = useRef(false);

  const progressTrackRef = useRef<View | null>(null);
  const progressTrackWidthRef = useRef(0);
  const progressTrackXRef = useRef(0);
  const scrollMetricsRef = useRef({ contentHeight: 0, layoutHeight: 0 });
  const isSeekingRef = useRef(false);

  const [bookmarks, setBookmarks] = useState<SavedBookmark[]>([]);
  const [fontSize, setFontSize] = useState(17);
  const [tocOpen, setTocOpen] = useState(false);
  const [currentTopicId, setCurrentTopicId] = useState(requestedTopic.id);
  const [scrollRatio, setScrollRatio] = useState(0);

  const currentTopic = getTopic(currentTopicId) ?? requestedTopic;
  const isSaved = useMemo(() => bookmarks.some((item) => item.id === String(currentTopicId)), [bookmarks, currentTopicId]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getBookmarks().then((nextBookmarks) => {
        if (active) setBookmarks(nextBookmarks);
      });
      return () => {
        active = false;
      };
    }, [])
  );

  useEffect(() => {
    didInitialScroll.current = false;
    const frame = requestAnimationFrame(() => setCurrentTopicId(requestedTopic.id));
    return () => cancelAnimationFrame(frame);
  }, [requestedTopic.id]);

  const clampRatio = (value: number) => Math.min(1, Math.max(0, value));

  const handleProgressLayout = useCallback((event: LayoutChangeEvent) => {
    progressTrackWidthRef.current = event.nativeEvent.layout.width;
    progressTrackRef.current?.measureInWindow((x) => {
      progressTrackXRef.current = x;
    });
  }, []);

  const getSeekRatio = useCallback((event: GestureResponderEvent) => {
    const width = progressTrackWidthRef.current;
    if (!width) return null;

    const { locationX, pageX } = event.nativeEvent;
    const relativeX = Number.isFinite(locationX)
      ? locationX
      : Number.isFinite(pageX)
        ? pageX - progressTrackXRef.current
        : Number.NaN;

    if (!Number.isFinite(relativeX)) return null;
    return clampRatio(relativeX / width);
  }, []);

  const seekToRatio = useCallback((ratio: number) => {
    const clamped = clampRatio(ratio);
    const { contentHeight, layoutHeight } = scrollMetricsRef.current;
    const maxScroll = Math.max(0, contentHeight - layoutHeight);

    setScrollRatio(clamped);
    if (maxScroll > 0) {
      scrollRef.current?.scrollTo({ y: clamped * maxScroll, animated: false });
    }
  }, []);

  const progressPanResponder = useMemo(() => {
    // The responder callbacks only touch refs inside gesture events, not during render.
    // eslint-disable-next-line react-hooks/refs
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponderCapture: () => true,
      onPanResponderGrant: (event) => {
        isSeekingRef.current = true;
        const ratio = getSeekRatio(event);
        if (ratio != null) seekToRatio(ratio);
      },
      onPanResponderMove: (event) => {
        const ratio = getSeekRatio(event);
        if (ratio != null) seekToRatio(ratio);
      },
      onPanResponderRelease: () => {
        isSeekingRef.current = false;
      },
      onPanResponderTerminate: () => {
        isSeekingRef.current = false;
      },
    });
  }, [getSeekRatio, seekToRatio]);

  const scrollToTopic = useCallback((topicId: number, animated = true) => {
    const y = offsets.current[topicId];
    if (y == null) return;
    scrollRef.current?.scrollTo({ y: Math.max(0, y - 8), animated });
    setCurrentTopicId(topicId);
    void saveProgress(topicId);
  }, []);

  const handleTopicLayout = (topicId: number, y: number) => {
    offsets.current[topicId] = y;
    if (!didInitialScroll.current && topicId === requestedTopic.id) {
      didInitialScroll.current = true;
      requestAnimationFrame(() => {
        scrollToTopic(requestedTopic.id, false);
      });
    }
  };

  const handleScroll = (y: number, contentHeight: number, layoutHeight: number) => {
    scrollMetricsRef.current = { contentHeight, layoutHeight };
    const max = Math.max(1, contentHeight - layoutHeight);
    if (!isSeekingRef.current) {
      setScrollRatio(Math.min(1, Math.max(0, y / max)));
    }

    let activeId = topics[0]?.id ?? 1;
    for (const topic of topics) {
      const offset = offsets.current[topic.id];
      if (offset != null && offset <= y + 120) activeId = topic.id;
    }
    if (activeId !== currentTopicId) {
      setCurrentTopicId(activeId);
      void saveProgress(activeId);
    }
  };

  const handleBookmark = async () => {
    const preview = currentTopic.text.replace(/\s+/g, ' ').trim().slice(0, 160);
    await toggleBookmark({ id: String(currentTopic.id), topicId: currentTopic.id, title: currentTopic.title, preview });
    setBookmarks(await getBookmarks());
  };

  const changeFont = (delta: number) => {
    setFontSize((value) => Math.min(24, Math.max(15, value + delta)));
  };

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: colors.background }]}>
      <View style={[styles.topBar, { borderBottomColor: colors.border, backgroundColor: colors.background }]}>
        <View style={[styles.topInner, { maxWidth: MaxContentWidth }]}>
          <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}>
            <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} size={20} tintColor={colors.text} />
          </Pressable>
          <View style={styles.topTitle}>
            <Text style={[styles.topBook, { color: colors.textTertiary }]} numberOfLines={1}>{bookMeta.title.toUpperCase()}</Text>
            <Text style={[styles.topSection, { color: colors.text }]} numberOfLines={1}>{currentTopic.title}</Text>
          </View>
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: 112 + insets.bottom }]}
        onLayout={(event) => {
          scrollMetricsRef.current.layoutHeight = event.nativeEvent.layout.height;
        }}
        onContentSizeChange={(_, contentHeight) => {
          scrollMetricsRef.current.contentHeight = contentHeight;
        }}
        onScroll={(event) => {
          const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
          handleScroll(contentOffset.y, contentSize.height, layoutMeasurement.height);
        }}
        scrollEventThrottle={32}>
        <View style={styles.article}>
          <Eyebrow>COMPLETE BOOK</Eyebrow>
          <Text style={[styles.title, { color: colors.text }]}>{bookMeta.title}</Text>
          <Text style={[styles.byline, { color: colors.textTertiary }]}>{bookMeta.author} · {bookMeta.language}</Text>

          <Text style={[styles.hint, { color: colors.textTertiary }]}>
            Read continuously. Use Topics below to jump to any part.
          </Text>

          {topics.map((topic, index) => (
            <View key={topic.id} onLayout={(e) => handleTopicLayout(topic.id, e.nativeEvent.layout.y)} style={styles.topicBlock}>
              <View style={[styles.topicDivider, { backgroundColor: colors.border }]}>
                <View style={[styles.topicDividerAccent, { backgroundColor: Palette.accent }]} />
              </View>
              <Text style={[styles.topicNum, { color: Palette.accentStrong }]}>TOPIC {topic.id} OF {topics.length}</Text>
              <Text style={[styles.topicTitle, { color: colors.text }]}>{topic.title}</Text>
              <MarkdownText text={topic.text} color={colors.text} fontSize={fontSize} lineHeight={Math.round(fontSize * 1.85)} />
              {index === topics.length - 1 ? <Text style={[styles.endMark, { color: colors.textTertiary }]}>End of book</Text> : null}
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={[styles.bottomBar, { borderTopColor: colors.border, backgroundColor: colors.background, paddingBottom: Math.max(10, insets.bottom) }]}>
        <View
          ref={progressTrackRef}
          accessibilityRole="adjustable"
          accessibilityLabel="Reading progress"
          accessibilityValue={{ min: 0, max: 100, now: Math.round(scrollRatio * 100) }}
          hitSlop={{ top: 8, bottom: 8, left: 0, right: 0 }}
          onLayout={handleProgressLayout}
          {...progressPanResponder.panHandlers}
          style={styles.progressHit}>
          <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
            <View style={[styles.progressFill, { width: `${Math.round(scrollRatio * 100)}%` }]} />
          </View>
          <View
            style={[
              styles.progressThumb,
              { left: `${Math.round(scrollRatio * 100)}%`, backgroundColor: Palette.accent, borderColor: colors.backgroundElement },
            ]}
          />
        </View>
        <View style={[styles.bottomInner, { maxWidth: MaxContentWidth }]}>
          <View style={styles.fontControls}>
            <Text style={[styles.fontLabel, { color: colors.textTertiary }]}>TEXT</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Decrease text size" onPress={() => changeFont(-1)} style={({ pressed }) => [styles.fontButton, { borderColor: colors.border }, pressed && styles.pressed]}>
              <Text style={[styles.fontButtonText, { color: colors.text }]}>A-</Text>
            </Pressable>
            <Text style={[styles.fontValue, { color: colors.textSecondary }]}>{fontSize}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Increase text size" onPress={() => changeFont(1)} style={({ pressed }) => [styles.fontButton, { borderColor: colors.border }, pressed && styles.pressed]}>
              <Text style={[styles.fontButtonText, { color: colors.text }]}>A+</Text>
            </Pressable>
          </View>

          <View style={styles.bottomActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isSaved ? 'Remove bookmark' : 'Save current topic'}
              onPress={handleBookmark}
              style={({ pressed }) => [
                styles.bookmarkButton,
                {
                  borderColor: colors.border,
                  backgroundColor: isSaved ? Palette.accentSoft : colors.backgroundElement,
                },
                pressed && styles.pressed,
              ]}>
              <SymbolView
                name={{
                  ios: isSaved ? 'bookmark.fill' : 'bookmark',
                  android: isSaved ? 'bookmark_added' : 'bookmark_add',
                  web: isSaved ? 'bookmark_added' : 'bookmark_add',
                }}
                size={17}
                tintColor={isSaved ? Palette.accentStrong : colors.textSecondary}
              />
            </Pressable>

            <Pressable accessibilityRole="button" accessibilityLabel="Open topics" onPress={() => setTocOpen(true)} style={({ pressed }) => [styles.topicsButton, { backgroundColor: Palette.accent }, pressed && styles.pressed]}>
              <SymbolView name={{ ios: 'list.bullet', android: 'list', web: 'list' }} size={17} tintColor="#FFFFFF" />
              <Text style={styles.topicsButtonText}>Topics</Text>
            </Pressable>
          </View>
        </View>
      </View>

      <Modal visible={tocOpen} transparent animationType="slide" onRequestClose={() => setTocOpen(false)}>
        <View style={styles.sheetWrap}>
          <Pressable style={styles.sheetBackdrop} onPress={() => setTocOpen(false)} />
          <View style={[styles.sheet, { backgroundColor: colors.background, borderColor: colors.border, paddingBottom: Math.max(16, insets.bottom) }]}>
            <View style={styles.sheetHandleWrap}><View style={[styles.sheetHandle, { backgroundColor: colors.border }]} /></View>
            <View style={styles.sheetHeader}>
              <View>
                <Eyebrow>TOPICS</Eyebrow>
                <Heading style={styles.sheetTitle}>Jump to a topic</Heading>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Close topics" onPress={() => setTocOpen(false)} style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}>
                <Text style={[styles.closeBtnText, { color: colors.textSecondary }]}>Close</Text>
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.sheetList}>
              {topics.map((topic) => {
                const active = topic.id === currentTopicId;
                return (
                  <Pressable
                    key={topic.id}
                    accessibilityRole="button"
                    onPress={() => {
                      setTocOpen(false);
                      requestAnimationFrame(() => scrollToTopic(topic.id, true));
                    }}
                    style={({ pressed }) => [
                      styles.sheetRow,
                      { borderColor: active ? '#DEC89C' : colors.border, backgroundColor: active ? Palette.accentSoft : colors.backgroundElement },
                      pressed && styles.pressed,
                    ]}>
                    <Text style={[styles.sheetNum, { color: Palette.accentStrong }]}>{String(topic.id).padStart(2, '0')}</Text>
                    <Text style={[styles.sheetRowTitle, { color: colors.text }]} numberOfLines={2}>{topic.title}</Text>
                    {active ? <Text style={[styles.sheetCurrent, { color: Palette.accentStrong }]}>Current</Text> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: { borderBottomWidth: 1 },
  topInner: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16 },
  iconButton: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  topTitle: { flex: 1, gap: 2 },
  topBook: { fontSize: 10, fontWeight: '700', letterSpacing: 1.2 },
  topSection: { fontFamily: Fonts.serif, fontSize: 17 },
  content: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 20 },
  article: { width: '100%', maxWidth: ReadingWidth, alignSelf: 'center' },
  title: { fontFamily: Fonts.serif, fontSize: 42, lineHeight: 50, fontWeight: '400', marginTop: 8, marginBottom: 10 },
  byline: { fontSize: 13, lineHeight: 20, marginBottom: 18 },
  hint: { fontSize: 13, lineHeight: 21, marginBottom: 8 },
  topicBlock: { paddingTop: 6 },
  topicDivider: { height: 1, marginTop: 22, marginBottom: 22, overflow: 'visible' },
  topicDividerAccent: { width: 72, height: 3, marginTop: -1 },
  topicNum: { fontSize: 10, fontWeight: '700', letterSpacing: 1.6, marginBottom: 8 },
  topicTitle: { fontFamily: Fonts.serif, fontSize: 34, lineHeight: 42, marginBottom: 16 },
  body: { fontFamily: Fonts.serif },
  endMark: { marginTop: 28, fontSize: 13, fontStyle: 'italic', textAlign: 'center' },
  bottomBar: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopWidth: 1 },
  progressHit: { height: 18, justifyContent: 'center' },
  progressTrack: { width: '100%', height: 4, borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: Palette.accent },
  progressThumb: { position: 'absolute', top: 3, width: 12, height: 12, marginLeft: -6, borderRadius: 6, borderWidth: 2 },
  bottomInner: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingHorizontal: 16, paddingTop: 4 },
  fontControls: { flexDirection: 'row', alignItems: 'center', gap: 7, flexShrink: 1 },
  bottomActions: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 0 },
  bookmarkButton: { width: 42, height: 42, borderRadius: 6, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  fontLabel: { fontSize: 9, fontWeight: '700', letterSpacing: 1.1 },
  fontButton: { width: 38, height: 34, borderRadius: 6, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  fontButtonText: { fontSize: 12, fontWeight: '700' },
  fontValue: { minWidth: 22, textAlign: 'center', fontSize: 11, fontWeight: '700' },
  topicsButton: { minHeight: 42, paddingHorizontal: 16, borderRadius: 6, flexDirection: 'row', alignItems: 'center', gap: 8 },
  topicsButtonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  sheetWrap: { flex: 1, justifyContent: 'flex-end' },
  sheetBackdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(40,37,30,0.28)' },
  sheet: { maxHeight: '82%', borderTopLeftRadius: 16, borderTopRightRadius: 16, borderWidth: 1, borderBottomWidth: 0 },
  sheetHandleWrap: { alignItems: 'center', paddingTop: 10, paddingBottom: 2 },
  sheetHandle: { width: 42, height: 4, borderRadius: 999 },
  sheetHeader: { paddingHorizontal: 20, paddingVertical: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  sheetTitle: { fontSize: 28, lineHeight: 34, marginTop: 4 },
  closeBtn: { paddingVertical: 8, paddingHorizontal: 4 },
  closeBtnText: { fontSize: 13, fontWeight: '700' },
  sheetList: { paddingHorizontal: 16, paddingBottom: 10, gap: 8 },
  sheetRow: { minHeight: 54, borderWidth: 1, borderRadius: 6, paddingHorizontal: 12, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
  sheetNum: { width: 28, fontSize: 11, fontWeight: '700' },
  sheetRowTitle: { flex: 1, fontSize: 14, lineHeight: 20, fontFamily: Fonts.serif },
  sheetCurrent: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  pressed: { opacity: 0.72 },
});
