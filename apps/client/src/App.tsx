import { useEffect, useState } from 'react';
import type { RoomState } from '@ft/shared';
import { useLogout, useMe } from './auth/useAuth.ts';
import { useCharacter } from './character/useCharacter.ts';
import { DebugWorld } from './game/debug/DebugWorld.ts';
import Game from './game/Game.tsx';
import LegalModal, { LegalFooter } from './legal/LegalModal.tsx';
import { useLegalPage } from './legal/useLegalPage.ts';
import { useConnection } from './realtime/useConnection.ts';
import { MODE_LABELS, startProblem } from './realtime/startProblem.ts';
import { forgetRoom, useRoom } from './realtime/useRoom.ts';
import AuthPanel from './ui/AuthPanel.tsx';
import Avatar from './ui/Avatar.tsx';
import Button from './ui/Button.tsx';
import CustomisePanel from './ui/CustomisePanel.tsx';
import DebugPanel from './ui/DebugPanel.tsx';
import Icon from './ui/Icon.tsx';
import { MenuScreen } from './ui/Menu.tsx';
import PingBadge from './ui/PingBadge.tsx';
import { PlayerHud } from './ui/PlayerHud.tsx';
import RoomNotices from './ui/RoomNotices.tsx';
import { JoinPanel, RoomMessage, RoomPanel } from './ui/RoomPanels.tsx';
import { socket } from './realtime/socket.ts';

type MenuKind = 'main' | 'auth' | 'create' | 'join' | 'room' | 'pause' | 'customise';

const BACK: Partial<Record<MenuKind, MenuKind>> = { auth: 'main', create: 'main', join: 'main', customise: 'main' };

function visibleMenu(menu: MenuKind, loggedIn: boolean, room: RoomState | null, debugging: boolean): MenuKind {
  if (debugging) return menu === 'pause' ? 'pause' : 'main';
  if (room !== null && loggedIn) return 'room'; // the lobby, and the pause menu during a match
  if (menu === 'customise') return 'customise';
  if (!loggedIn) return menu === 'auth' ? 'auth' : 'main';
  return menu === 'create' || menu === 'join' ? menu : 'main';
}

export default function App() {
  const [menuWanted, setMenuOpen] = useState(false);
  const [selectedMenu, setMenu] = useState<MenuKind>('main');
  const me = useMe();
  const logout = useLogout();
  const checking = me.isPending;
  const username = me.data?.username ?? null;
  const userId = me.data?.id ?? null;
  const connection = useConnection(userId);
  const { room, pending, message, clearMessage, notices, dismissNotice, create, join, start, leave } = useRoom(userId);
  const roomDisabled = pending || connection !== 'connected';
  // development only: a local world that needs no login, server or database
  const [debugWorld, setDebugWorld] = useState<DebugWorld | null>(null);
  const debugging = debugWorld !== null;
  const menu = visibleMenu(selectedMenu, username !== null, room, debugging);
  const canStart = room?.phase === 'waiting' && !roomDisabled && startProblem(room, userId) === null;
  const playable = debugging || room?.phase === 'playing';
  const menuOpen = menuWanted || !playable;
  const [wasPlayable, setWasPlayable] = useState(playable);
  if (playable !== wasPlayable) {
    setWasPlayable(playable);
    setMenuOpen(false);
  }
  const legal = useLegalPage();
  const character = useCharacter();

  const openMenu = (next: MenuKind) => {
    clearMessage();
    setMenu(next);
  };

  const openCustomise = () => {
    character.open();
    openMenu('customise');
  };

  const saveCharacter = async () => {
    if (await character.save()) setMenu('main');
  };

  const openRoom = async (enter: () => Promise<boolean>) => {
    if (await enter()) setMenu('room');
  };

  const leaveRoom = () => {
    leave();
    setMenu('main');
  };

  const enterDebugWorld = () => {
    clearMessage();
    setDebugWorld(new DebugWorld());
  };

  const leaveDebugWorld = () => {
    setDebugWorld(null);
    setMenu('main');
    setMenuOpen(false);
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (legal.page !== null || character.saving) return;
      if (event.key === 'Enter') {
        const target = event.target as HTMLElement;
        if (!menuOpen || target.closest('button, input')) return;
        if (menu === 'main' && !checking && username === null) {
          event.preventDefault();
          setMenu('auth');
        } else if (menu === 'room' && canStart) {
          event.preventDefault();
          void start();
        }
        return;
      }
      if (event.key !== 'Escape') return;
      if (!menuOpen) {
        setMenu('pause');
        setMenuOpen(true);
      } else if (playable) {
        setMenuOpen(false);
      } else if (BACK[menu] !== undefined) {
        clearMessage();
        setMenu(BACK[menu]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const back = BACK[menu];
  const topLeft =
    back !== undefined ? (
      <Button
        variant="text"
        active={false}
        disabled={character.saving}
        icon="arrowLeft"
        hint="Esc"
        onClick={() => openMenu(back)}
      >
        Back
      </Button>
    ) : undefined;

  const topRight =
    menu === 'main' && username !== null ? (
      <>
        <span className="flex items-center gap-2 text-body text-snow/60">
          <Avatar name={username} tone="self" />
          {username}
        </span>
        <Button
          variant="text"
          active={false}
          icon="logOut"
          onClick={() => logout.mutate(undefined, { onSuccess: forgetRoom })}
        >
          Log out
        </Button>
      </>
    ) : undefined;

  const [winDuration, setWinDuration] = useState<number | null>(null);

  useEffect(() => {
    const onWon = (payload: { durationSeconds: number }) => {
      setWinDuration(payload.durationSeconds);
    };
    socket.on('room:won', onWon);
    return () => {
      socket.off('room:won', onWon);
    };
  }, []);

  const handleReturnMenu = () => {
    setWinDuration(null);
    leaveRoom();
  };

  return (
    <>
      <Game
        playing={!menuOpen && legal.page === null}
        selfId={playable && !debugging ? userId : null}
        debugWorld={debugWorld}
        character={character.saved}
        customising={menu === 'customise' ? character.customising : null}
      />
      <div className="pointer-events-none fixed inset-0" inert={legal.page !== null}>
        <MenuScreen
          open={menuOpen}
          showWorld={menu === 'customise'}
          topLeft={topLeft}
          topRight={topRight}
          footer={<LegalFooter onOpen={legal.open} />}
        >
          {menu === 'main' && (
            <>
              <h1 className="mb-8 flex items-center gap-4 font-display text-display font-semibold tracking-wide">
                <Icon name="flame" className="size-10 text-fire-500" />
                Will Freeze Together
              </h1>
              {!checking && username === null && (
                <Button icon="logIn" onClick={() => openMenu('auth')} hint="Enter">
                  Log in
                </Button>
              )}
              {username !== null && (
                <>
                  <Button icon="tent" onClick={() => openMenu('create')}>
                    Create game
                  </Button>
                  <Button icon="users" onClick={() => openMenu('join')}>
                    Join game
                  </Button>
                </>
              )}
              <Button icon="shirt" onClick={openCustomise}>
                Customise
              </Button>
              {import.meta.env.DEV && (
                <Button icon="bug" onClick={enterDebugWorld}>
                  Debug world
                </Button>
              )}
              <RoomMessage>{message}</RoomMessage>
            </>
          )}
          {menu === 'customise' && <CustomisePanel character={character} onSave={() => void saveCharacter()} />}
          {menu === 'auth' && <AuthPanel onLoggedIn={() => setMenu('main')} onOpenLegal={legal.open} />}
          {menu === 'create' && (
            <>
              <Button onClick={() => void openRoom(() => create('coop'))} disabled={roomDisabled}>
                {MODE_LABELS.coop}
              </Button>
              <Button onClick={() => void openRoom(() => create('duel'))} disabled={roomDisabled}>
                {MODE_LABELS.duel}
              </Button>
              <RoomMessage>{message}</RoomMessage>
            </>
          )}
          {menu === 'join' && (
            <JoinPanel
              disabled={roomDisabled}
              message={message}
              onChange={clearMessage}
              onJoin={(code) => void openRoom(() => join(code))}
            />
          )}
          {menu === 'room' && room !== null && (
            <RoomPanel
              room={room}
              userId={userId}
              disabled={roomDisabled}
              message={message}
              onStart={() => void start()}
              onResume={() => setMenuOpen(false)}
              onLeave={leaveRoom}
            />
          )}
          {menu === 'pause' && (
            <>
              <Button onClick={() => setMenuOpen(false)} hint="Esc">
                Resume
              </Button>
              <Button onClick={leaveDebugWorld}>Leave debug</Button>
            </>
          )}
        </MenuScreen>
      </div>
      <RoomNotices notices={notices} onDone={dismissNotice} />
      {username !== null && <PingBadge status={connection} />}
      {import.meta.env.DEV && debugWorld !== null && !menuOpen && legal.page === null && (
        <DebugPanel world={debugWorld} />
      )}
      {username !== null && !debugging && !menuOpen && legal.page === null && <PlayerHud userId={userId} />}
      {legal.page !== null && <LegalModal page={legal.page} onClose={legal.close} />}
      {winDuration !== null && <VictoryOverlay durationSeconds={winDuration} onReturnMenu={handleReturnMenu} />}
    </>
  );
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return mins > 0 ? `${mins} dk ${secs} sn` : `${secs} sn`;
}

function VictoryOverlay({ durationSeconds, onReturnMenu }: { durationSeconds: number; onReturnMenu: () => void }) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-night-950/80 px-4">
      <div className="w-full max-w-sm rounded-xl border border-white/15 bg-night-900 p-6 text-center text-snow">
        <h2 className="font-display text-2xl font-bold text-amber-300">Tebrikler!</h2>
        <p className="mt-2 text-sm text-snow/80">
          Ateşi 4. seviyeye taşıdınız. Süre: {formatDuration(durationSeconds)}
        </p>
        <div className="mt-5 flex justify-center">
          <Button onClick={onReturnMenu}>Ana Menüye Dön</Button>
        </div>
      </div>
    </div>
  );
}
