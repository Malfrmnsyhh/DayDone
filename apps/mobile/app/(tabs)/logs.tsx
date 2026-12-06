import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import type { LogListItem } from '@daydone/shared';

import { DOCK_SCROLL_CLEARANCE } from '@/components/navigation/floating-dock';
import { BentoCard } from '@/components/ui/bento-card';
import { PillButton } from '@/components/ui/pill-button';
import {
  formatDateIndonesian,
  formatShortDateIndonesian,
  isValidDateString,
} from '@/lib/date';
import { useLogsList } from '@/lib/logs-api';
import { useTheme } from '@/lib/theme-context';

const SEARCH_DEBOUNCE_MS = 300;

/** Warna date pill bergantian supaya daftar tidak terasa monoton. */
const DATE_PILL_VARIANTS = ['sky', 'amber', 'lilac'] as const;

/**
 * Kartu satu logbook di daftar. Komponen terpisah agar tiap kartu punya state
 * `failedUrl` sendiri: URL thumbnail yang gagal dimuat tidak dicoba ulang tanpa
 * henti, dan otomatis dicoba lagi bila signed URL baru datang dari refetch.
 */
function LogHistoryCard({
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
  const pillBackground = {
    sky: theme.colors.bentoSky,
    amber: theme.colors.bentoAmber,
    lilac: theme.colors.bentoLilac,
  }[pillVariant];

  const thumbnailUrl = item.firstAttachmentThumbnailUrl;
  const hasPhotos = item.attachmentCount > 0;
  const canShowImage = Boolean(thumbnailUrl) && failedUrl !== thumbnailUrl;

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
                  backgroundColor: pillBackground,
                  borderRadius: theme.radius.pill,
                },
              ]}
            >
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.primary },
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
                      backgroundColor: theme.colors.dock,
                      borderRadius: theme.radius.pill,
                    },
                  ]}
                >
                  <Text
                    style={[
                      theme.typography.caption,
                      { color: theme.colors.dockActive },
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

export default function LogsScreen() {
  const { theme } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ from?: string; to?: string }>();

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [dateRange, setDateRange] = useState<{
    from?: string;
    to?: string;
  }>({});

  // Terima filter tanggal dari Weekly Date Strip di Beranda. Tanggal yang
  // tidak valid diabaikan supaya query tidak pernah dikirim rusak ke API.
  useEffect(() => {
    const from = isValidDateString(params.from ?? '') ? params.from : undefined;
    const to = isValidDateString(params.to ?? '') ? params.to : undefined;

    if (from || to) {
      setDateRange({ from, to });
    }
  }, [params.from, params.to]);

  // Debounce input pencarian 300ms agar tidak memanggil API di setiap ketikan huruf
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [searchInput]);

  const {
    data,
    isLoading,
    isError,
    error,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    refetch,
  } = useLogsList({
    search: debouncedSearch || undefined,
    from: dateRange.from,
    to: dateRange.to,
  });

  const logs = useMemo(
    () => data?.pages.flatMap((page) => page.data) ?? [],
    [data?.pages],
  );
  const totalCount = data?.pages[0]?.meta.total ?? 0;
  const hasDateFilter = Boolean(dateRange.from || dateRange.to);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refetch();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleEndReached = () => {
    if (hasNextPage && !isFetchingNextPage) {
      void fetchNextPage();
    }
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setDebouncedSearch('');
  };

  const handleClearDateFilter = () => {
    setDateRange({});
    // Bersihkan juga params rute agar efek di atas tidak memasang ulang filter.
    router.setParams({ from: undefined, to: undefined });
  };

  const renderLogItem = ({
    item,
    index,
  }: {
    item: LogListItem;
    index: number;
  }) => (
    <LogHistoryCard
      item={item}
      index={index}
      onPress={() =>
        router.push({ pathname: '/logs/[id]', params: { id: item.id } })
      }
    />
  );

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.colors.canvas }]}
      edges={['top']}
    >
      <View style={styles.header}>
        <View style={styles.headerTitleRow}>
          <View style={styles.headerLeft}>
            <Text
              style={[
                theme.typography.title,
                { color: theme.colors.primary },
              ]}
            >
              Riwayat Logbook
            </Text>
            {!isLoading && !isError ? (
              <View
                style={[
                  styles.countBadge,
                  {
                    backgroundColor: theme.colors.surfaceSubtle,
                    borderRadius: theme.radius.pill,
                  },
                ]}
              >
                <Text
                  style={[
                    theme.typography.caption,
                    { color: theme.colors.secondary },
                  ]}
                >
                  {totalCount} Catatan
                </Text>
              </View>
            ) : null}
          </View>

          <PillButton
            label="Buat"
            variant="dark"
            onPress={() => router.push('/logs/new')}
            accessibilityLabel="Buat logbook baru"
            icon={
              <MaterialIcons
                name="add"
                size={16}
                color={theme.colors.dockActive}
              />
            }
          />
        </View>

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
            value={searchInput}
            onChangeText={setSearchInput}
            placeholder="Cari isi catatan logbook..."
            placeholderTextColor={theme.colors.muted}
            returnKeyType="search"
            autoCapitalize="none"
            autoCorrect={false}
            accessibilityLabel="Cari logbook"
          />
          {searchInput.length > 0 ? (
            <Pressable
              onPress={handleClearSearch}
              accessibilityRole="button"
              accessibilityLabel="Hapus teks pencarian"
              style={styles.inlineClear}
            >
              <MaterialIcons
                name="close"
                size={18}
                color={theme.colors.muted}
              />
            </Pressable>
          ) : null}
        </View>

        {hasDateFilter ? (
          <Pressable
            onPress={handleClearDateFilter}
            accessibilityRole="button"
            accessibilityLabel="Hapus filter tanggal"
            style={({ pressed }) => [
              styles.filterChip,
              {
                backgroundColor: theme.colors.bentoSky,
                borderRadius: theme.radius.pill,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Text
              style={[
                theme.typography.caption,
                { color: theme.colors.primary },
              ]}
            >
              {dateRange.from === dateRange.to && dateRange.from
                ? formatShortDateIndonesian(dateRange.from)
                : `${dateRange.from ?? '...'} s.d. ${dateRange.to ?? '...'}`}
            </Text>
            <MaterialIcons
              name="close"
              size={14}
              color={theme.colors.primary}
            />
          </Pressable>
        ) : null}
      </View>

      {isLoading ? (
        <View style={styles.stateContainer}>
          <ActivityIndicator size="large" color={theme.colors.accent} />
          <Text style={[theme.typography.body, { color: theme.colors.muted }]}>
            Memuat daftar logbook...
          </Text>
        </View>
      ) : isError ? (
        <View style={styles.stateContainer}>
          <BentoCard variant="danger" elevated={0}>
            <Text
              style={[
                theme.typography.label,
                { color: theme.colors.dangerInk },
              ]}
            >
              Gagal Memuat Logbook
            </Text>
            <Text
              style={[
                theme.typography.body,
                { color: theme.colors.dangerInk, marginTop: 6 },
              ]}
            >
              {error instanceof Error
                ? error.message
                : 'Periksa koneksi ke API backend lalu coba lagi.'}
            </Text>
            <PillButton
              label="Coba Lagi"
              variant="secondary"
              onPress={() => refetch()}
              accessibilityLabel="Coba lagi memuat daftar logbook"
              style={styles.stateButton}
            />
          </BentoCard>
        </View>
      ) : (
        <FlatList
          data={logs}
          keyExtractor={(item) => item.id}
          renderItem={renderLogItem}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: DOCK_SCROLL_CLEARANCE },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              colors={[theme.colors.accent]}
              tintColor={theme.colors.accent}
            />
          }
          onEndReached={handleEndReached}
          onEndReachedThreshold={0.4}
          ListEmptyComponent={
            <BentoCard variant="white">
              <Text
                style={[
                  theme.typography.label,
                  { color: theme.colors.primary },
                ]}
              >
                {debouncedSearch || hasDateFilter
                  ? 'Catatan Tidak Ditemukan'
                  : 'Belum Ada Logbook'}
              </Text>
              <Text
                style={[
                  theme.typography.body,
                  { color: theme.colors.muted, marginTop: 6 },
                ]}
              >
                {debouncedSearch
                  ? `Tidak ada logbook yang cocok dengan kata kunci "${debouncedSearch}".`
                  : hasDateFilter
                    ? 'Tidak ada logbook pada rentang tanggal yang dipilih.'
                    : 'Logbook yang kamu buat akan muncul di sini berurutan dari tanggal terbaru.'}
              </Text>
              {debouncedSearch.length > 0 ? (
                <PillButton
                  label="Reset Pencarian"
                  variant="secondary"
                  onPress={handleClearSearch}
                  accessibilityLabel="Reset pencarian"
                  style={styles.stateButton}
                />
              ) : hasDateFilter ? (
                <PillButton
                  label="Hapus Filter Tanggal"
                  variant="secondary"
                  onPress={handleClearDateFilter}
                  accessibilityLabel="Hapus filter tanggal"
                  style={styles.stateButton}
                />
              ) : (
                <PillButton
                  label="Buat Logbook"
                  variant="dark"
                  onPress={() => router.push('/logs/new')}
                  accessibilityLabel="Buat logbook baru"
                  style={styles.stateButton}
                />
              )}
            </BentoCard>
          }
          ListFooterComponent={
            isFetchingNextPage ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator size="small" color={theme.colors.accent} />
                <Text
                  style={[
                    theme.typography.caption,
                    { color: theme.colors.muted },
                  ]}
                >
                  Memuat lebih banyak...
                </Text>
              </View>
            ) : hasNextPage ? (
              <PillButton
                label="Muat Lebih Banyak"
                variant="secondary"
                fullWidth
                onPress={handleEndReached}
                accessibilityLabel="Muat halaman logbook berikutnya"
                style={styles.stateButton}
              />
            ) : undefined
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 12,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerLeft: {
    flex: 1,
    gap: 6,
  },
  countBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    borderWidth: StyleSheet.hairlineWidth,
    minHeight: 46,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
  },
  inlineClear: {
    padding: 4,
  },
  filterChip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    minHeight: 32,
  },
  listContent: {
    padding: 16,
    gap: 12,
  },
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
  stateContainer: {
    padding: 16,
    alignItems: 'center',
    gap: 10,
  },
  stateButton: {
    marginTop: 12,
  },
  footerLoader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
  },
});
