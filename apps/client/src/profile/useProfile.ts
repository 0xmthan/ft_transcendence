import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isHTTPError } from 'ky';
import type { AuthResponse, ProfileResponse, PublicProfile, UpdateUsernameInput } from '@ft/shared';
import { api } from '../api.ts';
import { ME } from '../auth/useAuth.ts';

const profileKey = (username: string) => ['profile', username.toLowerCase()] as const;

// null when nobody has this name
async function fetchProfile(username: string): Promise<PublicProfile | null> {
  try {
    const body = await api.get(`users/${encodeURIComponent(username)}`).json<ProfileResponse>();
    return body.profile;
  } catch (error) {
    if (isHTTPError(error) && error.response.status === 404) {
      return null;
    }
    throw error;
  }
}

export function useProfile(username: string) {
  return useQuery({ queryKey: profileKey(username), queryFn: () => fetchProfile(username), retry: false });
}

// the user after a change.. also the profile page of that user, so it shows without loading
function useSaveUser() {
  const queryClient = useQueryClient();
  return ({ user }: AuthResponse) => {
    queryClient.setQueryData(ME, user);
    queryClient.setQueryData<PublicProfile>(profileKey(user.username), {
      id: user.id,
      username: user.username,
      avatar: user.avatar,
      createdAt: user.createdAt,
    });
  };
}

export function useUpdateUsername() {
  return useMutation({
    mutationFn: (input: UpdateUsernameInput) => api.patch('users/me', { json: input }).json<AuthResponse>(),
    onSuccess: useSaveUser(),
  });
}

export function useUploadAvatar() {
  return useMutation({
    mutationFn: (file: File) => api.put('users/me/avatar', { body: file, timeout: 60_000 }).json<AuthResponse>(),
    onSuccess: useSaveUser(),
  });
}

export function useRemoveAvatar() {
  return useMutation({
    mutationFn: () => api.delete('users/me/avatar').json<AuthResponse>(),
    onSuccess: useSaveUser(),
  });
}
