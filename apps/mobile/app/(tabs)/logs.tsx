import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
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

import { LogHistoryCard } from '@/components/log-history-card';
import { DOCK_SCROLL_CLEARANCE } from '@/components/navigation/floating-dock';
import { TagFilterStrip } from '@/components/tags/tag-filter-strip';
import { BentoCard } from '@/components/ui/bento-card';
import { PillButton } from '@/components/ui/pill-button';
import { formatShortDateIndonesian, isValidDateString } from '@/lib/date';
import { useLogsList } from '@/lib/logs-api';
import { useTags } from '@/lib/tags-api';
import { useTheme } from '@/lib/theme-context';

const SEARCH_DEBOUNCE_MS = 300;

export default function LogsScreen() {
  const { theme } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ from?: string; to?: string }>();

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedTagId, setSelectedTagId] = useState<string | undefined>();
  const tagsQuery = useTags();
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
    tagId: selectedTagId,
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

          <View style={styles.headerActions}>
            <PillButton
              label="Tag"
              variant="secondary"
              onPress={() => router.push('/tags/index')}
              accessibilityLabel="Kelola tag dan kategori"
              icon={
                <MaterialIcons
                  name="sell"
                  size={16}
                  color={theme.colors.primary}
                />
              }
            />
            <PillButton
              label="Buat"
              variant="dark"
              onPress={() => router.push('/logs/new')}
              accessibilityLabel="Buat logbook baru"
              icon={
                <MaterialIcons
                  name="add"
                  size={16}
                  color={theme.colors.actionPrimaryInk}
                />
              }
            />
          </View>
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

        {tagsQuery.data && tagsQuery.data.length > 0 ? (
          <TagFilterStrip
            tags={tagsQuery.data}
            selectedId={selectedTagId}
            onSelect={setSelectedTagId}
          />
        ) : null}

        {hasDateFilter ? (
          <Pressable
            onPress={handleClearDateFilter}
            accessibilityRole="button"
            accessibilityLabel="Hapus filter tanggal"
            style={({ pressed }) => [
              styles.filterChip,
              {
                backgroundColor: theme.colors.bentoSky,
                borderColor: theme.colors.bentoSkyBorder,
                borderWidth: 1,
                borderRadius: theme.radius.pill,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Text
              style={[
                theme.typography.caption,
                { color: theme.colors.bentoSkyInk },
              ]}
            >
              {dateRange.from === dateRange.to && dateRange.from
                ? formatShortDateIndonesian(dateRange.from)
                : `${dateRange.from ?? '...'} s.d. ${dateRange.to ?? '...'}`}
            </Text>
            <MaterialIcons
              name="close"
              size={14}
              color={theme.colors.bentoSkyInk}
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
                {debouncedSearch || hasDateFilter || selectedTagId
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
                    : selectedTagId
                      ? 'Belum ada logbook dengan tag ini. Pilih Semua untuk melihat seluruh catatan.'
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
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
