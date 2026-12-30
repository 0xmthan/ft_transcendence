import { useLocation, useNavigate } from 'react-router';
import Button from '../ui/Button.tsx';
import Card from '../ui/Card.tsx';
import Icon from '../ui/Icon.tsx';
import { splitMessage, t } from '../i18n/index.ts';

export default function NotFoundPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [before, , after] = splitMessage('page.notFound.text');

  return (
    <Card className="flex w-full max-w-md flex-col gap-5 p-6">
      <div className="flex items-center gap-3">
        <Icon name="alert" className="size-6 text-fire-500" />
        <h1 className="font-display text-title font-semibold tracking-label text-snow uppercase">
          {t('page.notFound.title')}
        </h1>
      </div>
      <p className="text-body text-snow/60">
        {before}
        <span className="font-mono text-snow">{location.pathname}</span>
        {after}
      </p>
      <div>
        <Button icon="arrowLeft" onClick={() => navigate('/')}>
          {t('app.backToMenu')}
        </Button>
      </div>
    </Card>
  );
}
