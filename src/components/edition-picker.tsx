import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useState } from 'react';

import { Palette } from '@/constants/theme';
import { useEdition } from '@/lib/edition';
import { useAppColors } from '@/components/ui';

export default function EditionPicker() {
  const colors = useAppColors();
  const { edition, editions, setEdition } = useEdition();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Language: ${edition.meta.language}`}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          styles.button,
          { borderColor: colors.border, backgroundColor: colors.backgroundElement },
          pressed && styles.pressed,
        ]}>
        <Text style={[styles.label, { color: colors.textTertiary }]}>LANGUAGE</Text>
        <Text style={[styles.value, { color: colors.text }]}>{edition.meta.language}</Text>
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable
            style={[styles.sheet, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}
            onPress={(event) => event.stopPropagation()}>
            <Text style={[styles.heading, { color: colors.text }]}>Choose language</Text>
            {editions.map((item) => {
              const selected = item.id === edition.id;
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  onPress={() => {
                    setEdition(item.id);
                    setOpen(false);
                  }}
                  style={[
                    styles.option,
                    { borderColor: colors.border },
                    selected && { backgroundColor: Palette.accentSoft },
                  ]}>
                  <View style={styles.optionCopy}>
                    <Text style={[styles.optionTitle, { color: colors.text }]}>{item.meta.language}</Text>
                    <Text style={[styles.optionSubtitle, { color: colors.textSecondary }]}>{item.meta.title}</Text>
                  </View>
                  {selected ? <Text style={{ color: Palette.accentStrong }}>Selected</Text> : null}
                </Pressable>
              );
            })}
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  button: { minWidth: 76, borderWidth: 1, borderRadius: 6, paddingHorizontal: 9, paddingVertical: 6 },
  label: { fontSize: 8, fontWeight: '700', letterSpacing: 0.5 },
  value: { fontSize: 12, fontWeight: '700', marginTop: 1 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'center', padding: 20 },
  sheet: { width: '100%', maxWidth: 520, alignSelf: 'center', borderWidth: 1, borderRadius: 8, padding: 18, gap: 10 },
  heading: { fontSize: 22, fontWeight: '600', marginBottom: 4 },
  option: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderWidth: 1, borderRadius: 6, padding: 12 },
  optionCopy: { flex: 1, gap: 3 },
  optionTitle: { fontSize: 15, fontWeight: '700' },
  optionSubtitle: { fontSize: 12 },
  pressed: { opacity: 0.7 },
});
