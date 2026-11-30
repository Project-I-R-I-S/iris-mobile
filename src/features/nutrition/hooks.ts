import { QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { ISODate, UUID } from '@/api/types';

import { nutritionApi } from './api';
import { FoodEntryPayload } from './types';

export const nutritionKeys = {
  all: ['nutrition'] as const,
  day: (date: ISODate, timezone: string) => [...nutritionKeys.all, 'day', date, timezone] as const,
  search: (query: string) => [...nutritionKeys.all, 'search', query.trim().toLowerCase()] as const,
};

// Drinks carry fluidMl, which the API folds into the daily hydration total,
// so any food write must refresh hydration too.
function invalidateAfterWrite(qc: QueryClient) {
  qc.invalidateQueries({ queryKey: nutritionKeys.all });
  qc.invalidateQueries({ queryKey: ['hydration'] });
}

export function useDailyFoodEntries(date: ISODate, timezone: string) {
  return useQuery({
    queryKey: nutritionKeys.day(date, timezone),
    queryFn: () => nutritionApi.listForDay(date, timezone),
  });
}

export function useCreateFoodEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: FoodEntryPayload) => nutritionApi.create(payload),
    onSuccess: () => invalidateAfterWrite(qc),
  });
}

export function useUpdateFoodEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: UUID; payload: FoodEntryPayload }) =>
      nutritionApi.update(id, payload),
    onSuccess: () => invalidateAfterWrite(qc),
  });
}

export function useDeleteFoodEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: UUID) => nutritionApi.remove(id),
    onSuccess: () => invalidateAfterWrite(qc),
  });
}

// Debouncing happens in the screen (plain useEffect/setTimeout on the typed
// query before it's passed in here) — this hook stays a thin, pure wrapper
// like the others, only firing once `query` is non-trivial.
export function useFoodSearch(query: string) {
  return useQuery({
    queryKey: nutritionKeys.search(query),
    queryFn: () => nutritionApi.searchFoods(query),
    enabled: query.trim().length >= 2,
  });
}
