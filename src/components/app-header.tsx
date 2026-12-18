import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Image, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions, type ImageSourcePropType } from 'react-native';

import { Fonts, MaxContentWidth } from '@/constants/theme';
import { useAppColors } from '@/components/ui';
import { brand } from '@/lib/brand';
import EditionPicker from '@/components/edition-picker';

const brandIcons: Record<string, ImageSourcePropType> = {
  'addawlatul-makkiyyah': require('../../brands/addawlatul-makkiyyah/assets/images/icon.png'),
  'ikhteyarate-mustafa': require('../../brands/ikhteyarate-mustafa/assets/images/icon.png'),
  'qiyamat-kab-aayegi': require('../../brands/qiyamat-kab-aayegi/assets/images/icon.png'),
};

export default function AppHeader({ showSearch = true, subtle = false }: { showSearch?: boolean; subtle?: boolean }) {
  const colors = useAppColors();
  const { width } = useWindowDimensions();
  const compact = width < 620;
  return (
    <View style={[styles.header, Platform.OS === 'web' && styles.sticky, { backgroundColor: colors.background, borderBottomColor: colors.border }]}>
      <View style={[styles.inner, { maxWidth: MaxContentWidth }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go to home"
          onPress={() => router.push('/')}
          style={({ pressed }) => [styles.brand, pressed && styles.pressed]}>
          <Image source={brandIcons[brand.id]} style={styles.mark} resizeMode="contain" />
        </Pressable>

        <View style={styles.actions}>
          <EditionPicker />
          {!subtle && !compact ? <Text style={[styles.note, { color: colors.textTertiary }]}>{brand.ui.tagline}</Text> : null}
          {showSearch ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open search"
              onPress={() => router.push('/search')}
              style={({ pressed }) => [styles.iconButton, { borderColor: colors.border, backgroundColor: colors.backgroundElement }, pressed && styles.pressed]}>
              <SymbolView name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }} size={18} tintColor={colors.textSecondary} />
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { marginHorizontal: -20, paddingHorizontal: 20, borderBottomWidth: 1, paddingBottom: 14, marginBottom: 6 },
  sticky: { position: 'sticky' as never, top: 0, zIndex: 20 },
  inner: { width: '100%', alignSelf: 'center', minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1 },
  mark: { width: 34, height: 34, borderRadius: 6, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  markText: { fontSize: 18, fontFamily: Fonts.serif, marginTop: -2 },
  brandText: { fontFamily: Fonts.serif, fontSize: 21, fontWeight: '400', flexShrink: 1, minWidth: 0 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  note: { fontSize: 11, letterSpacing: 0.2, display: 'flex' as never },
  iconButton: { width: 38, height: 38, borderRadius: 6, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.7 },
});
