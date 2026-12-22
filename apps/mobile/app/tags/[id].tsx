import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { LogHistoryCard } from '@/components/log-history-card';
import { TagDetailHeader } from '@/components/tags/tag-detail-header';
import { BentoCard } from '@/components/ui/bento-card';
import { PillButton } from '@/components/ui/pill-button';
import { ScreenState } from '@/components/ui/screen-state';
import { useLogsList } from '@/lib/logs-api';
import { useTags } from '@/lib/tags-api';
import { useTheme } from '@/lib/theme-context';

const SEARCH_DEBOUNCE_MS = 300;

export default function TagDetailScreen() {
  const { theme } = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const tagId = Array.isArray(id) ? id[0] : id;

  const tagsQuery = useTags();
  const tag = tagsQuery.data?.find((t) => t.id === tagId);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(
      () => setDebouncedSearch(searchInput.trim()),
      SEARCH_DEBOUNCE_MS,
    );
    return () => clearTimeout(timer);
  }, [searchInput]);

  const logsQuery = useLogsList(
    {
      tagId: tag?.id,
      search: debouncedSearch || undefined,
    },
    { enabled: Boolean(tag) },
  );
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = logsQuery;

  const logs = useMemo(
    () => logsQuery.data?.pages.flatMap((page) => page.data) ?? [],
    [logsQuery.data?.pages],
  );

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([tagsQuery.refetch(), logsQuery.refetch()]);
    } finally {
      if (isMountedRef.current) setIsRefreshing(false);
    }
  };

  const wrap = (child: React.ReactNode) => (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.colors.canvas }]}
      edges={['bottom']}
    >
      {child}
    </SafeAreaView>
  );

  if (tagsQuery.isLoading) {
    return wrap(<ScreenState variant="loading" message="Memuat koleksi tag..." />);
  }
  if (tagsQuery.isError) {
    return wrap(
      <ScreenState
        variant="error"
        title="Gagal Memuat Tag"
        message={
          tagsQuery.error instanceof Error
            ? tagsQuery.error.message
            : 'Periksa koneksi ke API backend lalu coba lagi.'
        }
        actionLabel="Coba Lagi"
        onAction={() => void tagsQuery.refetch()}
      />,
    );
  }
  if (!tag) {
    return wrap(
      <ScreenState
        variant="notFound"
        title="Tag Tidak Ditemukan"
        message="Tag ini mungkin sudah dihapus."
        actionLabel="Kembali"
        onAction={() => router.back()}
      />,
    );
  }

  return wrap(
    <FlatList
      data={logs}
      keyExtractor={(item) => item.id}
      renderItem={({ item, index }) => (
        <LogHistoryCard
          item={item}
          index={index}
          onPress={() =>
            router.push({ pathname: '/logs/[id]', params: { id: item.id } })
          }
        />
      )}
      contentContainerStyle={styles.list}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={() => void handleRefresh()}
          colors={[theme.colors.accent]}
          tintColor={theme.colors.accent}
        />
      }
      onEndReached={() => {
        if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
      }}
      onEndReachedThreshold={0.4}
      ListHeaderComponent={
        <View style={styles.header}>
          <TagDetailHeader
            tag={tag}
            search={searchInput}
            onSearchChange={setSearchInput}
            onWriteLog={() =>
              router.push({ pathname: '/logs/new', params: { tagId: tag.id } })
            }
          />
          {logsQuery.isLoading ? (
            <ActivityIndicator size="small" color={theme.colors.accent} />
          ) : null}
          {logsQuery.isError ? (
            <BentoCard variant="danger" accessibilityRole="alert">
              <Text style={[theme.typography.body, { color: theme.colors.dangerInk }]}>
                Gagal memuat logbook tag ini.
              </Text>
              <PillButton
                label="Coba Lagi"
                variant="secondary"
                onPress={() => void logsQuery.refetch()}
                accessibilityLabel="Coba lagi memuat logbook"
                style={styles.retry}
              />
            </BentoCard>
          ) : null}
        </View>
      }
      ListEmptyComponent={
        logsQuery.isLoading || logsQuery.isError ? undefined : (
          <BentoCard variant="white">
            <Text style={[theme.typography.label, { color: theme.colors.primary }]}>
              {debouncedSearch ? 'Catatan Tidak Ditemukan' : 'Belum Ada Logbook'}
            </Text>
            <Text
              style={[theme.typography.body, { color: theme.colors.muted, marginTop: 6 }]}
            >
              {debouncedSearch
                ? `Tidak ada logbook bertag ini yang cocok dengan "${debouncedSearch}".`
                : 'Logbook dengan tag ini akan muncul di sini.'}
            </Text>
          </BentoCard>
        )
      }
      ListFooterComponent={
        isFetchingNextPage ? <ActivityIndicator size="small" color={theme.colors.accent} /> : undefined
      }
    />,
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  list: { padding: 16, gap: 12 },
  header: { gap: 12 },
  retry: { marginTop: 12 },
});
