import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { MAX_TAGS_PER_LOG, type TagItem } from '@daydone/shared';

import { getTagColorTokens } from '@/lib/tag-colors';
import { useTheme } from '@/lib/theme-context';

export interface TagPickerProps {
  tags: readonly TagItem[];
  /** Pilihan akhir (dihitung `selectTagIds` di form). */
  selectedIds: readonly string[];
  /** Hasil `matchAutoTags` untuk deskripsi saat ini. */
  autoIds: readonly string[];
  /** Pilihan manual (klik user); chip ini tidak diberi badge `otomatis`. */
  manualIds: readonly string[];
  mode: 'auto' | 'manual';
  disabled?: boolean;
  onToggle: (id: string) => void;
  onRedetect: () => void;
}

export function TagPicker({
  tags,
  selectedIds,
  autoIds,
  manualIds,
  mode,
  disabled = false,
  onToggle,
  onRedetect,
}: TagPickerProps) {
  const { theme } = useTheme();
  const isFull = selectedIds.length >= MAX_TAGS_PER_LOG;

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={[theme.typography.label, { color: theme.colors.primary }]}>
            Tag
          </Text>
          <Text
            accessibilityLiveRegion="polite"
            style={[theme.typography.caption, { color: theme.colors.muted }]}
          >
            {selectedIds.length}/{MAX_TAGS_PER_LOG} tag dipilih
          </Text>
        </View>
        <Pressable
          onPress={onRedetect}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={
            mode === 'auto' ? 'Deteksi ulang tag' : 'Deteksi tag otomatis'
          }
          style={({ pressed }) => [
            styles.redetect,
            {
              backgroundColor: theme.colors.surfaceSubtle,
              borderRadius: theme.radius.pill,
              opacity: disabled ? 0.55 : pressed ? 0.8 : 1,
            },
          ]}
        >
          <MaterialIcons name="auto-awesome" size={16} color={theme.colors.primary} />
          <Text style={[theme.typography.label, { color: theme.colors.primary }]}>
            {mode === 'auto' ? 'Deteksi Ulang' : 'Deteksi Otomatis'}
          </Text>
        </Pressable>
      </View>

      {tags.length === 0 ? (
        <Text style={[theme.typography.caption, { color: theme.colors.muted }]}>
          Belum ada tag. Buat tag lewat tombol Tag di tab Logbook agar catatan
          bisa dikelompokkan otomatis.
        </Text>
      ) : (
        <View style={styles.chips}>
          {tags.map((tag) => {
            const selected = selectedIds.includes(tag.id);
            const isAuto =
              mode === 'auto' &&
              selected &&
              autoIds.includes(tag.id) &&
              !manualIds.includes(tag.id);
            const inactive = disabled || (!selected && isFull);
            const tokens = getTagColorTokens(tag.color, theme.colors);
            return (
              <Pressable
                key={tag.id}
                onPress={() => onToggle(tag.id)}
                disabled={inactive}
                accessibilityRole="checkbox"
                accessibilityLabel={`Tag ${tag.name}${isAuto ? ', otomatis' : ''}`}
                accessibilityState={{ checked: selected, disabled: inactive }}
                style={({ pressed }) => [
                  styles.chip,
                  {
                    backgroundColor: selected
                      ? tokens.background
                      : theme.colors.card,
                    borderColor: selected
                      ? theme.colors.borderStrong
                      : theme.colors.borderDefault,
                    borderRadius: theme.radius.pill,
                    opacity: inactive ? 0.45 : pressed ? 0.8 : 1,
                  },
                ]}
              >
                {selected ? (
                  <MaterialIcons name="check" size={16} color={tokens.ink} />
                ) : null}
                <Text
                  style={[
                    theme.typography.label,
                    { color: selected ? tokens.ink : theme.colors.primary },
                  ]}
                >
                  {tag.name}
                </Text>
                {isAuto ? (
                  <Text style={[theme.typography.caption, { color: tokens.ink }]}>
                    otomatis
                  </Text>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      )}

      {isFull ? (
        <Text style={[theme.typography.caption, { color: theme.colors.warningInk }]}>
          Maksimal {MAX_TAGS_PER_LOG} tag. Lepas salah satu untuk memilih yang
          lain.
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerText: { flex: 1 },
  redetect: {
    minHeight: 44,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 44,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
  },
});
