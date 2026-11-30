import { apiClient } from '@/api/client';
import { ISODate, UUID } from '@/api/types';

import { SleepEntry, SleepEntryPayload } from './types';

const BASE = '/api/v1/sleep/entries';

export const sleepApi = {
  async listInRange(from: ISODate, to: ISODate, timezone: string): Promise<SleepEntry[]> {
    const { data } = await apiClient.get<SleepEntry[]>(BASE, { params: { from, to, timezone } });
    return data;
  },

  /** 204 when nothing has been logged yet; normalised to null. */
  async latest(): Promise<SleepEntry | null> {
    const res = await apiClient.get<SleepEntry | ''>(`${BASE}/latest`);
    return res.status === 204 || !res.data ? null : res.data;
  },

  async create(payload: SleepEntryPayload): Promise<SleepEntry> {
    const { data } = await apiClient.post<SleepEntry>(BASE, payload);
    return data;
  },

  async update(id: UUID, payload: SleepEntryPayload): Promise<SleepEntry> {
    const { data } = await apiClient.put<SleepEntry>(`${BASE}/${id}`, payload);
    return data;
  },

  async remove(id: UUID): Promise<void> {
    await apiClient.delete(`${BASE}/${id}`);
  },
};
