import { Pressable, StyleSheet, Text, View } from 'react-native';
import { TAG_COLORS, type TagColor } from '@daydone/shared';

import { getTagColorTokens, TAG_COLOR_LABELS } from '@/lib/tag-colors';
import { useTheme } from '@/lib/theme-context';

export interface TagColorPickerProps {
  value: TagColor;
  onChange: (color: TagColor) => void;
  disabled?: boolean;
}

/** Radiogroup 5 warna tag. */
export function TagColorPicker({
  value,
  onChange,
  disabled = false,
}: TagColorPickerProps) {
  const { theme } = useTheme();

  return (
    <View accessibilityRole="radiogroup" style={styles.row}>
      {TAG_COLORS.map((color) => {
        const tokens = getTagColorTokens(color, theme.colors);
        const selected = color === value;
        return (
          <Pressable
            key={color}
            onPress={() => onChange(color)}
            disabled={disabled}
            accessibilityRole="radio"
            accessibilityLabel={`Warna ${TAG_COLOR_LABELS[color]}`}
            accessibilityState={{ selected, disabled }}
            style={({ pressed }) => [
              styles.item,
              {
                backgroundColor: tokens.background,
                borderRadius: theme.radius.pill,
                borderWidth: selected ? 2 : StyleSheet.hairlineWidth,
                borderColor: selected
                  ? theme.colors.borderStrong
                  : theme.colors.borderDefault,
                opacity: disabled ? 0.55 : pressed ? 0.8 : 1,
              },
            ]}
          >
            <Text style={[theme.typography.caption, { color: tokens.ink }]}>
              {TAG_COLOR_LABELS[color]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  item: {
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
