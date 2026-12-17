import { FIRE } from '@ft/shared';
import { usePlayerHud } from '../realtime/usePlayerHud';

export function PlayerHud({ userId }: { userId: number | null }) {
  const hud = usePlayerHud(userId);
  const temp: number = Math.round(hud?.body_temp ?? 0);
  const percentage: number = (temp / (FIRE.maxTemp ?? 1)) * 100;
  const exhausted = hud?.exhausted ?? false;

  return (
    <>
      <div
        className={`pointer-events-none fixed inset-0 transition-opacity duration-500 ${
          exhausted ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          boxShadow: 'inset 0 0 160px 30px rgba(131,174,255,0.55), inset 0 0 40px 0 rgba(131,174,255,0.35)',
        }}
      />
      <div className="pointer-events-none fixed top-4 right-4 flex select-none items-center gap-2 rounded-lg border border-white/10 bg-black/60 px-3 py-2 font-sans text-sm text-white backdrop-blur-sm">
        Body temperature
        <div className="h-2 w-40 rounded bg-white/10">
          <div
            className="h-full rounded"
            style={{
              width: `${percentage}%`,
              backgroundColor: exhausted ? '#83aeff' : '#FFAC1C',
            }}
          />
        </div>
      </div>
    </>
  );
}
