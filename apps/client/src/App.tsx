import { useEffect, useState } from 'react';
import { useLogout, useMe } from './auth/useAuth.ts';
import { DebugWorld } from './game/debug/DebugWorld.ts';
import Game from './game/Game.tsx';
import LegalModal, { LegalFooter } from './legal/LegalModal.tsx';
import { useLegalPage } from './legal/useLegalPage.ts';
import { useConnection } from './realtime/useConnection.ts';
import { forgetRoom, useRoom } from './realtime/useRoom.ts';
import AuthPanel from './ui/AuthPanel.tsx';
import Avatar from './ui/Avatar.tsx';
import Button from './ui/Button.tsx';
import DebugPanel from './ui/DebugPanel.tsx';
import Icon from './ui/Icon.tsx';
import { MenuScreen } from './ui/Menu.tsx';
import PingBadge from './ui/PingBadge.tsx';
import { PlayerHud } from './ui/PlayerHud.tsx';
import RoomNotices from './ui/RoomNotices.tsx';
import { JoinPanel, RoomMessage, RoomPanel } from './ui/RoomPanels.tsx';

type MenuKind = 'main' | 'auth' | 'join' | 'room' | 'pause';

// where Esc and the back button go
const BACK: Partial<Record<MenuKind, MenuKind>> = { auth: 'main', join: 'main' };

// the menu to really show.. a room can open or close while any menu is selected
function visibleMenu(menu: MenuKind, loggedIn: boolean, inRoom: boolean, debugging: boolean): MenuKind {
  if (debugging) return menu === 'pause' ? 'pause' : 'main';
  if (!loggedIn) return menu === 'auth' ? 'auth' : 'main';
  if (inRoom) return menu === 'pause' ? 'pause' : 'room';
  return menu === 'join' ? 'join' : 'main';
}

export default function App() {
  const [menuWanted, setMenuOpen] = useState(true);
  const [selectedMenu, setMenu] = useState<MenuKind>('main');
  const me = useMe();
  const logout = useLogout();
  const checking = me.isPending;
  const username = me.data?.username ?? null;
  const userId = me.data?.id ?? null;
  const connection = useConnection(userId);
  const { room, pending, message, clearMessage, notices, dismissNotice, create, join, leave } = useRoom(userId);
  const roomDisabled = pending || connection !== 'connected';
  // development only: a local world that needs no login, server or database
  const [debugWorld, setDebugWorld] = useState<DebugWorld | null>(null);
  const debugging = debugWorld !== null;
  const menu = visibleMenu(selectedMenu, username !== null, room !== null, debugging);
  const menuOpen = menuWanted || (room === null && !debugging); // the game is only playable in a room
  const legal = useLegalPage();

  const openMenu = (next: MenuKind) => {
    clearMessage();
    setMenu(next);
  };

  // a new room always starts on its menu, even if the last one closed during play
  const openRoom = async (enter: () => Promise<boolean>) => {
    setMenuOpen(true);
    if (await enter()) setMenu('room');
  };

  const leaveRoom = () => {
    leave();
    setMenu('main');
    setMenuOpen(true);
  };

  const enterDebugWorld = () => {
    clearMessage();
    setDebugWorld(new DebugWorld());
    setMenuOpen(false);
  };

  const leaveDebugWorld = () => {
    setDebugWorld(null);
    setMenu('main');
    setMenuOpen(true);
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (legal.page !== null) return;
      if (event.key === 'Enter') {
        const target = event.target as HTMLElement;
        if (!menuOpen || target.closest('button, input')) return;
        if (menu === 'main' && !checking && username === null) {
          event.preventDefault();
          setMenu('auth');
        } else if (menu === 'room') {
          event.preventDefault();
          setMenuOpen(false);
        }
        return;
      }
      if (event.key !== 'Escape') return;
      if (!menuOpen) {
        setMenu('pause');
        setMenuOpen(true);
      } else if (menu === 'pause') {
        setMenuOpen(false);
      } else if (BACK[menu] !== undefined) {
        clearMessage();
        setMenu(BACK[menu]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen, menu, checking, username, legal.page, clearMessage]);

  const back = BACK[menu];
  const topLeft =
    back !== undefined ? (
      <Button variant="text" active={false} icon="arrowLeft" hint="Esc" onClick={() => openMenu(back)}>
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

  return (
    <>
      <Game
        playing={!menuOpen && legal.page === null}
        selfId={room === null || debugging ? null : userId}
        debugWorld={debugWorld}
      />
      <div className="pointer-events-none fixed inset-0" inert={legal.page !== null}>
        <MenuScreen open={menuOpen} topLeft={topLeft} topRight={topRight} footer={<LegalFooter onOpen={legal.open} />}>
          {menu === 'main' && (
            <>
              <h1 className="mb-8 flex items-center gap-4 font-display text-display font-semibold tracking-wide">
                <Icon name="flame" className="size-10 text-fire-500" />
                Will Freeze Together
              </h1>
              {!checking && username === null && (
                <Button onClick={() => openMenu('auth')} hint="Enter">
                  Log in
                </Button>
              )}
              {username !== null && (
                <>
                  <Button onClick={() => void openRoom(create)} disabled={roomDisabled}>
                    Create game
                  </Button>
                  <Button onClick={() => openMenu('join')}>Join game</Button>
                </>
              )}
              {import.meta.env.DEV && <Button onClick={enterDebugWorld}>Debug world</Button>}
              <RoomMessage>{message}</RoomMessage>
            </>
          )}
          {menu === 'auth' && <AuthPanel onLoggedIn={() => setMenu('main')} onOpenLegal={legal.open} />}
          {menu === 'join' && (
            <JoinPanel
              disabled={roomDisabled}
              message={message}
              onChange={clearMessage}
              onJoin={(code) => void openRoom(() => join(code))}
            />
          )}
          {menu === 'room' && room !== null && (
            <RoomPanel room={room} userId={userId} onEnter={() => setMenuOpen(false)} onLeave={leaveRoom} />
          )}
          {menu === 'pause' && (
            <>
              <Button onClick={() => setMenuOpen(false)} hint="Esc">
                Resume
              </Button>
              {debugging ? (
                <Button onClick={leaveDebugWorld}>Leave debug</Button>
              ) : (
                <>
                  <Button onClick={() => setMenu('room')}>Game room</Button>
                  <Button onClick={leaveRoom}>Leave game</Button>
                </>
              )}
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
    </>
  );
}
