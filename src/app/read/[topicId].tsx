import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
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

const READER_WINDOW_SIZE = 4;
const LOAD_THRESHOLD = 600;

export default function ReaderScreen() {
  const router = useRouter();
  const colors = useAppColors();
  const { bookMeta, getTopic, topics } = useEdition();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ topicId?: string }>();
  const requestedId = Number(params.topicId) || 1;
  const requestedTopic = getTopic(requestedId) ?? topics[0];
  const topicIndexById = useMemo(
    () => new Map(topics.map((topic, index) => [topic.id, index] as const)),
    [topics]
  );

  const initialIndex = topicIndexById.get(requestedTopic.id) ?? 0;
  const scrollRef = useRef<ScrollView>(null);
  const didSetInitialRouteRef = useRef(false);

  const progressTrackRef = useRef<View | null>(null);
  const progressTrackWidthRef = useRef(0);
  const progressTrackXRef = useRef(0);
  const scrollMetricsRef = useRef({ y: 0, contentHeight: 0, layoutHeight: 0 });
  const loadingRef = useRef(false);
  const isSeekingRef = useRef(false);
  const itemHeightsRef = useRef(new Map<number, number>());
  const itemTopsRef = useRef(new Map<number, number>());
  const prependRef = useRef<{ start: number; end: number; previousY: number; received: Set<number> } | null>(null);
  const resetRef = useRef<number | null>(null);

  const [bookmarks, setBookmarks] = useState<SavedBookmark[]>([]);
  const [fontSize, setFontSize] = useState(17);
  const [tocOpen, setTocOpen] = useState(false);
  const [currentTopicId, setCurrentTopicId] = useState(requestedTopic.id);
  const [scrollRatio, setScrollRatio] = useState(0);
  const [windowStart, setWindowStart] = useState(initialIndex);
  const [windowEnd, setWindowEnd] = useState(Math.min(topics.length, initialIndex + READER_WINDOW_SIZE));
  const [listVisible, setListVisible] = useState(true);
  const currentTopicIdRef = useRef(currentTopicId);

  const charMap = useMemo(
    () =>
      topics.reduce<{ offsets: number[]; total: number }>(
        (acc, topic) => {
          acc.offsets.push(acc.total);
          acc.total += Math.max(1, topic.text.length);
          return acc;
        },
        { offsets: [], total: 0 }
      ),
    [topics]
  );

  useEffect(() => {
    currentTopicIdRef.current = currentTopicId;
  }, [currentTopicId]);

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

  const jumpToIndex = useCallback(
    (index: number) => {
      const target = Math.min(Math.max(0, index), Math.max(0, topics.length - 1));
      itemHeightsRef.current.clear();
      itemTopsRef.current.clear();
      prependRef.current = null;
      resetRef.current = target;
      setListVisible(false);
      setWindowStart(target);
      setWindowEnd(Math.min(topics.length, target + READER_WINDOW_SIZE));
      requestAnimationFrame(() => {
        scrollRef.current?.scrollTo({ y: 0, animated: false });
        setListVisible(true);
        resetRef.current = null;
      });
    },
    [topics.length]
  );

  const indexForRatio = useCallback(
    (ratio: number) => {
      const target = clampRatio(ratio) * charMap.total;
      let index = 0;
      for (let i = 0; i < charMap.offsets.length; i += 1) {
        if (charMap.offsets[i] <= target) index = i;
        else break;
      }
      return index;
    },
    [charMap]
  );

  const seekToRatio = useCallback(
    (ratio: number) => {
      const clamped = clampRatio(ratio);
      setScrollRatio(clamped);
      jumpToIndex(indexForRatio(clamped));
    },
    [indexForRatio, jumpToIndex]
  );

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

  const handleItemLayout = useCallback((index: number, top: number, height: number) => {
    itemTopsRef.current.set(index, top);
    itemHeightsRef.current.set(index, height);

    const pending = prependRef.current;
    if (!pending || index < pending.start || index >= pending.end) return;
    pending.received.add(index);
    if (pending.received.size < pending.end - pending.start) return;

    let addedHeight = 0;
    for (let i = pending.start; i < pending.end; i += 1) {
      addedHeight += itemHeightsRef.current.get(i) ?? 0;
    }
    prependRef.current = null;
    scrollRef.current?.scrollTo({ y: Math.max(0, pending.previousY + addedHeight), animated: false });
    setListVisible(true);
  }, []);

  const loadOlder = useCallback(() => {
    setWindowStart((start) => {
      if (start <= 0 || prependRef.current) return start;
      const nextStart = Math.max(0, start - READER_WINDOW_SIZE);
      prependRef.current = {
        start: nextStart,
        end: start,
        previousY: scrollMetricsRef.current.y,
        received: new Set<number>(),
      };
      setListVisible(false);
      return nextStart;
    });
  }, []);

  const loadNewer = useCallback(() => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    setWindowEnd((end) => Math.min(topics.length, end + READER_WINDOW_SIZE));
    requestAnimationFrame(() => {
      loadingRef.current = false;
    });
  }, [topics.length]);

  const scrollToTopic = useCallback(
    (topicId: number) => {
      const index = topicIndexById.get(topicId);
      if (index == null) return;
      setTocOpen(false);
      currentTopicIdRef.current = topicId;
      setCurrentTopicId(topicId);
      jumpToIndex(index);
      void saveProgress(topicId);
    },
    [jumpToIndex, topicIndexById]
  );

  useEffect(() => {
    if (!didSetInitialRouteRef.current) {
      didSetInitialRouteRef.current = true;
      return;
    }
    const frame = requestAnimationFrame(() => {
      const index = topicIndexById.get(requestedTopic.id) ?? 0;
      currentTopicIdRef.current = requestedTopic.id;
      setCurrentTopicId(requestedTopic.id);
      jumpToIndex(index);
    });
    return () => cancelAnimationFrame(frame);
  }, [jumpToIndex, requestedTopic.id, topicIndexById]);

  useEffect(() => {
    void saveProgress(requestedTopic.id);
  }, [requestedTopic.id]);

  const handleScroll = useCallback(
    (y: number, contentHeight: number, layoutHeight: number) => {
      scrollMetricsRef.current = { y, contentHeight, layoutHeight };

      if (y <= 4 && windowStart > 0 && !prependRef.current) {
        loadOlder();
        return;
      }
      if (y + layoutHeight >= contentHeight - LOAD_THRESHOLD && windowEnd < topics.length) {
        loadNewer();
      }

      let activeIndex = windowStart;
      for (let i = windowStart; i < windowEnd; i += 1) {
        const top = itemTopsRef.current.get(i);
        if (top != null && top <= y + 8) activeIndex = i;
      }

      const active = topics[activeIndex];
      if (!active) return;

      const top = itemTopsRef.current.get(activeIndex) ?? 0;
      const height = Math.max(1, itemHeightsRef.current.get(activeIndex) ?? 1);
      const fraction = clampRatio((y - top) / height);
      const ratio = clampRatio(
        ((charMap.offsets[activeIndex] ?? 0) + fraction * Math.max(1, active.text.length)) /
          Math.max(1, charMap.total)
      );

      if (!isSeekingRef.current) setScrollRatio(ratio);
      if (active.id !== currentTopicIdRef.current) {
        currentTopicIdRef.current = active.id;
        setCurrentTopicId(active.id);
        void saveProgress(active.id);
      }
    },
    [charMap, loadNewer, loadOlder, topics, windowEnd, windowStart]
  );

  const handleBookmark = async () => {
    const preview = currentTopic.text.replace(/\s+/g, ' ').trim().slice(0, 160);
    await toggleBookmark({ id: String(currentTopic.id), topicId: currentTopic.id, title: currentTopic.title, preview });
    setBookmarks(await getBookmarks());
  };

  const changeFont = (delta: number) => {
    setFontSize((value) => Math.min(24, Math.max(15, value + delta)));
  };

  const renderTopic = useCallback(
    ({ item, index }: { item: (typeof topics)[number]; index: number }) => (
      <View
        style={styles.topicBlock}
        onLayout={(event) => handleItemLayout(index, event.nativeEvent.layout.y, event.nativeEvent.layout.height)}>
        <View style={[styles.topicDivider, { backgroundColor: colors.border }]}>
          <View style={[styles.topicDividerAccent, { backgroundColor: Palette.accent }]} />
        </View>
        <Text style={[styles.topicNum, { color: Palette.accentStrong }]}>TOPIC {item.id} OF {topics.length}</Text>
        <Text style={[styles.topicTitle, { color: colors.text }]}>{item.title}</Text>
        <MarkdownText text={item.text} color={colors.text} fontSize={fontSize} lineHeight={Math.round(fontSize * 1.85)} />
        {index === topics.length - 1 ? <Text style={[styles.endMark, { color: colors.textTertiary }]}>End of book</Text> : null}
      </View>
    ),
    [colors.border, colors.text, colors.textTertiary, fontSize, handleItemLayout, topics.length]
  );

  const renderTocItem = useCallback(
    ({ item: topic }: { item: (typeof topics)[number] }) => {
      const active = topic.id === currentTopicId;
      return (
        <Pressable
          accessibilityRole="button"
          onPress={() => scrollToTopic(topic.id)}
          style={({ pressed }) => [
            styles.sheetRow,
            {
              borderColor: active ? Palette.accentSoft : colors.border,
              backgroundColor: active ? Palette.accentSoft : colors.backgroundElement,
            },
            pressed && styles.pressed,
          ]}>
          <Text style={[styles.sheetNum, { color: Palette.accentStrong }]}>{String(topic.id).padStart(2, '0')}</Text>
          <Text style={[styles.sheetRowTitle, { color: colors.text }]} numberOfLines={2}>{topic.title}</Text>
          {active ? <Text style={[styles.sheetCurrent, { color: Palette.accentStrong }]}>Current</Text> : null}
        </Pressable>
      );
    },
    [colors.backgroundElement, colors.border, colors.text, currentTopicId, scrollToTopic]
  );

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
        style={[styles.list, !listVisible && styles.listHidden]}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingTop: 0, paddingBottom: 112 + insets.bottom }]}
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
        scrollEventThrottle={16}>
        {topics.slice(windowStart, windowEnd).map((topic, offset) => (
          <Fragment key={topic.id}>{renderTopic({ item: topic, index: windowStart + offset })}</Fragment>
        ))}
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

      {tocOpen ? (
      <Modal visible transparent animationType="fade" onRequestClose={() => setTocOpen(false)}>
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
            <FlatList
              style={styles.sheetListFlex}
              data={topics}
              keyExtractor={(item) => String(item.id)}
              renderItem={renderTocItem}
              extraData={currentTopicId}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.sheetList}
              initialNumToRender={12}
              maxToRenderPerBatch={12}
              windowSize={7}
            />
          </View>
        </View>
      </Modal>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  list: { flex: 1 },
  listHidden: { opacity: 0 },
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
  topicBlock: { width: '100%', maxWidth: ReadingWidth, alignSelf: 'center', paddingTop: 6 },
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
  sheet: { height: '82%', borderTopLeftRadius: 16, borderTopRightRadius: 16, borderWidth: 1, borderBottomWidth: 0 },
  sheetHandleWrap: { alignItems: 'center', paddingTop: 10, paddingBottom: 2 },
  sheetHandle: { width: 42, height: 4, borderRadius: 999 },
  sheetHeader: { paddingHorizontal: 20, paddingVertical: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  sheetTitle: { fontSize: 28, lineHeight: 34, marginTop: 4 },
  closeBtn: { paddingVertical: 8, paddingHorizontal: 4 },
  closeBtnText: { fontSize: 13, fontWeight: '700' },
  sheetListFlex: { flex: 1 },
  sheetList: { paddingHorizontal: 16, paddingBottom: 10, gap: 8 },
  sheetRow: { minHeight: 54, borderWidth: 1, borderRadius: 6, paddingHorizontal: 12, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
  sheetNum: { width: 28, fontSize: 11, fontWeight: '700' },
  sheetRowTitle: { flex: 1, fontSize: 14, lineHeight: 20, fontFamily: Fonts.serif },
  sheetCurrent: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  pressed: { opacity: 0.72 },
});
