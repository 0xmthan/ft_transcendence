import Card from '../ui/Card.tsx';
import Icon from '../ui/Icon.tsx';
import { t } from '../i18n/index.ts';

export default function FriendsPage() {
  return (
    <Card className="flex w-full max-w-md flex-col gap-4 p-6">
      <div className="flex items-center gap-3">
        <Icon name="users" className="size-6 text-fire-500" />
        <h1 className="font-display text-title font-semibold tracking-label text-snow uppercase">
          {t('menu.friends')}
        </h1>
      </div>
      <p className="text-body text-snow/60">{t('page.friends.text')}</p>
    </Card>
  );
}
