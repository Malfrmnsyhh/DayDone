import React, { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type { CreateLogDto, TagItem } from '@daydone/shared';
import { LogForm } from '@/components/log-form';
import { ScreenState } from '@/components/ui/screen-state';
import { getTodayLocalDateString } from '@/lib/date';
import { resolvePreselectedTagIds } from '@/lib/tag-picker-logic';
import { useTags } from '@/lib/tags-api';
import {
  getLogDateConflict,
  type LogDateConflictInfo,
  resolveInitialFormDate,
  useCreateLog,
} from '@/lib/logs-api';

const NO_TAGS: TagItem[] = [];

export default function NewLogScreen() {
  const { date: requestedDate, tagId } = useLocalSearchParams<{
    date?: string | string[];
    tagId?: string | string[];
  }>();
  const router = useRouter();
  const createLog = useCreateLog();
  const tagsQuery = useTags();

  const initialDate = resolveInitialFormDate(
    requestedDate,
    getTodayLocalDateString(),
  );

  const [conflictError, setConflictError] =
    useState<LogDateConflictInfo | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleClearServerError = () => {
    setConflictError(null);
    setSubmitError(null);
  };

  const handleSubmit = async (data: CreateLogDto): Promise<boolean> => {
    handleClearServerError();

    try {
      const created = await createLog.mutateAsync(data);
      router.replace({ pathname: '/logs/[id]', params: { id: created.id } });
      return true;
    } catch (error: unknown) {
      const conflict = getLogDateConflict(error);
      if (conflict) {
        setConflictError(conflict);
        return false;
      }

      setSubmitError(
        error instanceof Error
          ? error.message
          : 'Gagal menyimpan logbook. Pastikan koneksi ke server aktif.',
      );
      return false;
    }
  };

  const handleOpenConflictLog = (existingLogId: string) => {
    router.replace({ pathname: '/logs/[id]', params: { id: existingLogId } });
  };

  // Form menunggu daftar tag: baseline `?tagId=` harus pasti sebelum form
  // mount, supaya pre-select tidak membuat form langsung dianggap kotor.
  if (tagsQuery.isLoading) {
    return <ScreenState variant="loading" message="Memuat tag..." />;
  }

  // Gagal memuat tag tidak memblokir menulis logbook. Konsekuensinya form
  // tanpa tag dan menyimpan `tagIds: []` (tidak ada auto-tag server).
  const tags = tagsQuery.data ?? NO_TAGS;

  return (
    <LogForm
      mode="create"
      tags={tags}
      initialTagIds={resolvePreselectedTagIds(tagId, tags)}
      initialDate={initialDate}
      isSubmitting={createLog.isPending}
      conflictError={conflictError}
      submitError={submitError}
      onClearServerError={handleClearServerError}
      onSubmit={handleSubmit}
      onOpenConflictLog={handleOpenConflictLog}
    />
  );
}
