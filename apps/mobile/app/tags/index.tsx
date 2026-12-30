import React, { useEffect, useRef, useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { MAX_TAGS_PER_USER, type TagItem } from '@daydone/shared';

import { TagCollectionCard } from '@/components/tags/tag-collection-card';
import { TagFormModal } from '@/components/tags/tag-form-modal';
import { BentoCard } from '@/components/ui/bento-card';
import { PillButton } from '@/components/ui/pill-button';
import { ScreenState } from '@/components/ui/screen-state';
import { useDeleteTag, useTags } from '@/lib/tags-api';
import { useTheme } from '@/lib/theme-context';

export default function TagsScreen() {
  const { theme } = useTheme();
  const router = useRouter();
  const { data: tags, isLoading, isError, error, refetch } = useTags();
  const deleteTag = useDeleteTag();

  // `null` = tertutup, `'new'` = buat, TagItem = ubah.
  const [editing, setEditing] = useState<TagItem | 'new' | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const isMountedRef = useRef(true);
  const isDeletingRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const count = tags?.length ?? 0;
  const isFull = count >= MAX_TAGS_PER_USER;

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refetch();
    } finally {
      if (isMountedRef.current) setIsRefreshing(false);
    }
  };

  const runDelete = (tag: TagItem) => {
    if (isDeletingRef.current) return;
    isDeletingRef.current = true;
    deleteTag
      .mutateAsync(tag.id)
      .catch((err: unknown) => {
        if (!isMountedRef.current) return;
        Alert.alert(
          'Gagal menghapus tag',
          err instanceof Error ? err.message : 'Coba lagi nanti.',
        );
      })
      .finally(() => {
        isDeletingRef.current = false;
      });
  };

  const confirmDelete = (tag: TagItem) => {
    Alert.alert(
      `Hapus tag "${tag.name}"?`,
      'Menghapus tag tidak menghapus logbook. Tag hanya dilepas dari logbook yang memakainya.',
      [
        { text: 'Batal', style: 'cancel' },
        { text: 'Hapus', style: 'destructive', onPress: () => runDelete(tag) },
      ],
    );
  };

  const wrap = (child: React.ReactNode) => (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.colors.canvas }]}
      edges={['bottom']}
    >
      {child}
    </SafeAreaView>
  );

  if (isLoading) {
    return wrap(<ScreenState variant="loading" message="Memuat tag..." />);
  }

  if (isError || !tags) {
    return wrap(
      <ScreenState
        variant="error"
        title="Gagal Memuat Tag"
        message={
          error instanceof Error
            ? error.message
            : 'Periksa koneksi ke API backend lalu coba lagi.'
        }
        actionLabel="Coba Lagi"
        onAction={() => void refetch()}
      />,
    );
  }

  return wrap(
    <>
      <FlatList
        data={tags}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TagCollectionCard
            tag={item}
            deleting={deleteTag.isPending}
            onOpen={() =>
              router.push({ pathname: '/tags/[id]', params: { id: item.id } })
            }
            onEdit={() => setEditing(item)}
            onDelete={() => confirmDelete(item)}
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
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={[theme.typography.title, { color: theme.colors.primary }]}>
                Tag Saya
              </Text>
              <Text
                accessibilityLiveRegion="polite"
                style={[theme.typography.caption, { color: theme.colors.muted }]}
              >
                {count} / {MAX_TAGS_PER_USER} tag{isFull ? ' (batas tercapai)' : ''}
              </Text>
            </View>
            <PillButton
              label="Buat Tag"
              variant="dark"
              disabled={isFull}
              onPress={() => setEditing('new')}
              accessibilityLabel="Buat tag baru"
              icon={
                <MaterialIcons
                  name="add"
                  size={16}
                  color={theme.colors.actionPrimaryInk}
                />
              }
            />
          </View>
        }
        ListEmptyComponent={
          <BentoCard variant="white">
            <Text style={[theme.typography.label, { color: theme.colors.primary }]}>
              Belum Ada Tag
            </Text>
            <Text
              style={[theme.typography.body, { color: theme.colors.muted, marginTop: 6 }]}
            >
              Buat tag dengan kata kunci agar logbook dikelompokkan otomatis.
            </Text>
          </BentoCard>
        }
      />
      {editing ? (
        <TagFormModal
          tag={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </>,
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  list: { padding: 16, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  headerText: { flex: 1 },
});
