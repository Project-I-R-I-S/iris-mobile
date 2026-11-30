import { QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { ISODate, UUID } from '@/api/types';

import { nutritionApi } from './api';
import { CustomFoodPayload, FoodEntryPayload, FoodSearchResult } from './types';

export const nutritionKeys = {
  all: ['nutrition'] as const,
  day: (date: ISODate, timezone: string) => [...nutritionKeys.all, 'day', date, timezone] as const,
  search: (query: string, scope: 'local' | 'all') =>
    [...nutritionKeys.all, 'search', scope, query.trim().toLowerCase()] as const,
  customFoods: () => [...nutritionKeys.all, 'custom-foods'] as const,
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
/**
 * Two-stage search: the local stage (your foods + Indian database) returns in
 * milliseconds and is shown straight away; the full stage adds packaged
 * (Open Food Facts) and USDA results when they arrive, and replaces it.
 */
export function useFoodSearch(query: string) {
  const enabled = query.trim().length >= 2;
  const local = useQuery({
    queryKey: nutritionKeys.search(query, 'local'),
    queryFn: () => nutritionApi.searchFoods(query, 'local'),
    enabled,
    staleTime: 5 * 60_000,
  });
  const full = useQuery({
    queryKey: nutritionKeys.search(query, 'all'),
    queryFn: () => nutritionApi.searchFoods(query, 'all'),
    enabled,
    staleTime: 5 * 60_000,
    retry: 1,
  });
  const data: FoodSearchResult[] | undefined = full.data ?? local.data;
  return {
    data,
    /** Still waiting for anything at all. */
    isLoading: enabled && !data && (local.isFetching || full.isFetching),
    /** Local results are showing; packaged/USDA results are still on the way. */
    isLoadingMore: enabled && !!local.data && !full.data && full.isFetching,
    isError: local.isError && full.isError,
    error: full.error ?? local.error,
  };
}

export function useCustomFoods() {
  return useQuery({ queryKey: nutritionKeys.customFoods(), queryFn: () => nutritionApi.listCustomFoods() });
}

export function useCreateCustomFood() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CustomFoodPayload) => nutritionApi.createCustomFood(payload),
    // New custom foods should show up in search immediately.
    onSuccess: () => qc.invalidateQueries({ queryKey: nutritionKeys.all }),
  });
}

export function useDeleteCustomFood() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: UUID) => nutritionApi.deleteCustomFood(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: nutritionKeys.all }),
  });
}
