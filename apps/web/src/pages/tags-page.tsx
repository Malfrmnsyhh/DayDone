import { MAX_TAGS_PER_USER, type TagItem } from '@daydone/shared';
import { Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ApiError } from '../api/api-error.js';
import { useDeleteTag, useTags } from '../api/tags.js';
import { ConfirmModal } from '../components/common/confirm-modal.js';
import { ErrorState } from '../components/common/error-state.js';
import { TagCollectionCard } from '../components/tags/tag-collection-card.js';
import { TagFormModal } from '../components/tags/tag-form-modal.js';
import { TagsEmptyState, TagsSkeleton } from '../components/tags/tags-states.js';
import { Badge } from '../components/ui/badge.js';
import { Button } from '../components/ui/button.js';

export function TagsPage() {
  const { data, isLoading, isError, refetch } = useTags();
  const deleteMutation = useDeleteTag();

  const [formState, setFormState] = useState<{ open: boolean; tag: TagItem | null }>({
    open: false,
    tag: null,
  });
  const [tagToDelete, setTagToDelete] = useState<TagItem | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const tags = Array.isArray(data) ? data : [];
  const isFull = tags.length >= MAX_TAGS_PER_USER;

  const handleConfirmDelete = async () => {
    if (!tagToDelete || deleteMutation.isPending) return;
    setDeleteError(null);
    try {
      await deleteMutation.mutateAsync(tagToDelete.id);
      if (isMountedRef.current) setTagToDelete(null);
    } catch (error) {
      if (!isMountedRef.current) return;
      setTagToDelete(null);
      setDeleteError(
        error instanceof ApiError
          ? error.message
          : 'Gagal menghapus tag. Silakan coba lagi.',
      );
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex flex-wrap items-center gap-2.5 font-display text-2xl font-bold tracking-tight text-primary sm:text-3xl">
            <span>Tag &amp; Kategori</span>
            {data && (
              <Badge variant="periwinkle" className="tabular-nums">
                {tags.length} / {MAX_TAGS_PER_USER}
              </Badge>
            )}
          </h1>
          <p className="mt-0.5 text-sm text-muted">
            Kelompokkan catatan magang dengan tag. Catatan diberi tag otomatis
            dari kata kunci yang Anda tentukan.
          </p>
        </div>

        <Button
          variant="dark"
          size="md"
          disabled={isFull || isLoading || isError}
          onClick={() => setFormState({ open: true, tag: null })}
          className="self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Buat Tag</span>
        </Button>
      </header>

      {isFull && (
        <p role="status" className="text-xs font-medium text-warning-ink">
          Kuota {MAX_TAGS_PER_USER} tag penuh. Hapus tag yang tidak dipakai untuk
          membuat yang baru.
        </p>
      )}

      {deleteError && (
        <div
          role="alert"
          className="rounded-ds-md border border-danger-solid/40 bg-danger-bg p-3.5 text-xs font-semibold text-danger-ink"
        >
          {deleteError}
        </div>
      )}

      {isLoading && <TagsSkeleton />}

      {isError && (
        <ErrorState
          title="Gagal Memuat Tag"
          message="Tidak dapat mengambil daftar tag dari server. Pastikan API backend aktif."
          onRetry={() => refetch()}
        />
      )}

      {!isLoading && !isError && tags.length === 0 && <TagsEmptyState />}

      {!isLoading && !isError && tags.length > 0 && (
        <ul
          aria-label="Daftar tag"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
        >
          {tags.map((tag) => (
            <TagCollectionCard
              key={tag.id}
              tag={tag}
              onEdit={(selected) => setFormState({ open: true, tag: selected })}
              onDelete={(selected) => {
                setDeleteError(null);
                setTagToDelete(selected);
              }}
            />
          ))}
        </ul>
      )}

      <TagFormModal
        isOpen={formState.open}
        tag={formState.tag}
        onClose={() => setFormState({ open: false, tag: null })}
      />

      <ConfirmModal
        isOpen={tagToDelete !== null}
        title={`Hapus tag "${tagToDelete?.name ?? ''}"?`}
        message="Menghapus tag tidak menghapus logbook. Catatan yang memakai tag ini tetap utuh, hanya tag-nya yang dilepas."
        confirmText="Ya, Hapus Tag"
        cancelText="Batal"
        variant="danger"
        isLoading={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setTagToDelete(null)}
      />
    </div>
  );
}
