import { StyleSheet, Text, View, Pressable } from 'react-native';
import type { TagItem } from '@daydone/shared';

import { BentoCard, type BentoVariant } from '@/components/ui/bento-card';
import { PillButton } from '@/components/ui/pill-button';
import { getTagColorTokens } from '@/lib/tag-colors';
import { useTheme } from '@/lib/theme-context';

const KEYWORD_SUMMARY_COUNT = 4;

/** Nama warna tag sama dengan nama varian BentoCard pastel. */
export const bentoVariantForTag = (color: string): BentoVariant =>
  color === 'amber' ||
  color === 'sky' ||
  color === 'lilac' ||
  color === 'emerald'
    ? color
    : 'periwinkle';

export const keywordSummary = (keywords: readonly string[]): string => {
  if (keywords.length === 0) return 'Belum ada kata kunci';
  const shown = keywords.slice(0, KEYWORD_SUMMARY_COUNT).join(', ');
  const rest = keywords.length - KEYWORD_SUMMARY_COUNT;
  return rest > 0 ? `${shown} +${rest}` : shown;
};

export interface TagCollectionCardProps {
  tag: TagItem;
  deleting: boolean;
  onOpen: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

/**
 * Kartu tag pastel. Area isi dan baris aksi adalah saudara (bukan bersarang),
 * jadi tidak ada `Pressable` di dalam `Pressable`.
 */
export function TagCollectionCard({
  tag,
  deleting,
  onOpen,
  onEdit,
  onDelete,
}: TagCollectionCardProps) {
  const { theme } = useTheme();
  const tokens = getTagColorTokens(tag.color, theme.colors);

  return (
    <BentoCard variant={bentoVariantForTag(tag.color)}>
      <Pressable
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={`Buka koleksi tag ${tag.name}, ${tag.logCount} logbook`}
        style={({ pressed }) => [styles.body, { opacity: pressed ? 0.85 : 1 }]}
      >
        <Text style={[theme.typography.title, { color: tokens.ink }]}>
          {tag.name}
        </Text>
        <Text
          style={[
            theme.typography.label,
            { color: tokens.ink, marginTop: 4 },
          ]}
        >
          {tag.logCount} logbook
        </Text>
        <Text
          numberOfLines={2}
          style={[
            theme.typography.caption,
            { color: tokens.ink, opacity: 0.85, marginTop: 4 },
          ]}
        >
          {keywordSummary(tag.keywords)}
        </Text>
      </Pressable>
      <View style={styles.actions}>
        <PillButton
          label="Ubah"
          variant="secondary"
          onPress={onEdit}
          accessibilityLabel={`Ubah tag ${tag.name}`}
        />
        <PillButton
          label="Hapus"
          variant="danger"
          disabled={deleting}
          onPress={onDelete}
          accessibilityLabel={`Hapus tag ${tag.name}`}
        />
      </View>
    </BentoCard>
  );
}

const styles = StyleSheet.create({
  body: { minHeight: 44 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 12 },
});
