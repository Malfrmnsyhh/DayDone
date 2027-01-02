import {
  MAX_SCHEDULE_QUERY_RANGE_MS,
  type CreateScheduleEventDto,
  type ScheduleEvent,
  type ScheduleEventStatus,
  type UpdateScheduleEventDto,
  type UpdateScheduleEventStatusDto,
} from '@daydone/shared';
import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { apiFetch } from './client.js';

export const SCHEDULE_QUERY_KEY = ['schedule'] as const;
export const SCHEDULE_EVENTS_QUERY_KEY = ['schedule', 'events'] as const;
export const SCHEDULE_TODAY_QUERY_KEY = ['schedule', 'today'] as const;

export interface ListScheduleEventsParams {
  from: string;
  to: string;
  status?: ScheduleEventStatus;
  tagId?: string;
}

export function isValidScheduleQueryWindow(from: string, to: string): boolean {
  if (!from || !to) return false;
  const fromMs = Date.parse(from);
  const toMs = Date.parse(to);
  if (!Number.isFinite(fromMs) || !Number.isFinite(toMs)) return false;
  const diff = toMs - fromMs;
  return diff > 0 && diff <= MAX_SCHEDULE_QUERY_RANGE_MS;
}

export function buildScheduleEventsQueryKey(params: ListScheduleEventsParams) {
  return [
    ...SCHEDULE_EVENTS_QUERY_KEY,
    params.from,
    params.to,
    params.status ?? 'ALL',
    params.tagId ?? 'ALL',
  ] as const;
}

export function buildScheduleTodayQueryKey(from: string, to: string) {
  return [...SCHEDULE_TODAY_QUERY_KEY, from, to] as const;
}

/**
 * Menginvalidasi seluruh query jadwal (daftar view, detail, dan kartu Jadwal Hari Ini di Beranda).
 * Karena seluruhnya berada di bawah prefix `['schedule']`, satu invalidasi prefix ini
 * menjaga seluruh view & Beranda selalu sinkron pasca mutasi.
 */
export function invalidateScheduleRelated(queryClient: QueryClient) {
  queryClient.invalidateQueries({ queryKey: SCHEDULE_QUERY_KEY });
}

export async function fetchScheduleEvents(
  params: ListScheduleEventsParams,
): Promise<ScheduleEvent[]> {
  const qs = new URLSearchParams({
    from: params.from,
    to: params.to,
  });
  if (params.status) qs.set('status', params.status);
  if (params.tagId) qs.set('tagId', params.tagId);

  const data = await apiFetch<ScheduleEvent[]>(
    `/schedule/events?${qs.toString()}`,
  );
  return Array.isArray(data) ? data : [];
}

export function useScheduleEvents(
  params: ListScheduleEventsParams,
  options?: { enabled?: boolean },
) {
  const validWindow = isValidScheduleQueryWindow(params.from, params.to);

  return useQuery<ScheduleEvent[]>({
    queryKey: buildScheduleEventsQueryKey(params),
    queryFn: () => fetchScheduleEvents(params),
    enabled: validWindow && (options?.enabled ?? true),
  });
}

/**
 * Query khusus kartu "Jadwal Hari Ini" di Beranda.
 * Menggunakan rentang terbatas 1 hari (`from`..`to`) di bawah prefix `['schedule', 'today']`
 * agar otomatis terinvalidasi saat ada mutasi jadwal di halaman `/schedule`.
 */
export function useTodayScheduleEvents(
  range: { from: string; to: string },
  options?: { enabled?: boolean },
) {
  const validWindow = isValidScheduleQueryWindow(range.from, range.to);

  return useQuery<ScheduleEvent[]>({
    queryKey: buildScheduleTodayQueryKey(range.from, range.to),
    queryFn: () => fetchScheduleEvents({ from: range.from, to: range.to }),
    enabled: validWindow && (options?.enabled ?? true),
  });
}

export function useScheduleEventDetail(
  id: string | undefined,
  options?: { enabled?: boolean },
) {
  return useQuery<ScheduleEvent>({
    queryKey: [...SCHEDULE_QUERY_KEY, 'detail', id ?? ''],
    queryFn: () => apiFetch<ScheduleEvent>(`/schedule/events/${id}`),
    enabled: Boolean(id) && (options?.enabled ?? true),
  });
}

export function useCreateScheduleEvent() {
  const queryClient = useQueryClient();

  return useMutation<ScheduleEvent, Error, CreateScheduleEventDto>({
    mutationFn: (dto) =>
      apiFetch<ScheduleEvent>('/schedule/events', {
        method: 'POST',
        body: JSON.stringify(dto),
      }),
    onSuccess: () => invalidateScheduleRelated(queryClient),
  });
}

export interface UpdateScheduleEventVariables {
  id: string;
  dto: UpdateScheduleEventDto;
}

export function useUpdateScheduleEvent() {
  const queryClient = useQueryClient();

  return useMutation<ScheduleEvent, Error, UpdateScheduleEventVariables>({
    mutationFn: ({ id, dto }) =>
      apiFetch<ScheduleEvent>(`/schedule/events/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(dto),
      }),
    onSuccess: () => invalidateScheduleRelated(queryClient),
  });
}

export interface UpdateScheduleEventStatusVariables {
  id: string;
  dto: UpdateScheduleEventStatusDto;
}

export function useUpdateScheduleEventStatus() {
  const queryClient = useQueryClient();

  return useMutation<ScheduleEvent, Error, UpdateScheduleEventStatusVariables>({
    mutationFn: ({ id, dto }) =>
      apiFetch<ScheduleEvent>(`/schedule/events/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify(dto),
      }),
    onSuccess: () => invalidateScheduleRelated(queryClient),
  });
}

export function useDeleteScheduleEvent() {
  const queryClient = useQueryClient();

  return useMutation<void, Error, string>({
    mutationFn: (id) =>
      apiFetch<void>(`/schedule/events/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: () => invalidateScheduleRelated(queryClient),
  });
}
