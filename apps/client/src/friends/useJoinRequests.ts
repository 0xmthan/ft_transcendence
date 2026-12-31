import { useEffect, useEffectEvent, useState } from 'react';
import { JOIN_REQUEST_MS, type FriendUser, type JoinAnswer } from '@ft/shared';
import { api } from '../api.ts';
import { toFormErrors } from '../auth/apiErrors.ts';
import type { MessageKey } from '../i18n/index.ts';
import { socket } from '../realtime/socket.ts';

interface Message {
  key: MessageKey;
  name?: string;
}

const problemOf = (cause: unknown): Message => ({ key: toFormErrors(cause).form ?? 'error.unknown' });

// friends who ask to join our game..
// and our own request to join theirs
export function useJoinRequests(userId: number | null, inRoom: boolean, onAccepted: (code: string) => void) {
  const [requests, setRequests] = useState<FriendUser[]>([]);
  const [asked, setAsked] = useState<number | null>(null);
  const [message, setMessage] = useState<Message | null>(null);

  const forget = (id: number) => setRequests((current) => current.filter((user) => user.id !== id));

  const onRequest = useEffectEvent((user: FriendUser) => {
    if (inRoom) setRequests((current) => [...current.filter(({ id }) => id !== user.id), user]);
  });

  const onAnswer = useEffectEvent((answer: JoinAnswer) => {
    if (answer.userId !== asked) return;
    setAsked(null);
    if (answer.code === null) setMessage({ key: 'friends.refused', name: answer.username });
    else if (!inRoom) onAccepted(answer.code);
  });

  useEffect(() => {
    if (userId === null) return;
    const request = (user: FriendUser) => onRequest(user);
    const answer = (value: JoinAnswer) => onAnswer(value);
    socket.on('friend:join_request', request);
    socket.on('friend:join_answer', answer);
    return () => {
      socket.off('friend:join_request', request);
      socket.off('friend:join_answer', answer);
      setRequests([]);
      setAsked(null);
      setMessage(null);
    };
  }, [userId]);

  useEffect(() => {
    if (asked === null) return;
    const timer = window.setTimeout(() => setAsked(null), JOIN_REQUEST_MS);
    return () => window.clearTimeout(timer);
  }, [asked]);

  useEffect(() => {
    if (message === null) return;
    const timer = window.setTimeout(() => setMessage(null), 4000);
    return () => window.clearTimeout(timer);
  }, [message]);

  return {
    requests: inRoom ? requests : [],
    asked,
    message,
    forget,
    ask: async (id: number) => {
      setAsked(id);
      setMessage(null);
      try {
        await api.post(`friends/${id}/join-request`);
      } catch (cause) {
        setAsked(null);
        setMessage(problemOf(cause));
      }
    },
    answer: async (id: number, accept: boolean) => {
      forget(id);
      try {
        await api.post(`friends/${id}/join-answer`, { json: { accept } });
      } catch (cause) {
        setMessage(problemOf(cause));
      }
    },
  };
}

export type JoinRequests = ReturnType<typeof useJoinRequests>;
