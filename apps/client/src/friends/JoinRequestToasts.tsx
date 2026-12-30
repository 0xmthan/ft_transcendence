import { useEffect } from 'react';
import { JOIN_REQUEST_MS, type FriendUser } from '@ft/shared';
import { t } from '../i18n/index.ts';
import Button from '../ui/Button.tsx';
import Toast from '../ui/Toast.tsx';
import type { JoinRequests } from './useJoinRequests.ts';

function Request({ user, joining }: { user: FriendUser; joining: JoinRequests }) {
  const { forget, answer } = joining;

  useEffect(() => {
    const timer = window.setTimeout(() => forget(user.id), JOIN_REQUEST_MS);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one timer for each request
  }, [user]);

  return (
    <Toast
      icon="users"
      footer={
        <div className="pointer-events-auto flex gap-6 pb-1">
          <Button variant="text" icon="check" onClick={() => void answer(user.id, true)}>
            {t('friends.accept')}
          </Button>
          <Button variant="text" active={false} icon="close" onClick={() => void answer(user.id, false)}>
            {t('friends.decline')}
          </Button>
        </div>
      }
    >
      {t('friends.wantsToJoin', { name: user.username })}
    </Toast>
  );
}

export default function JoinRequestToasts({ joining }: { joining: JoinRequests }) {
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-6 flex flex-col items-center gap-2 font-sans select-none"
    >
      {joining.requests.map((user) => (
        <Request key={user.id} user={user} joining={joining} />
      ))}
      {joining.message !== null && (
        <Toast icon="alert">{t(joining.message.key, { name: joining.message.name ?? '' })}</Toast>
      )}
    </div>
  );
}
