import Card from '../ui/Card.tsx';
import Icon from '../ui/Icon.tsx';

export default function FriendsPage() {
  return (
    <Card className="flex w-full max-w-md flex-col gap-4 p-6">
      <div className="flex items-center gap-3">
        <Icon name="users" className="size-6 text-fire-500" />
        <h1 className="font-display text-title font-semibold tracking-label text-snow uppercase">Friends</h1>
      </div>
      <p className="text-body text-snow/60">
        Your friend list, incoming and outgoing requests, and live online status will appear here.
      </p>
    </Card>
  );
}
