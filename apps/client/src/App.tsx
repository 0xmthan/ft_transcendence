import { useEffect, useState } from 'react';
import { useLogout, useMe } from './auth/useAuth.ts';
import Game from './game/Game.tsx';
import LegalModal, { LegalFooter } from './legal/LegalModal.tsx';
import { useLegalPage } from './legal/useLegalPage.ts';
import { useConnection } from './realtime/useConnection.ts';
import { forgetRoom, useRoom } from './realtime/useRoom.ts';
import AuthPanel from './ui/AuthPanel.tsx';
import { MenuButton, MenuScreen, TextButton } from './ui/Menu.tsx';
import PingBadge from './ui/PingBadge.tsx';
import RoomNotices from './ui/RoomNotices.tsx';
import { JoinPanel, RoomMessage, RoomPanel } from './ui/RoomPanels.tsx';
import { PlayerHud } from './ui/PlayerHud.tsx';

type MenuKind = 'main' | 'auth' | 'join' | 'room' | 'pause';

// where Esc and the back button go
const BACK: Partial<Record<MenuKind, MenuKind>> = { auth: 'main', join: 'main' };

// the menu to really show.. a room can open or close while any menu is selected
function visibleMenu(menu: MenuKind, loggedIn: boolean, inRoom: boolean): MenuKind {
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
  const menu = visibleMenu(selectedMenu, username !== null, room !== null);
  const menuOpen = menuWanted || room === null; // the game is only playable in a room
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
      <TextButton active={false} hint="Esc" onClick={() => openMenu(back)}>
        ← Back
      </TextButton>
    ) : undefined;

  const topRight =
    menu === 'main' && username !== null ? (
      <>
        <span className="text-sm text-white/60">{username}</span>
        <TextButton active={false} onClick={() => logout.mutate(undefined, { onSuccess: forgetRoom })}>
          Log out
        </TextButton>
      </>
    ) : undefined;

  return (
    <>
      <Game playing={!menuOpen && legal.page === null} selfId={room === null ? null : userId} />
      <div className="pointer-events-none fixed inset-0" inert={legal.page !== null}>
        <MenuScreen open={menuOpen} topLeft={topLeft} topRight={topRight} footer={<LegalFooter onOpen={legal.open} />}>
          {menu === 'main' && (
            <>
              <h1 className="mb-8 font-display text-5xl font-semibold tracking-wide">Will Freeze Together</h1>
              {!checking && username === null && (
                <MenuButton onClick={() => openMenu('auth')} hint="Enter">
                  Log in
                </MenuButton>
              )}
              {username !== null && (
                <>
                  <MenuButton onClick={() => void openRoom(create)} disabled={roomDisabled}>
                    Create game
                  </MenuButton>
                  <MenuButton onClick={() => openMenu('join')}>Join game</MenuButton>
                </>
              )}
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
              <MenuButton onClick={() => setMenuOpen(false)} hint="Esc">
                Resume
              </MenuButton>
              <MenuButton onClick={() => setMenu('room')}>Game room</MenuButton>
              <MenuButton onClick={leaveRoom}>Leave game</MenuButton>
            </>
          )}
        </MenuScreen>
      </div>
      <RoomNotices notices={notices} onDone={dismissNotice} />
      {username !== null && <PingBadge status={connection} />}
      {username !== null && !menuOpen && legal.page === null && <PlayerHud userId={userId} />}
      {legal.page !== null && <LegalModal page={legal.page} onClose={legal.close} />}
    </>
  );
}
