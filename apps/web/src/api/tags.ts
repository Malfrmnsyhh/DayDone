import type { CreateTagDto, TagItem, UpdateTagDto } from '@daydone/shared';
import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { apiFetch } from './client.js';

export const TAGS_QUERY_KEY = ['tags'] as const;

/**
 * Hook daftar tag milik pengguna (urut nama, beserta logCount).
 */
export function useTags(options?: { enabled?: boolean }) {
  return useQuery<TagItem[]>({
    queryKey: TAGS_QUERY_KEY,
    queryFn: () => apiFetch<TagItem[]>('/tags'),
    enabled: options?.enabled ?? true,
  });
}

/**
 * Perubahan nama/warna/penghapusan tag memengaruhi tampilan tag di logbook,
 * dan logCount memengaruhi daftar tag: invalidasi keduanya.
 */
function invalidateTagRelated(queryClient: QueryClient) {
  queryClient.invalidateQueries({ queryKey: TAGS_QUERY_KEY });
  queryClient.invalidateQueries({ queryKey: ['logs'] });
}

export function useCreateTag() {
  const queryClient = useQueryClient();

  return useMutation<TagItem, Error, CreateTagDto>({
    mutationFn: (dto) =>
      apiFetch<TagItem>('/tags', {
        method: 'POST',
        body: JSON.stringify(dto),
      }),
    onSuccess: () => invalidateTagRelated(queryClient),
  });
}

export interface UpdateTagVariables {
  id: string;
  dto: UpdateTagDto;
}

export function useUpdateTag() {
  const queryClient = useQueryClient();

  return useMutation<TagItem, Error, UpdateTagVariables>({
    mutationFn: ({ id, dto }) =>
      apiFetch<TagItem>(`/tags/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(dto),
      }),
    onSuccess: () => invalidateTagRelated(queryClient),
  });
}

/** Menghapus tag saja; logbook tetap utuh (relasi terhapus cascade di server). */
export function useDeleteTag() {
  const queryClient = useQueryClient();

  return useMutation<void, Error, string>({
    mutationFn: (id) => apiFetch<void>(`/tags/${id}`, { method: 'DELETE' }),
    onSuccess: () => invalidateTagRelated(queryClient),
  });
}
