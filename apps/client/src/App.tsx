import { useEffect, useState } from 'react';
import Game from './game/Game.tsx';
import { MenuButton, MenuScreen } from './ui/Menu.tsx';

type MenuKind = 'main' | 'pause';

export default function App() {
  const [menuOpen, setMenuOpen] = useState(true);
  const [menu, setMenu] = useState<MenuKind>('main');

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.repeat) return;
      if (!menuOpen) {
        setMenu('pause');
        setMenuOpen(true);
      } else if (menu === 'pause') {
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen, menu]);

  return (
    <>
      <Game playing={!menuOpen} />
      <div className="pointer-events-none fixed inset-0">
        <MenuScreen open={menuOpen}>
          {menu === 'main' ? (
            <>
              <h1 className="mb-8 font-display text-5xl font-semibold tracking-wide">[isim?]</h1>
              <MenuButton onClick={() => setMenuOpen(false)}>Play</MenuButton>
            </>
          ) : (
            <>
              <MenuButton onClick={() => setMenuOpen(false)}>Resume</MenuButton>
              <MenuButton onClick={() => setMenu('main')}>Main menu</MenuButton>
            </>
          )}
        </MenuScreen>
      </div>
    </>
  );
}
