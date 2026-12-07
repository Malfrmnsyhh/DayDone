import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type { CreateLogDto, TagItem } from '@daydone/shared';
import { LogForm } from '@/components/log-form';
import { ScreenState } from '@/components/ui/screen-state';
import { useTags } from '@/lib/tags-api';
import { useTheme } from '@/lib/theme-context';
import {
  getLogDateConflict,
  isNotFoundError,
  type LogDateConflictInfo,
  useLogDetail,
  useUpdateLog,
} from '@/lib/logs-api';

const NO_TAGS: TagItem[] = [];

export default function EditLogScreen() {
  const { theme } = useTheme();
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const logId = Array.isArray(id) ? id[0] : id;
  const router = useRouter();

  const {
    data: detailLog,
    isLoading,
    isError,
    error,
    refetch,
  } = useLogDetail(logId);
  const updateLog = useUpdateLog();
  const tagsQuery = useTags();

  const [conflictError, setConflictError] =
    useState<LogDateConflictInfo | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleClearServerError = () => {
    setConflictError(null);
    setSubmitError(null);
  };

  const handleSubmit = async (data: CreateLogDto): Promise<boolean> => {
    if (!logId) return false;
    handleClearServerError();

    try {
      const updated = await updateLog.mutateAsync({
        id: logId,
        dto: {
          date: data.date,
          description: data.description,
          // Selalu eksplisit (termasuk []): tak ada auto-tag ulang di server.
          tagIds: data.tagIds,
        },
      });
      router.replace({ pathname: '/logs/[id]', params: { id: updated.id } });
      return true;
    } catch (err: unknown) {
      const conflict = getLogDateConflict(err);
      if (conflict) {
        setConflictError(conflict);
        return false;
      }

      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan perubahan. Pastikan koneksi ke server aktif.',
      );
      return false;
    }
  };

  const handleOpenConflictLog = (existingLogId: string) => {
    router.replace({ pathname: '/logs/[id]', params: { id: existingLogId } });
  };

  if (isLoading || tagsQuery.isLoading) {
    return (
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: theme.colors.canvas }]}
        edges={['bottom']}
      >
        <ScreenState variant="loading" message="Memuat data logbook..." />
      </SafeAreaView>
    );
  }

  if (isError && isNotFoundError(error)) {
    return (
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: theme.colors.canvas }]}
        edges={['bottom']}
      >
        <ScreenState
          variant="notFound"
          title="Logbook Tidak Ditemukan"
          message="Logbook yang ingin kamu ubah mungkin sudah dihapus."
          actionLabel="Kembali"
          onAction={() => router.back()}
        />
      </SafeAreaView>
    );
  }

  if (isError || !detailLog) {
    return (
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: theme.colors.canvas }]}
        edges={['bottom']}
      >
        <ScreenState
          variant="error"
          title="Gagal Memuat Logbook"
          message={
            error instanceof Error
              ? error.message
              : 'Terjadi kesalahan saat menghubungi server.'
          }
          actionLabel="Coba Lagi"
          onAction={() => refetch()}
        />
      </SafeAreaView>
    );
  }

  return (
    <LogForm
      key={detailLog.id}
      mode="edit"
      tags={tagsQuery.data ?? NO_TAGS}
      initialTagIds={(detailLog.tags ?? []).map((tag) => tag.id)}
      initialDate={detailLog.date}
      initialDescription={detailLog.description}
      isSubmitting={updateLog.isPending}
      conflictError={conflictError}
      submitError={submitError}
      onClearServerError={handleClearServerError}
      onSubmit={handleSubmit}
      onOpenConflictLog={handleOpenConflictLog}
    />
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
});
