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

export function useUpdateUsername() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateUsernameInput) => api.patch('users/me', { json: input }).json<AuthResponse>(),
    onSuccess: ({ user }) => {
      queryClient.setQueryData(ME, user);
      // the page under the new name opens without loading
      queryClient.setQueryData<PublicProfile>(profileKey(user.username), {
        id: user.id,
        username: user.username,
        createdAt: user.createdAt,
      });
    },
  });
}
