import type { CreateTagDto, TagItem, UpdateTagDto } from "@daydone/shared";
import {
  type QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { apiFetch } from "./api-client";

export const TAGS_QUERY_KEY = ["tags"] as const;

export interface UpdateTagVariables {
  id: string;
  dto: UpdateTagDto;
}

export const fetchTags = (): Promise<TagItem[]> =>
  apiFetch<TagItem[]>("/tags");

export const createTagRequest = (dto: CreateTagDto): Promise<TagItem> =>
  apiFetch<TagItem>("/tags", { method: "POST", body: JSON.stringify(dto) });

export const updateTagRequest = ({
  id,
  dto,
}: UpdateTagVariables): Promise<TagItem> =>
  apiFetch<TagItem>(`/tags/${id}`, {
    method: "PATCH",
    body: JSON.stringify(dto),
  });

export const deleteTagRequest = (id: string): Promise<void> =>
  apiFetch<void>(`/tags/${id}`, { method: "DELETE" });

/**
 * Perubahan nama/warna/penghapusan tag memengaruhi tampilan tag di logbook,
 * dan logCount memengaruhi daftar tag: invalidasi keduanya.
 */
export const invalidateTagRelated = (queryClient: QueryClient): void => {
  void queryClient.invalidateQueries({ queryKey: TAGS_QUERY_KEY });
  void queryClient.invalidateQueries({ queryKey: ["logs"] });
};

/** Daftar tag milik pengguna (urut nama, beserta logCount). */
export function useTags(options?: { enabled?: boolean }) {
  return useQuery<TagItem[]>({
    queryKey: TAGS_QUERY_KEY,
    queryFn: fetchTags,
    enabled: options?.enabled ?? true,
  });
}

export function useCreateTag() {
  const queryClient = useQueryClient();
  return useMutation<TagItem, Error, CreateTagDto>({
    mutationFn: createTagRequest,
    onSuccess: () => invalidateTagRelated(queryClient),
  });
}

export function useUpdateTag() {
  const queryClient = useQueryClient();
  return useMutation<TagItem, Error, UpdateTagVariables>({
    mutationFn: updateTagRequest,
    onSuccess: () => invalidateTagRelated(queryClient),
  });
}

/** Menghapus tag saja; logbook tetap utuh (relasi terhapus cascade di server). */
export function useDeleteTag() {
  const queryClient = useQueryClient();
  return useMutation<void, Error, string>({
    mutationFn: deleteTagRequest,
    onSuccess: () => invalidateTagRelated(queryClient),
  });
}
