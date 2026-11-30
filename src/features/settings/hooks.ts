import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/auth/AuthContext';

import { settingsApi } from './api';
import { UpdateUserPayload } from './types';

export function useUpdateUser() {
  const { setUser } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateUserPayload) => settingsApi.updateMe(payload),
    onSuccess: (user, payload) => {
      setUser(user);
      // Goals, height and timezone feed derived values (remaining water, BMI, day ranges).
      if (payload.heightCm !== undefined) qc.invalidateQueries({ queryKey: ['weight'] });
      if (payload.dailyWaterGoalMl !== undefined || payload.timezone !== undefined) {
        qc.invalidateQueries({ queryKey: ['hydration'] });
      }
    },
  });
}
