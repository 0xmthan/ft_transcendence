import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ApiKeyResponse, NewApiKeyResponse } from '@ft/shared';
import { api } from '../api.ts';

const API_KEY = ['api-key'] as const;

// gcTime 0: another account in the same tab must not see the old answer
export function useApiKey() {
  return useQuery({ queryKey: API_KEY, queryFn: () => api.get('api-key').json<ApiKeyResponse>(), gcTime: 0 });
}

export function useCreateApiKey() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.post('api-key').json<NewApiKeyResponse>(),
    onSuccess: ({ createdAt }) => queryClient.setQueryData<ApiKeyResponse>(API_KEY, { createdAt }),
  });
}

export function useRevokeApiKey() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.delete('api-key').json<ApiKeyResponse>(),
    onSuccess: (body) => queryClient.setQueryData(API_KEY, body),
  });
}
