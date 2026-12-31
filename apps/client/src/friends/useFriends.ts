import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { FriendsResponse } from '@ft/shared';
import { api } from '../api.ts';
import { socket } from '../realtime/socket.ts';

const FRIENDS = ['friends'] as const;

// used once, in App.. the server says when something changed, and we ask for the list again
export function useFriends(userId: number | null) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (userId === null) return;
    const refresh = () => void queryClient.invalidateQueries({ queryKey: FRIENDS });
    socket.on('friends:changed', refresh);
    socket.on('connect', refresh); // something may have changed while we were away
    return () => {
      socket.off('friends:changed', refresh);
      socket.off('connect', refresh);
    };
  }, [userId, queryClient]);

  return useQuery({
    queryKey: [...FRIENDS, userId],
    queryFn: () => api.get('friends').json<FriendsResponse>(),
    enabled: userId !== null,
  });
}

export type FriendsQuery = ReturnType<typeof useFriends>;

function useFriendsMutation<T>(send: (input: T) => Promise<FriendsResponse>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: send,
    onSettled: () => queryClient.invalidateQueries({ queryKey: FRIENDS }),
  });
}

export const useAddFriend = () =>
  useFriendsMutation((username: string) => api.post('friends', { json: { username } }).json<FriendsResponse>());

export const useAcceptFriend = () =>
  useFriendsMutation((id: number) => api.post(`friends/${id}/accept`).json<FriendsResponse>());

// declines, cancels or unfriends
export const useRemoveFriend = () =>
  useFriendsMutation((id: number) => api.delete(`friends/${id}`).json<FriendsResponse>());
