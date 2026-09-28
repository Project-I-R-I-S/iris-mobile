import { apiClient } from '@/api/client';
import { User } from '@/api/types';

import { UpdateUserPayload } from './types';

export const settingsApi = {
  async updateMe(payload: UpdateUserPayload): Promise<User> {
    const { data } = await apiClient.patch<User>('/api/v1/users/me', payload);
    return data;
  },
};
