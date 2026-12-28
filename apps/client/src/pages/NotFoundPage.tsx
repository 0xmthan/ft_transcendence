import { useLocation, useNavigate } from 'react-router';
import Button from '../ui/Button.tsx';
import Card from '../ui/Card.tsx';
import Icon from '../ui/Icon.tsx';

export default function NotFoundPage() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <Card className="flex w-full max-w-md flex-col gap-5 p-6">
      <div className="flex items-center gap-3">
        <Icon name="alert" className="size-6 text-fire-500" />
        <h1 className="font-display text-title font-semibold tracking-label text-snow uppercase">Page not found</h1>
      </div>
      <p className="text-body text-snow/60">
        No page matches <span className="font-mono text-snow">{location.pathname}</span>.
      </p>
      <div>
        <Button icon="arrowLeft" onClick={() => navigate('/')}>
          Back to menu
        </Button>
      </div>
    </Card>
  );
}
