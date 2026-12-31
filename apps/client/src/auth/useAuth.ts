import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isHTTPError } from 'ky';
import type {
  AuthResponse,
  AuthUser,
  CompleteOAuthSignupInput,
  DisableTwoFactorInput,
  EnableTwoFactorInput,
  LoginInput,
  LoginResponse,
  OAuthPendingResponse,
  SignupInput,
  TwoFactorEnableResponse,
  TwoFactorSetupResponse,
  UpdateCharacterInput,
  VerifyTwoFactorInput,
} from '@ft/shared';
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
    mutationFn: (input: LoginInput) => api.post('auth/login', { json: input }).json<LoginResponse>(),
    onSuccess: (body) => {
      if (body.requiresTwoFactor !== true) {
        queryClient.setQueryData(ME, body.user);
      }
    },
  });
}

export function useVerifyTwoFactor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: VerifyTwoFactorInput) => api.post('auth/2fa/verify', { json: input }).json<AuthResponse>(),
    onSuccess: (body) => queryClient.setQueryData(ME, body.user),
  });
}

export function useCancelTwoFactor() {
  return useMutation({
    mutationFn: () => api.post('auth/2fa/cancel').json(),
  });
}

export function useSetupTwoFactor() {
  return useMutation({
    mutationFn: () => api.post('auth/2fa/setup').json<TwoFactorSetupResponse>(),
  });
}

export function useEnableTwoFactor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: EnableTwoFactorInput) =>
      api.post('auth/2fa/enable', { json: input }).json<TwoFactorEnableResponse>(),
    onSuccess: (body) => queryClient.setQueryData(ME, body.user),
  });
}

export function useDisableTwoFactor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: DisableTwoFactorInput) => api.post('auth/2fa/disable', { json: input }).json<AuthResponse>(),
    onSuccess: (body) => queryClient.setQueryData(ME, body.user),
  });
}

export function useGithubPending(enabled: boolean) {
  return useQuery({
    queryKey: ['auth', 'github', 'pending'] as const,
    queryFn: () => api.get('auth/github/pending').json<OAuthPendingResponse>(),
    enabled,
    retry: false,
  });
}

export function useCompleteGithubSignup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CompleteOAuthSignupInput) =>
      api.post('auth/github/complete', { json: input }).json<AuthResponse>(),
    onSuccess: (body) => queryClient.setQueryData(ME, body.user),
  });
}

export function useCancelGithubSignup() {
  return useMutation({
    mutationFn: () => api.post('auth/github/cancel').json(),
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
