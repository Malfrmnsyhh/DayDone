import type {
  CreateLogDto,
  Log,
  LogListItem,
  LogStats,
  Paginated,
  UpdateLogDto,
} from '@daydone/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from './client.js';

export interface LogsListParams {
  page?: number;
  limit?: number;
  from?: string;
  to?: string;
  search?: string;
  /** Hanya logbook yang bertag ini (UUID tag milik pengguna). */
  tagId?: string;
}

/**
 * Hook untuk mengambil daftar logbook dengan filter & paginasi.
 * Response: Paginated<LogListItem> = { data: LogListItem[], meta: PaginationMeta }
 */
export function useLogsList(
  params: LogsListParams = {},
  options?: { enabled?: boolean },
) {
  const queryParams = new URLSearchParams();
  if (params.page) queryParams.set('page', String(params.page));
  if (params.limit) queryParams.set('limit', String(params.limit));
  if (params.from) queryParams.set('from', params.from);
  if (params.to) queryParams.set('to', params.to);
  if (params.search?.trim()) queryParams.set('search', params.search.trim());
  if (params.tagId) queryParams.set('tagId', params.tagId);

  const queryStr = queryParams.toString();
  const endpoint = queryStr ? `/logs?${queryStr}` : '/logs';

  return useQuery<Paginated<LogListItem>>({
    queryKey: ['logs', 'list', params],
    queryFn: () => apiFetch<Paginated<LogListItem>>(endpoint),
    enabled: options?.enabled ?? true,
  });
}

/**
 * Hook untuk mengambil logbook berdasarkan tanggal spesifik (misal hari ini).
 * Response: Objek Log langsung (bukan { data: Log })
 */
export function useLogByDate(date: string, options?: { enabled?: boolean }) {
  return useQuery<Log>({
    queryKey: ['logs', 'by-date', date],
    queryFn: () => apiFetch<Log>(`/logs/by-date/${date}`),
    retry: false, // 404 adalah kondisi wajar saat logbook tanggal tersebut belum dibuat
    enabled: options?.enabled ?? true,
  });
}

/**
 * Hook untuk mengambil statistik logbook per bulan (FR-13).
 * Query key berada di bawah prefix ['logs'] sehingga ikut ter-invalidasi
 * setiap kali logbook dibuat, diubah, atau dihapus.
 */
export function useLogStats(month: string, options?: { enabled?: boolean }) {
  return useQuery<LogStats>({
    queryKey: ['logs', 'stats', month],
    queryFn: () =>
      apiFetch<LogStats>(`/logs/stats?month=${encodeURIComponent(month)}`),
    enabled: options?.enabled ?? true,
  });
}

/**
 * Hook untuk mengambil detail 1 logbook beserta lampirannya.
 * Response: Objek Log langsung (bukan { data: Log })
 */
export function useLogDetail(id?: string) {
  return useQuery<Log>({
    queryKey: ['logs', 'detail', id],
    queryFn: () => apiFetch<Log>(`/logs/${id}`),
    enabled: Boolean(id),
    staleTime: 4 * 60 * 1000, // < 5 menit sesuai masa berlaku signed URL (5 menit)
    retry: (failureCount, error: any) => {
      // Jangan retry jika 404 Not Found
      if (error?.statusCode === 404) return false;
      return failureCount < 2;
    },
  });
}

/**
 * Mutation hook untuk membuat logbook baru.
 * Response: Objek Log langsung
 */
export function useCreateLog() {
  const queryClient = useQueryClient();

  return useMutation<Log, Error, CreateLogDto>({
    mutationFn: (dto) =>
      apiFetch<Log>('/logs', {
        method: 'POST',
        body: JSON.stringify(dto),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['logs'] });
    },
  });
}

/**
 * Mutation hook untuk memperbarui tanggal dan/atau deskripsi logbook.
 * Response: Objek Log langsung
 */
export function useUpdateLog(id: string) {
  const queryClient = useQueryClient();

  return useMutation<Log, Error, UpdateLogDto>({
    mutationFn: (dto) =>
      apiFetch<Log>(`/logs/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(dto),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['logs'] });
    },
  });
}

/**
 * Mutation hook untuk menghapus logbook.
 */
export function useDeleteLog() {
  const queryClient = useQueryClient();

  return useMutation<void, Error, string>({
    mutationFn: (id) =>
      apiFetch<void>(`/logs/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['logs'] });
    },
  });
}
