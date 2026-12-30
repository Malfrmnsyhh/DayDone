import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import type { TagItem } from '@daydone/shared';

import { getTagColorTokens } from '@/lib/tag-colors';
import { useTheme } from '@/lib/theme-context';

export interface TagFilterStripProps {
  tags: readonly TagItem[];
  /** `undefined` = Semua. */
  selectedId: string | undefined;
  onSelect: (id: string | undefined) => void;
}

/** Strip chip horizontal: Semua + tag milik user. */
export function TagFilterStrip({
  tags,
  selectedId,
  onSelect,
}: TagFilterStripProps) {
  const { theme } = useTheme();

  const chip = (
    key: string,
    label: string,
    selected: boolean,
    background: string,
    ink: string,
    onPress: () => void,
  ) => (
    <Pressable
      key={key}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Filter tag ${label}`}
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: background,
          borderColor: selected
            ? theme.colors.selectedBorder
            : theme.colors.borderDefault,
          borderRadius: theme.radius.pill,
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      <Text style={[theme.typography.label, { color: ink }]}>{label}</Text>
    </Pressable>
  );

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      keyboardShouldPersistTaps="handled"
    >
      {chip(
        'all',
        'Semua',
        selectedId === undefined,
        selectedId === undefined ? theme.colors.selectedBg : theme.colors.card,
        selectedId === undefined ? theme.colors.selectedInk : theme.colors.primary,
        () => onSelect(undefined),
      )}
      {tags.map((tag) => {
        const selected = tag.id === selectedId;
        const tokens = getTagColorTokens(tag.color, theme.colors);
        return chip(
          tag.id,
          tag.name,
          selected,
          selected ? tokens.background : theme.colors.card,
          selected ? tokens.ink : theme.colors.primary,
          () => onSelect(selected ? undefined : tag.id),
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: 8, paddingVertical: 2 },
  chip: {
    minHeight: 44,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
});
