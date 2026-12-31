import type {
  CalendarDayStatus,
  CalendarOverview,
  CreateInternshipPeriodDto,
  InternshipPeriod,
  UpdateInternshipPeriodDto,
  UpsertCalendarDayStatusDto,
} from '@daydone/shared';
import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { apiFetch } from './client.js';

export const CALENDAR_QUERY_KEY = ['calendar'] as const;

function invalidateCalendarRelated(queryClient: QueryClient) {
  queryClient.invalidateQueries({ queryKey: CALENDAR_QUERY_KEY });
  queryClient.invalidateQueries({ queryKey: ['logs', 'stats'] });
}

export function useCalendarPeriods(options?: { enabled?: boolean }) {
  return useQuery<InternshipPeriod[]>({
    queryKey: [...CALENDAR_QUERY_KEY, 'periods'],
    queryFn: () => apiFetch<InternshipPeriod[]>('/calendar/periods'),
    enabled: options?.enabled ?? true,
  });
}

export function useCreateCalendarPeriod() {
  const queryClient = useQueryClient();

  return useMutation<InternshipPeriod, Error, CreateInternshipPeriodDto>({
    mutationFn: (dto) =>
      apiFetch<InternshipPeriod>('/calendar/periods', {
        method: 'POST',
        body: JSON.stringify(dto),
      }),
    onSuccess: () => invalidateCalendarRelated(queryClient),
  });
}

export interface UpdateCalendarPeriodVariables {
  id: string;
  dto: UpdateInternshipPeriodDto;
}

export function useUpdateCalendarPeriod() {
  const queryClient = useQueryClient();

  return useMutation<InternshipPeriod, Error, UpdateCalendarPeriodVariables>({
    mutationFn: ({ id, dto }) =>
      apiFetch<InternshipPeriod>(`/calendar/periods/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(dto),
      }),
    onSuccess: () => invalidateCalendarRelated(queryClient),
  });
}

export function useDeleteCalendarPeriod() {
  const queryClient = useQueryClient();

  return useMutation<void, Error, string>({
    mutationFn: (id) =>
      apiFetch<void>(`/calendar/periods/${id}`, { method: 'DELETE' }),
    onSuccess: () => invalidateCalendarRelated(queryClient),
  });
}

export function useCalendarDayStatuses(
  from: string,
  to: string,
  options?: { enabled?: boolean },
) {
  const params = new URLSearchParams({ from, to });
  return useQuery<CalendarDayStatus[]>({
    queryKey: [...CALENDAR_QUERY_KEY, 'day-statuses', from, to],
    queryFn: () =>
      apiFetch<CalendarDayStatus[]>(
        `/calendar/day-statuses?${params.toString()}`,
      ),
    enabled: Boolean(from && to) && (options?.enabled ?? true),
  });
}

export interface UpsertCalendarDayStatusVariables {
  date: string;
  dto: UpsertCalendarDayStatusDto;
}

export function useUpsertCalendarDayStatus() {
  const queryClient = useQueryClient();

  return useMutation<CalendarDayStatus, Error, UpsertCalendarDayStatusVariables>({
    mutationFn: ({ date, dto }) =>
      apiFetch<CalendarDayStatus>(`/calendar/day-statuses/${date}`, {
        method: 'PUT',
        body: JSON.stringify(dto),
      }),
    onSuccess: () => invalidateCalendarRelated(queryClient),
  });
}

export function useDeleteCalendarDayStatus() {
  const queryClient = useQueryClient();

  return useMutation<void, Error, string>({
    mutationFn: (date) =>
      apiFetch<void>(`/calendar/day-statuses/${date}`, {
        method: 'DELETE',
      }),
    onSuccess: () => invalidateCalendarRelated(queryClient),
  });
}

export function useCalendarOverview(
  month: string,
  today: string,
  options?: { enabled?: boolean },
) {
  const params = new URLSearchParams({ month, today });
  return useQuery<CalendarOverview>({
    queryKey: [...CALENDAR_QUERY_KEY, 'overview', month, today],
    queryFn: () =>
      apiFetch<CalendarOverview>(`/calendar/overview?${params.toString()}`),
    enabled: Boolean(month && today) && (options?.enabled ?? true),
  });
}

/**
 * Type guard untuk memastikan respons `/calendar/overview` memiliki periode aktif lengkap.
 * Saat tidak ada periode aktif (atau respons kosong/gagal), kembalikan `null` agar UI
 * otomatis memakai fallback aturan lama Senin–Jumat.
 */
export function resolveActiveCalendarOverview(
  overview: CalendarOverview | undefined,
): CalendarOverview | null {
  if (
    !overview ||
    overview.hasActivePeriod !== true ||
    !overview.activePeriod ||
    !overview.monthSummary
  ) {
    return null;
  }
  return overview;
}
