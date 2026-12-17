import { FIRE } from '@ft/shared';
import { usePlayerHud } from '../realtime/usePlayerHud';

export function PlayerHud({ userId }: { userId: number | null }) {
  const player_temp_pull: number | null = usePlayerHud(userId);
  const temp_nomalize: number = Math.round(player_temp_pull ?? 0);
  const persentage: number = (temp_nomalize / (FIRE.maxTemp ?? 1)) * 100;

  return (
    <div
      className="
		fixed
		right-4
		top-4
		pointer-events-none
		select-none
		font-sans
		text-sm
		text-white
		flex
		items-center
		gap-2
		rounded-md
		bg-black/60 backdrop-blur-sm border border-white/10 px-3 py-2 rounded-lg"
    >
      Body temperature{' '}
      <div className="w-40 h-2 bg-white/10 rounded">
        <div
          className="h-full"
          style={{
            width: `${persentage}%`,
            backgroundColor: '#FFAC1C',
          }}
        ></div>
      </div>
    </div>
  );
}
