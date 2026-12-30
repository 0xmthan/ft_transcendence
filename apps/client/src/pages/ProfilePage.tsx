import { useParams } from 'react-router';
import Avatar from '../ui/Avatar.tsx';
import Badge from '../ui/Badge.tsx';
import Card from '../ui/Card.tsx';
import Icon from '../ui/Icon.tsx';
import { t } from '../i18n/index.ts';
import NotFoundPage from './NotFoundPage.tsx';

export default function ProfilePage({ currentUsername }: { currentUsername: string | null }) {
  const params = useParams();
  const username = params.username;

  if (username === undefined || username.length === 0) {
    return <NotFoundPage />;
  }

  const isOwnProfile = currentUsername !== null && currentUsername === username;
  let avatarTone: 'self' | 'other' = 'other';
  if (isOwnProfile === true) {
    avatarTone = 'self';
  }

  return (
    <Card className="flex w-full max-w-md flex-col gap-5 p-6">
      <div className="flex items-center gap-3">
        <Avatar name={username} tone={avatarTone} />
        <div className="flex flex-col gap-1">
          <h1 lang="en" className="font-display text-title font-semibold tracking-label text-snow uppercase">
            {username}
          </h1>
          {isOwnProfile === true && (
            <Badge tone="frost" dot>
              {t('page.profile.own')}
            </Badge>
          )}
        </div>
      </div>

      <div className="flex items-start gap-3 border-t border-snow/10 pt-4 text-body text-snow/60">
        <Icon name="user" className="mt-0.5 size-4 text-fire-500" />
        <p>{t('page.profile.text')}</p>
      </div>
    </Card>
  );
}
