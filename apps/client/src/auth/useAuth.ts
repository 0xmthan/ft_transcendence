import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isHTTPError } from 'ky';
import type { AuthResponse, AuthUser, LoginInput, SignupInput, UpdateCharacterInput } from '@ft/shared';
import { api } from '../api.ts';

export const ME = ['auth', 'me'] as const;

async function fetchMe(): Promise<AuthUser | null> {
  try {
    const body = await api.get('auth/me').json<AuthResponse>();
    return body.user;
  } catch (error) {
    if (isHTTPError(error) && error.response.status === 401) {
      return null;
    }
    throw error;
  }
}

export function useMe() {
  return useQuery({ queryKey: ME, queryFn: fetchMe, retry: false, staleTime: Infinity });
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: LoginInput) => api.post('auth/login', { json: input }).json<AuthResponse>(),
    onSuccess: (body) => queryClient.setQueryData(ME, body.user),
  });
}

export function useSignup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SignupInput) => api.post('auth/signup', { json: input }).json<AuthResponse>(),
    onSuccess: (body) => queryClient.setQueryData(ME, body.user),
  });
}

export function useUpdateCharacter() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateCharacterInput) => api.patch('auth/character', { json: input }).json<AuthResponse>(),
    onSuccess: (body) => queryClient.setQueryData(ME, body.user),
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.post('auth/logout').json(),
    onSuccess: () => queryClient.setQueryData(ME, null),
  });
}
