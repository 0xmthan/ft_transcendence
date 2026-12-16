import { useCallback, useEffect, useState } from 'react';
import { useLogout, useMe } from './auth/useAuth.ts';
import Game from './game/Game.tsx';
import LegalModal, { LegalFooter } from './legal/LegalModal.tsx';
import { useLegalPage } from './legal/useLegalPage.ts';
import { useConnection } from './realtime/useConnection.ts';
import AuthPanel from './ui/AuthPanel.tsx';
import { MenuButton, MenuScreen, TextButton } from './ui/Menu.tsx';
import PingBadge from './ui/PingBadge.tsx';

type MenuKind = 'main' | 'auth' | 'pause';

export default function App() {
  const [menuOpen, setMenuOpen] = useState(true);
  const [menu, setMenu] = useState<MenuKind>('main');
  const me = useMe();
  const logout = useLogout();
  const checking = me.isPending;
  const username = me.data?.username ?? null;
  const connection = useConnection(me.data?.id ?? null);
  const legal = useLegalPage();

  const play = useCallback(() => {
    if (checking) return;
    if (username === null) {
      setMenu('auth');
    } else {
      setMenuOpen(false);
    }
  }, [checking, username]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (legal.page !== null) return;
      if (event.key === 'Enter') {
        const target = event.target as HTMLElement;
        if (menuOpen && menu === 'main' && !target.closest('button, input')) {
          event.preventDefault();
          play();
        }
        return;
      }
      if (event.key !== 'Escape') return;
      if (!menuOpen) {
        setMenu('pause');
        setMenuOpen(true);
      } else if (menu === 'pause') {
        setMenuOpen(false);
      } else if (menu === 'auth') {
        setMenu('main');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen, menu, play, legal.page]);

  const topLeft =
    menu === 'auth' ? (
      <TextButton active={false} hint="Esc" onClick={() => setMenu('main')}>
        ← Back
      </TextButton>
    ) : undefined;

  const topRight =
    menu === 'main' && username !== null ? (
      <>
        <span className="text-sm text-white/60">{username}</span>
        <TextButton active={false} onClick={() => logout.mutate()}>
          Log out
        </TextButton>
      </>
    ) : undefined;

  return (
    <>
      <Game playing={!menuOpen && legal.page === null} username={username} />
      <div className="pointer-events-none fixed inset-0" inert={legal.page !== null}>
        <MenuScreen open={menuOpen} topLeft={topLeft} topRight={topRight} footer={<LegalFooter onOpen={legal.open} />}>
          {menu === 'main' && (
            <>
              <h1 className="mb-8 font-display text-5xl font-semibold tracking-wide">[isim?]</h1>
              {!checking && (
                <MenuButton onClick={play} hint="Enter">
                  {username === null ? 'Log in' : 'Play'}
                </MenuButton>
              )}
            </>
          )}
          {menu === 'auth' && <AuthPanel onLoggedIn={() => setMenu('main')} onOpenLegal={legal.open} />}
          {menu === 'pause' && (
            <>
              <MenuButton onClick={() => setMenuOpen(false)} hint="Esc">
                Resume
              </MenuButton>
              <MenuButton onClick={() => setMenu('main')}>Main menu</MenuButton>
            </>
          )}
        </MenuScreen>
      </div>
      {username !== null && <PingBadge status={connection} />}
      {legal.page !== null && <LegalModal page={legal.page} onClose={legal.close} />}
    </>
  );
}
