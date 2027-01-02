import { useState } from 'react';
import { useParams } from 'react-router';
import type { PublicProfile } from '@ft/shared';
import { formatDate, splitMessage, t } from '../i18n/index.ts';
import ApiKeySection from '../profile/ApiKeySection.tsx';
import AvatarForm from '../profile/AvatarForm.tsx';
import TwoFactorSection from '../profile/TwoFactorSection.tsx';
import UsernameForm from '../profile/UsernameForm.tsx';
import { useProfile } from '../profile/useProfile.ts';
import Avatar from '../ui/Avatar.tsx';
import Button from '../ui/Button.tsx';
import Card from '../ui/Card.tsx';
import Icon from '../ui/Icon.tsx';

function ProfileCard({
  profile,
  isOwn,
  twoFactorEnabled,
}: {
  profile: PublicProfile;
  isOwn: boolean;
  twoFactorEnabled: boolean;
}) {
  const [editing, setEditing] = useState(false);

  return (
    <Card className="flex w-full max-w-md flex-col gap-5 p-6">
      <div className="flex items-center gap-4">
        <Avatar name={profile.username} avatar={profile.avatar} tone={isOwn ? 'self' : 'other'} size="large" />
        {/* not uppercase like other titles.. shown the way the user wrote it */}
        <h1 className="min-w-0 text-title font-semibold break-all text-snow">{profile.username}</h1>
      </div>

      <p className="border-t border-snow/10 pt-4 text-body text-snow/60">
        {splitMessage('profile.joined').map((text) =>
          text === 'date' ? (
            <time key={text} dateTime={profile.createdAt}>
              {formatDate(profile.createdAt)}
            </time>
          ) : (
            text
          ),
        )}
      </p>

      {isOwn && <AvatarForm hasAvatar={profile.avatar !== null} />}
      {isOwn && editing && <UsernameForm username={profile.username} onClose={() => setEditing(false)} />}
      {isOwn && !editing && (
        <Button variant="text" active={false} icon="user" onClick={() => setEditing(true)}>
          {t('profile.changeUsername')}
        </Button>
      )}
      {isOwn && <TwoFactorSection enabled={twoFactorEnabled} />}
      {isOwn && <ApiKeySection />}
    </Card>
  );
}

export default function ProfilePage({
  currentUserId,
  twoFactorEnabled = false,
}: {
  currentUserId: number | null;
  twoFactorEnabled?: boolean;
}) {
  const { username = '' } = useParams();
  const { data: profile, isPending, isFetching, refetch } = useProfile(username);

  if (profile) {
    return (
      <ProfileCard
        key={profile.id}
        profile={profile}
        isOwn={profile.id === currentUserId}
        twoFactorEnabled={twoFactorEnabled}
      />
    );
  }

  if (isPending) {
    return (
      <Card className="w-full max-w-md p-6">
        <p className="text-body text-snow/60">{t('profile.loading')}</p>
      </Card>
    );
  }

  const missing = profile === null;
  return (
    <Card className="flex w-full max-w-md flex-col gap-5 p-6">
      <div className="flex items-center gap-3">
        <Icon name="alert" className="size-6 text-fire-500" />
        <h1 className="font-display text-title font-semibold tracking-label text-snow uppercase">
          {t(missing ? 'profile.missing' : 'page.crash.title')}
        </h1>
      </div>
      <p className="text-body break-words text-snow/60">
        {missing ? t('profile.missingText', { name: username }) : t('profile.loadFailed')}
      </p>
      {!missing && (
        <Button variant="text" disabled={isFetching} onClick={() => void refetch()}>
          {t('app.tryAgain')}
        </Button>
      )}
    </Card>
  );
}
