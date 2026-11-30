import { apiClient } from '@/api/client';
import { ISODate, UUID } from '@/api/types';

import { CustomFood, CustomFoodPayload, FoodEntry, FoodEntryPayload, FoodSearchResult } from './types';

const BASE = '/api/v1/nutrition/entries';
const SEARCH_BASE = '/api/v1/nutrition/food-search';
const FOODS_BASE = '/api/v1/nutrition/foods';

export const nutritionApi = {
  async listForDay(date: ISODate, timezone: string): Promise<FoodEntry[]> {
    const { data } = await apiClient.get<FoodEntry[]>(BASE, {
      params: { date, timezone },
    });
    return data;
  },

  async create(payload: FoodEntryPayload): Promise<FoodEntry> {
    const { data } = await apiClient.post<FoodEntry>(BASE, payload);
    return data;
  },

  async update(id: UUID, payload: FoodEntryPayload): Promise<FoodEntry> {
    const { data } = await apiClient.put<FoodEntry>(`${BASE}/${id}`, payload);
    return data;
  },

  async remove(id: UUID): Promise<void> {
    await apiClient.delete(`${BASE}/${id}`);
  },

  /** `local` answers in milliseconds (your foods + Indian database); `all` adds Open Food Facts and USDA. */
  async searchFoods(query: string, scope: 'local' | 'all' = 'all'): Promise<FoodSearchResult[]> {
    const { data } = await apiClient.get<FoodSearchResult[]>(SEARCH_BASE, {
      params: { query, scope },
    });
    return data;
  },

  async listCustomFoods(): Promise<CustomFood[]> {
    const { data } = await apiClient.get<CustomFood[]>(FOODS_BASE);
    return data;
  },

  async createCustomFood(payload: CustomFoodPayload): Promise<CustomFood> {
    const { data } = await apiClient.post<CustomFood>(FOODS_BASE, payload);
    return data;
  },

  async deleteCustomFood(id: UUID): Promise<void> {
    await apiClient.delete(`${FOODS_BASE}/${id}`);
  },
};
