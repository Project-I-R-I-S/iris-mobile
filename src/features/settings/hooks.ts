import { useMutation } from '@tanstack/react-query';

import { useAuth } from '@/auth/AuthContext';

import { settingsApi } from './api';
import { UpdateUserPayload } from './types';

export function useUpdateUser() {
  const { refreshMe } = useAuth();
  return useMutation({
    mutationFn: (payload: UpdateUserPayload) => settingsApi.updateMe(payload),
    onSuccess: () => refreshMe(),
  });
}
