import { useState, type ReactNode, type SubmitEvent } from 'react';
import { Link } from 'react-router';
import { friendRequestSchema, type Friend, type FriendStatus, type FriendUser } from '@ft/shared';
import { toFormErrors, toValidationMessage } from '../auth/apiErrors.ts';
import { useAcceptFriend, useAddFriend, useRemoveFriend, type FriendsQuery } from '../friends/useFriends.ts';
import type { JoinRequests } from '../friends/useJoinRequests.ts';
import { t, type MessageKey } from '../i18n/index.ts';
import Avatar from '../ui/Avatar.tsx';
import Badge, { type BadgeTone } from '../ui/Badge.tsx';
import Button from '../ui/Button.tsx';
import Card from '../ui/Card.tsx';
import Icon from '../ui/Icon.tsx';
import Input from '../ui/Input.tsx';

// in the order of the list
const STATUS: Record<FriendStatus, BadgeTone> = {
  lobby: 'frost',
  playing: 'warning',
  online: 'success',
  offline: 'neutral',
};
const ORDER = Object.keys(STATUS);

const problemOf = (cause: unknown): MessageKey => toFormErrors(cause).form ?? 'error.unknown';

function AddFriend() {
  const [username, setUsername] = useState('');
  const [error, setError] = useState<MessageKey | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const add = useAddFriend();

  const onSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (add.isPending) return;
    const parsed = friendRequestSchema.safeParse({ username });
    if (!parsed.success) return setError(toValidationMessage(parsed.error.issues[0].message));
    add.mutate(parsed.data.username, {
      onSuccess: ({ friends }) => {
        const name = parsed.data.username.toLowerCase();
        const accepted = friends.some((friend) => friend.username.toLowerCase() === name);
        setSentTo(accepted ? null : parsed.data.username);
        setUsername('');
      },
      onError: (cause) => setError(problemOf(cause)),
    });
  };

  return (
    <form noValidate className="flex flex-col gap-3" onSubmit={onSubmit}>
      <Input
        type="text"
        name="friend"
        label={t('friends.add')}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        value={username}
        error={error && t(error)}
        onChange={(event) => {
          setUsername(event.target.value);
          setError(null);
          setSentTo(null);
        }}
      />
      <div className="flex items-center gap-4">
        <Button type="submit" variant="text" disabled={add.isPending}>
          {t('friends.send')}
        </Button>
        <span role="status" className="text-caption text-moss-400">
          {sentTo !== null && t('friends.sentTo', { name: sentTo })}
        </span>
      </div>
    </form>
  );
}

function UserRow({ user, status, children }: { user: FriendUser; status?: FriendStatus; children: ReactNode }) {
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <Avatar name={user.username} avatar={user.avatar} tone={status === 'offline' ? 'away' : 'other'} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Link
          to={`/profile/${encodeURIComponent(user.username)}`}
          className="truncate text-body text-snow hover:underline focus-visible:underline focus-visible:outline-none"
        >
          {user.username}
        </Link>
        {status !== undefined && (
          <Badge tone={STATUS[status]} dot>
            {t(`friends.status.${status}`)}
          </Badge>
        )}
      </div>
      <div className="flex items-center gap-4">{children}</div>
    </li>
  );
}

function RemoveFriend({ onRemove, disabled }: { onRemove: () => void; disabled: boolean }) {
  const [sure, setSure] = useState(false);
  return sure ? (
    <>
      <Button variant="text" disabled={disabled} onClick={onRemove}>
        {t('friends.remove')}
      </Button>
      <Button variant="text" active={false} onClick={() => setSure(false)}>
        {t('friends.keep')}
      </Button>
    </>
  ) : (
    <Button variant="text" active={false} onClick={() => setSure(true)}>
      <Icon name="close" label={t('friends.removeFriend')} />
    </Button>
  );
}

function Section({ title, count, children }: { title: string; count: number; children: ReactNode }) {
  if (count === 0) return null;
  return (
    <section className="flex flex-col gap-3 border-t border-snow/10 pt-4">
      <h2 className="text-caption tracking-wide text-snow/60">
        {title} · {count}
      </h2>
      <ul className="flex flex-col gap-3">{children}</ul>
    </section>
  );
}

export default function FriendsPage({
  query,
  joining,
  inRoom,
}: {
  query: FriendsQuery;
  joining: JoinRequests;
  inRoom: boolean;
}) {
  const accept = useAcceptFriend();
  const remove = useRemoveFriend();
  const busy = accept.isPending || remove.isPending;
  const failed = accept.error ?? remove.error;
  const { data } = query;
  const byStatus = (a: Friend, b: Friend) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status);
  const friends = [...(data?.friends ?? [])].sort(byStatus);

  return (
    <Card className="flex w-full max-w-md flex-col gap-5 p-6">
      <div className="flex items-center gap-3">
        <Icon name="users" className="size-6 text-fire-500" />
        <h1 className="font-display text-title font-semibold tracking-label text-snow uppercase">
          {t('menu.friends')}
        </h1>
      </div>
      <AddFriend />

      {data === undefined && (
        <p className="text-body text-snow/60">{t(query.isError ? 'friends.loadFailed' : 'friends.loading')}</p>
      )}
      {query.isError && (
        <Button variant="text" disabled={query.isFetching} onClick={() => void query.refetch()}>
          {t('app.tryAgain')}
        </Button>
      )}
      {failed !== null && (
        <p role="alert" className="text-body text-ember-400">
          {t(problemOf(failed))}
        </p>
      )}

      <Section title={t('friends.requests')} count={data?.incoming.length ?? 0}>
        {data?.incoming.map((user) => (
          <UserRow key={user.id} user={user}>
            <Button variant="text" disabled={busy} onClick={() => accept.mutate(user.id)}>
              {t('friends.accept')}
            </Button>
            <Button variant="text" active={false} disabled={busy} onClick={() => remove.mutate(user.id)}>
              {t('friends.decline')}
            </Button>
          </UserRow>
        ))}
      </Section>

      <Section title={t('friends.yours')} count={friends.length}>
        {friends.map((friend) => (
          <UserRow key={friend.id} user={friend} status={friend.status}>
            {friend.canJoin && !inRoom && (
              <Button variant="text" disabled={joining.asked !== null} onClick={() => void joining.ask(friend.id)}>
                {t(joining.asked === friend.id ? 'friends.asked' : 'friends.askJoin')}
              </Button>
            )}
            <RemoveFriend disabled={busy} onRemove={() => remove.mutate(friend.id)} />
          </UserRow>
        ))}
      </Section>
      {data !== undefined && friends.length === 0 && (
        <p className="border-t border-snow/10 pt-4 text-body text-snow/60">{t('friends.none')}</p>
      )}

      <Section title={t('friends.sent')} count={data?.outgoing.length ?? 0}>
        {data?.outgoing.map((user) => (
          <UserRow key={user.id} user={user}>
            <Button variant="text" active={false} disabled={busy} onClick={() => remove.mutate(user.id)}>
              {t('friends.cancel')}
            </Button>
          </UserRow>
        ))}
      </Section>
    </Card>
  );
}
