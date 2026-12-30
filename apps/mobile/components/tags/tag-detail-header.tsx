import { StyleSheet, Text, TextInput, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import type { TagItem } from '@daydone/shared';

import {
  bentoVariantForTag,
  keywordSummary,
} from '@/components/tags/tag-collection-card';
import { BentoCard } from '@/components/ui/bento-card';
import { PillButton } from '@/components/ui/pill-button';
import { getTagColorTokens } from '@/lib/tag-colors';
import { useTheme } from '@/lib/theme-context';

export interface TagDetailHeaderProps {
  tag: TagItem;
  search: string;
  onSearchChange: (value: string) => void;
  onWriteLog: () => void;
}

/** Kartu pastel info tag + tombol tulis logbook + kolom pencarian. */
export function TagDetailHeader({
  tag,
  search,
  onSearchChange,
  onWriteLog,
}: TagDetailHeaderProps) {
  const { theme } = useTheme();
  const tokens = getTagColorTokens(tag.color, theme.colors);

  return (
    <View style={styles.wrap}>
      <BentoCard variant={bentoVariantForTag(tag.color)} rounded="hero">
        <Text style={[theme.typography.display, { color: tokens.ink }]}>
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
          style={[
            theme.typography.caption,
            { color: tokens.ink, opacity: 0.85, marginTop: 4 },
          ]}
        >
          Kata kunci: {keywordSummary(tag.keywords)}
        </Text>
        <PillButton
          label="Tulis Logbook"
          variant="dark"
          onPress={onWriteLog}
          accessibilityLabel={`Tulis logbook baru dengan tag ${tag.name}`}
          style={styles.cta}
          icon={
            <MaterialIcons
              name="add"
              size={16}
              color={theme.colors.actionPrimaryInk}
            />
          }
        />
      </BentoCard>
      <View
        style={[
          styles.searchRow,
          {
            backgroundColor: theme.colors.card,
            borderRadius: theme.radius.pill,
            borderColor: theme.colors.borderSubtle,
          },
        ]}
      >
        <MaterialIcons name="search" size={18} color={theme.colors.muted} />
        <TextInput
          style={[
            styles.searchInput,
            theme.typography.body,
            { color: theme.colors.primary },
          ]}
          value={search}
          onChangeText={onSearchChange}
          placeholder="Cari di koleksi ini..."
          placeholderTextColor={theme.colors.muted}
          autoCapitalize="none"
          autoCorrect={false}
          accessibilityLabel="Cari logbook dalam tag"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  cta: { marginTop: 12 },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    borderWidth: StyleSheet.hairlineWidth,
    minHeight: 46,
  },
  searchInput: { flex: 1, paddingVertical: 10 },
});
