import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { ISODate, UUID } from '@/api/types';

import { sleepApi } from './api';
import { SleepEntryPayload } from './types';

export const sleepKeys = {
  all: ['sleep'] as const,
  range: (from: ISODate, to: ISODate, timezone: string) => [...sleepKeys.all, 'range', from, to, timezone] as const,
  latest: () => [...sleepKeys.all, 'latest'] as const,
};

export function useSleepEntries(from: ISODate, to: ISODate, timezone: string) {
  return useQuery({
    queryKey: sleepKeys.range(from, to, timezone),
    queryFn: () => sleepApi.listInRange(from, to, timezone),
  });
}

export function useLatestSleep() {
  return useQuery({ queryKey: sleepKeys.latest(), queryFn: () => sleepApi.latest() });
}

export function useCreateSleepEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: SleepEntryPayload) => sleepApi.create(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: sleepKeys.all }),
  });
}

export function useUpdateSleepEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: UUID; payload: SleepEntryPayload }) => sleepApi.update(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: sleepKeys.all }),
  });
}

export function useDeleteSleepEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: UUID) => sleepApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: sleepKeys.all }),
  });
}
