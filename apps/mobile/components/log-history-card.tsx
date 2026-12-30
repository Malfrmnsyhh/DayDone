import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import type { LogListItem } from '@daydone/shared';

import { TagBadge } from '@/components/tags/tag-badge';
import { BentoCard } from '@/components/ui/bento-card';
import { formatDateIndonesian, formatShortDateIndonesian } from '@/lib/date';
import { useTheme } from '@/lib/theme-context';

/** Warna date pill bergantian supaya daftar tidak terasa monoton. */
const DATE_PILL_VARIANTS = ['sky', 'amber', 'lilac'] as const;
const MAX_VISIBLE_TAGS = 3;

/**
 * Kartu satu logbook di daftar. Komponen terpisah agar tiap kartu punya state
 * `failedUrl` sendiri: URL thumbnail yang gagal dimuat tidak dicoba ulang tanpa
 * henti, dan otomatis dicoba lagi bila signed URL baru datang dari refetch.
 */
export function LogHistoryCard({
  item,
  index,
  onPress,
}: {
  item: LogListItem;
  index: number;
  onPress: () => void;
}) {
  const { theme } = useTheme();
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  const pillVariant = DATE_PILL_VARIANTS[index % DATE_PILL_VARIANTS.length];
  const pillPalette = {
    sky: {
      bg: theme.colors.bentoSky,
      border: theme.colors.bentoSkyBorder,
      ink: theme.colors.bentoSkyInk,
    },
    amber: {
      bg: theme.colors.bentoAmber,
      border: theme.colors.bentoAmberBorder,
      ink: theme.colors.bentoAmberInk,
    },
    lilac: {
      bg: theme.colors.bentoLilac,
      border: theme.colors.bentoLilacBorder,
      ink: theme.colors.bentoLilacInk,
    },
  }[pillVariant];

  const thumbnailUrl = item.firstAttachmentThumbnailUrl;
  const hasPhotos = item.attachmentCount > 0;
  const canShowImage = Boolean(thumbnailUrl) && failedUrl !== thumbnailUrl;
  // Data lama/cache bisa tanpa `tags`.
  const tags = item.tags ?? [];

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Buka logbook tanggal ${formatDateIndonesian(item.date)}`}
      style={({ pressed }) => [{ opacity: pressed ? 0.85 : 1 }]}
    >
      <BentoCard variant="white">
        <View style={styles.cardRow}>
          <View style={styles.cardBody}>
            <View
              style={[
                styles.datePill,
                {
                  backgroundColor: pillPalette.bg,
                  borderColor: pillPalette.border,
                  borderWidth: 1,
                  borderRadius: theme.radius.pill,
                },
              ]}
            >
              <Text
                style={[
                  theme.typography.caption,
                  { color: pillPalette.ink },
                ]}
              >
                {formatShortDateIndonesian(item.date)}
              </Text>
            </View>

            <Text
              numberOfLines={2}
              style={[
                theme.typography.body,
                { color: theme.colors.primary, marginTop: 8 },
              ]}
            >
              {item.descriptionSnippet}
            </Text>

            {tags.length > 0 ? (
              <View style={styles.tagRow}>
                {tags.slice(0, MAX_VISIBLE_TAGS).map((tag) => (
                  <TagBadge key={tag.id} tag={tag} />
                ))}
                {tags.length > MAX_VISIBLE_TAGS ? (
                  <Text
                    style={[
                      theme.typography.caption,
                      { color: theme.colors.muted },
                    ]}
                  >
                    +{tags.length - MAX_VISIBLE_TAGS}
                  </Text>
                ) : null}
              </View>
            ) : null}

            <View style={styles.metaRow}>
              <MaterialIcons
                name={hasPhotos ? 'photo' : 'image-not-supported'}
                size={14}
                color={theme.colors.muted}
              />
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.muted },
                ]}
              >
                {hasPhotos
                  ? `${item.attachmentCount} foto terlampir`
                  : 'Tanpa foto'}
              </Text>
            </View>
          </View>

          {hasPhotos ? (
            <View
              style={[
                styles.cardThumbnail,
                {
                  borderRadius: theme.radius.md,
                  backgroundColor: theme.colors.surfaceSubtle,
                },
              ]}
            >
              {canShowImage ? (
                <Image
                  source={{ uri: thumbnailUrl ?? undefined }}
                  style={styles.thumbnailImage}
                  resizeMode="cover"
                  accessibilityIgnoresInvertColors
                  onError={() => setFailedUrl(thumbnailUrl)}
                />
              ) : (
                <MaterialIcons
                  name="photo"
                  size={24}
                  color={theme.colors.muted}
                />
              )}
              {item.attachmentCount > 1 ? (
                <View
                  style={[
                    styles.thumbnailBadge,
                    {
                      backgroundColor: 'rgba(15, 23, 42, 0.78)',
                      borderRadius: theme.radius.pill,
                    },
                  ]}
                >
                  <Text
                    style={[
                      theme.typography.caption,
                      { color: theme.colors.onSolid },
                    ]}
                  >
                    +{item.attachmentCount - 1}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      </BentoCard>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cardRow: {
    flexDirection: 'row',
    gap: 12,
  },
  cardBody: {
    flex: 1,
  },
  datePill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  cardThumbnail: {
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },
  thumbnailBadge: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
});
