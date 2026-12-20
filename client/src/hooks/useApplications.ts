import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../lib/api';
import type {
  Application,
  ApplicationPayload,
  ApplicationsFilterState,
  ApplicationsListData,
  ApplicationStatsData,
  RemindersData
} from '../types';

export const APPLICATION_KEYS = {
  all: ['applications'] as const,
  list: (filters: ApplicationsFilterState) => ['applications', 'list', filters] as const,
  stats: () => ['applications', 'stats'] as const,
  reminders: (days = 7) => ['applications', 'reminders', days] as const
};

export function useApplicationsQuery(filters: ApplicationsFilterState) {
  return useQuery({
    queryKey: APPLICATION_KEYS.list(filters),
    queryFn: async () => {
      const res = await apiClient.get<{ success: true; data: ApplicationsListData }>(
        '/applications',
        {
          params: {
            search: filters.search || undefined,
            status: filters.status,
            dueOnly: filters.dueOnly ? 'true' : 'false',
            sortBy: filters.sortBy,
            sortOrder: filters.sortOrder,
            page: filters.page,
            limit: filters.limit
          }
        }
      );
      return res.data.data;
    },
    placeholderData: keepPreviousData
  });
}

export function useApplicationStatsQuery() {
  return useQuery({
    queryKey: APPLICATION_KEYS.stats(),
    queryFn: async () => {
      const res = await apiClient.get<{ success: true; data: ApplicationStatsData }>(
        '/applications/stats'
      );
      return res.data.data;
    }
  });
}

export function useFollowUpRemindersQuery(days = 7) {
  return useQuery({
    queryKey: APPLICATION_KEYS.reminders(days),
    queryFn: async () => {
      const res = await apiClient.get<{ success: true; data: RemindersData }>(
        '/applications/reminders',
        { params: { days } }
      );
      return res.data.data;
    }
  });
}

export function useCreateApplicationMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: ApplicationPayload) => {
      const res = await apiClient.post<{ success: true; data: { application: Application } }>(
        '/applications',
        payload
      );
      return res.data.data.application;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: APPLICATION_KEYS.all });
    }
  });
}

export function useUpdateApplicationMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      payload
    }: {
      id: string;
      payload: Partial<ApplicationPayload>;
    }) => {
      const res = await apiClient.patch<{ success: true; data: { application: Application } }>(
        `/applications/${id}`,
        payload
      );
      return res.data.data.application;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: APPLICATION_KEYS.all });
    }
  });
}

export function useDeleteApplicationMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/applications/${id}`);
      return id;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: APPLICATION_KEYS.all });
    }
  });
}

export async function downloadApplicationsCsv(
  filters: Pick<ApplicationsFilterState, 'search' | 'status' | 'dueOnly' | 'sortBy' | 'sortOrder'>
): Promise<void> {
  const res = await apiClient.get<Blob>('/applications/export', {
    params: {
      search: filters.search || undefined,
      status: filters.status,
      dueOnly: filters.dueOnly ? 'true' : 'false',
      sortBy: filters.sortBy,
      sortOrder: filters.sortOrder
    },
    responseType: 'blob'
  });

  const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.setAttribute('download', `applytrack-applications-${stamp}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
