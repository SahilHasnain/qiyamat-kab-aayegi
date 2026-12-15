import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import AppHeader from '@/components/app-header';
import { AppButton, BodyText, Card, Eyebrow, Heading, Page, useAppColors } from '@/components/ui';
import { Fonts, Palette } from '@/constants/theme';
import { getBookmarks, removeBookmark, type SavedBookmark } from '@/lib/storage';

export default function BookmarksScreen() {
  const router = useRouter();
  const colors = useAppColors();
  const [bookmarks, setBookmarks] = useState<SavedBookmark[]>([]);

  const refresh = useCallback(() => {
    let active = true;
    getBookmarks().then((values) => {
      if (active) setBookmarks(values);
    });
    return () => {
      active = false;
    };
  }, []);

  useFocusEffect(refresh);

  return (
    <Page contentStyle={styles.page}>
      <AppHeader showSearch={false} />
      <View style={styles.intro}>
        <Eyebrow>SAVED TOPICS</Eyebrow>
        <Heading style={styles.title}>Kept for later reading</Heading>
        <BodyText>Topics you save while reading will appear here.</BodyText>
      </View>

      {bookmarks.length ? (
        <View style={[styles.list, { borderColor: colors.border, backgroundColor: colors.backgroundElement }]}>
          {bookmarks.map((bookmark, index) => (
            <View key={bookmark.id} style={[styles.row, index < bookmarks.length - 1 && { borderBottomColor: colors.border, borderBottomWidth: 1 }]}>
              <Pressable accessibilityRole="button" onPress={() => router.push(`/read/${bookmark.topicId}`)} style={({ pressed }) => [styles.main, pressed && styles.pressed]}>
                <Text style={[styles.topicNum, { color: Palette.accentStrong }]}>Topic {bookmark.topicId}</Text>
                <Text style={[styles.itemTitle, { color: colors.text }]}>{bookmark.title}</Text>
                <Text style={[styles.preview, { color: colors.textSecondary }]} numberOfLines={2}>{bookmark.preview}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Remove bookmark"
                onPress={async () => {
                  await removeBookmark(bookmark.id);
                  refresh();
                }}
                style={({ pressed }) => [styles.remove, pressed && styles.pressed]}>
                <Text style={[styles.removeText, { color: colors.textTertiary }]}>Remove</Text>
              </Pressable>
            </View>
          ))}
        </View>
      ) : (
        <Card style={styles.empty}>
          <Eyebrow>NOTHING SAVED YET</Eyebrow>
          <Heading style={styles.emptyTitle}>No saved topics</Heading>
          <BodyText>When you find a topic you want to return to, save it from the reader.</BodyText>
          <AppButton onPress={() => router.push('/contents')} style={styles.emptyButton}>Browse topics</AppButton>
        </Card>
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  page: { gap: 16 },
  intro: { gap: 8 },
  title: { fontSize: 38, lineHeight: 44 },
  list: { borderWidth: 1, borderRadius: 6, paddingHorizontal: 16 },
  row: { paddingVertical: 16, gap: 10 },
  main: { gap: 5 },
  topicNum: { fontSize: 11, fontWeight: '700', letterSpacing: 0.4 },
  itemTitle: { fontFamily: Fonts.serif, fontSize: 22, lineHeight: 28 },
  preview: { fontSize: 13, lineHeight: 21 },
  remove: { alignSelf: 'flex-start', paddingVertical: 4 },
  removeText: { fontSize: 12, fontWeight: '700' },
  empty: { alignItems: 'flex-start', gap: 10, padding: 22 },
  emptyTitle: { fontSize: 28, lineHeight: 34 },
  emptyButton: { marginTop: 6 },
  pressed: { opacity: 0.7 },
});
