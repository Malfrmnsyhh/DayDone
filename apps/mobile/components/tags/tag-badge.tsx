import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { TagSummary } from '@daydone/shared';

import { getTagColorTokens } from '@/lib/tag-colors';
import { useTheme } from '@/lib/theme-context';

export interface TagBadgeProps {
  tag: Pick<TagSummary, 'name' | 'color'>;
  /** Bila ada, badge menjadi tombol (target sentuh 44px). */
  onPress?: () => void;
  accessibilityLabel?: string;
}

/** Pill pastel tag. Statis (`View`) tanpa `onPress`, interaktif dengan `onPress`. */
export function TagBadge({ tag, onPress, accessibilityLabel }: TagBadgeProps) {
  const { theme } = useTheme();
  const tokens = getTagColorTokens(tag.color, theme.colors);

  const pill = (
    <View
      style={[
        styles.pill,
        {
          backgroundColor: tokens.background,
          borderColor: tokens.border,
          borderWidth: 1,
          borderRadius: theme.radius.pill,
        },
      ]}
    >
      <View style={[styles.dot, { backgroundColor: tokens.dot }]} />
      <Text
        numberOfLines={1}
        style={[theme.typography.caption, styles.name, { color: tokens.ink }]}
      >
        {tag.name}
      </Text>
    </View>
  );

  if (!onPress) return pill;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? `Buka koleksi tag ${tag.name}`}
      style={({ pressed }) => [styles.touch, { opacity: pressed ? 0.8 : 1 }]}
    >
      {pill}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignSelf: 'flex-start',
    maxWidth: 200,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  name: { flexShrink: 1 },
  touch: { minHeight: 44, justifyContent: 'center' },
});
