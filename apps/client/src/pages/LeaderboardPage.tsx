import Card from '../ui/Card.tsx';
import Icon from '../ui/Icon.tsx';

export default function LeaderboardPage() {
  return (
    <Card className="flex w-full max-w-md flex-col gap-4 p-6">
      <div className="flex items-center gap-3">
        <Icon name="crown" className="size-6 text-fire-500" />
        <h1 className="font-display text-title font-semibold tracking-label text-snow uppercase">Leaderboard</h1>
      </div>
      <p className="text-body text-snow/60">
        Global XP and win rankings across players will appear here once match recording is connected.
      </p>
    </Card>
  );
}
