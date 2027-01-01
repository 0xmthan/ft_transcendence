import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router';
import type { RoomState } from '@ft/shared';
import { useLogout, useMe } from './auth/useAuth.ts';
import { useCharacter } from './character/useCharacter.ts';
import JoinRequestToasts from './friends/JoinRequestToasts.tsx';
import { useFriends } from './friends/useFriends.ts';
import { useJoinRequests } from './friends/useJoinRequests.ts';
import { DebugWorld } from './game/debug/DebugWorld.ts';
import Game from './game/Game.tsx';
import { hasMessage, t, useLanguage, type MessageKey } from './i18n/index.ts';
import LegalModal, { LegalFooter } from './legal/LegalModal.tsx';
import FriendsPage from './pages/FriendsPage.tsx';
import NotFoundPage from './pages/NotFoundPage.tsx';
import ProfilePage from './pages/ProfilePage.tsx';
import RequireAuth, { RedirectToLogin, readAuthRedirect } from './pages/RequireAuth.tsx';
import { cameFromApp, isSubPagePath, legalPageFromPath, routeTitle } from './pages/routeMeta.ts';
import { useConnection } from './realtime/useConnection.ts';
import { startProblem } from './realtime/startProblem.ts';
import { forgetRoom, useRoom } from './realtime/useRoom.ts';
import AuthPanel, { type InitialAuthStep } from './ui/AuthPanel.tsx';
import Avatar from './ui/Avatar.tsx';
import Button from './ui/Button.tsx';
import CustomisePanel from './ui/CustomisePanel.tsx';
import DebugPanel from './ui/DebugPanel.tsx';
import EndPanel from './ui/EndPanel.tsx';
import Icon from './ui/Icon.tsx';
import LanguageSelect from './ui/LanguageSelect.tsx';
import { MenuScreen } from './ui/Menu.tsx';
import PingBadge from './ui/PingBadge.tsx';
import { PlayerHud } from './ui/PlayerHud.tsx';
import RoomNotices from './ui/RoomNotices.tsx';
import { JoinPanel, RoomMessage, RoomPanel } from './ui/RoomPanels.tsx';
import { useMuted } from './ui/useMuted.ts';

type MenuKind = 'main' | 'auth' | 'create' | 'join' | 'room' | 'pause' | 'customise';

interface OAuthCallbackState {
  step: InitialAuthStep;
  error: MessageKey | null;
}

const BACK: Partial<Record<MenuKind, MenuKind>> = { auth: 'main', create: 'main', join: 'main', customise: 'main' };

function readOAuthCallback(search: string): OAuthCallbackState | null {
  if (search.length === 0) {
    return null;
  }
  const params = new URLSearchParams(search);
  const rawError = params.get('oauthError');
  if (rawError !== null && rawError.length > 0) {
    const key = `error.${rawError}`;
    if (hasMessage(key) === true) {
      return { step: 'credentials', error: key };
    }
    return { step: 'credentials', error: 'error.OAUTH_PROVIDER_ERROR' };
  }

  const authStep = params.get('auth');
  if (authStep === '2fa') {
    return { step: 'twoFactor', error: null };
  }
  if (authStep === 'github-username') {
    return { step: 'githubUsername', error: null };
  }
  return null;
}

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
  const language = useLanguage();
  const me = useMe();
  const logout = useLogout();
  const checking = me.isPending;
  const username = me.data?.username ?? null;
  const userId = me.data?.id ?? null;
  const connection = useConnection(userId);
  const { room, pending, message, clearMessage, notices, dismissNotice, create, join, start, playAgain, leave } =
    useRoom(userId);
  const friends = useFriends(userId);
  const requestCount = friends.data?.incoming.length ?? 0;
  const roomDisabled = pending || connection !== 'connected';
  // development only: a local world that needs no login, server or database
  const [debugWorld, setDebugWorld] = useState<DebugWorld | null>(null);
  const debugging = debugWorld !== null;
  const location = useLocation();
  const navigate = useNavigate();
  const [oauthCallback, setOAuthCallback] = useState<OAuthCallbackState | null>(() =>
    readOAuthCallback(location.search),
  );
  const legalPage = legalPageFromPath(location.pathname);
  const isSubPage = isSubPagePath(location.pathname);
  const authRedirect = readAuthRedirect(location.state);
  let effectiveSelectedMenu = selectedMenu;
  if ((authRedirect !== null || oauthCallback !== null) && username === null) {
    effectiveSelectedMenu = 'auth';
  }
  const menu = visibleMenu(effectiveSelectedMenu, username !== null, room, debugging);
  const canStart = room?.phase === 'waiting' && !roomDisabled && startProblem(room, userId) === null;
  const canPlayAgain = room?.phase === 'ended' && !roomDisabled && room.hostUserId === userId;
  const playable = debugging || room?.phase === 'playing';
  const inMatch = playable || room?.phase === 'ended';
  const menuOpen = menuWanted || !playable;
  const overlayOpen = menuOpen || isSubPage;
  const campers = useMemo(
    () => (room === null || inMatch ? null : room.players.filter((player) => player.userId !== userId)),
    [room, inMatch, userId],
  );
  const [wasPlayable, setWasPlayable] = useState(playable);
  if (playable !== wasPlayable) {
    setWasPlayable(playable);
    setMenuOpen(false);
  }
  const sound = useMuted();
  const closeLegal = () => {
    if (cameFromApp(location.state) === true) {
      navigate(-1);
    } else {
      navigate('/', { replace: true });
    }
  };
  const leaveSubPage = () => {
    if (playable === true) {
      setMenuOpen(false);
    }
    navigate('/');
  };
  const character = useCharacter(me.data ?? null);

  useEffect(() => {
    document.title = routeTitle(location.pathname);
  }, [location.pathname, language]);

  // strip one-time oauth redirect query params after capturing them so reloads do not replay stale states
  useEffect(() => {
    if (location.pathname === '/' && readOAuthCallback(location.search) !== null) {
      navigate('/', { replace: true });
    }
  }, [location.pathname, location.search, navigate]);

  const openMenu = (next: MenuKind) => {
    clearMessage();
    setMenu(next);
    if (next !== 'auth') {
      setOAuthCallback(null);
    }
    if (authRedirect !== null && next !== 'auth') {
      navigate('/', { replace: true, state: null });
    }
  };

  const handleLoggedIn = () => {
    setOAuthCallback(null);
    setMenu('main');
    if (authRedirect !== null) {
      navigate(authRedirect.returnTo, { replace: true });
    }
  };

  const handleLogout = () => {
    logout.mutate(undefined, {
      onSuccess: () => {
        forgetRoom();
        navigate('/', { replace: true });
      },
    });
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

  const joining = useJoinRequests(userId, room !== null, (code) => {
    navigate('/');
    void openRoom(() => join(code));
  });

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
      if (legalPage !== null || character.saving) return;
      if (isSubPage === true) {
        if (event.key === 'Escape') {
          leaveSubPage();
        }
        return;
      }
      if (event.key === 'Enter') {
        const target = event.target as HTMLElement;
        if (!menuOpen || target.closest('button, input, select')) return;
        if (menu === 'main' && !checking && username === null) {
          event.preventDefault();
          setMenu('auth');
        } else if (menu === 'room' && canStart) {
          event.preventDefault();
          void start();
        } else if (menu === 'room' && canPlayAgain) {
          event.preventDefault();
          void playAgain();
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
        openMenu(BACK[menu]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const back = BACK[menu];
  let topLeft = undefined;
  if (isSubPage === true) {
    let backLabel = t('app.back');
    if (playable === true) {
      backLabel = t('app.backToGame');
    }
    topLeft = (
      <Button variant="text" active={false} icon="arrowLeft" hint={t('key.esc')} onClick={leaveSubPage}>
        {backLabel}
      </Button>
    );
  } else if (back !== undefined) {
    topLeft = (
      <Button
        variant="text"
        active={false}
        disabled={character.saving}
        icon="arrowLeft"
        hint={t('key.esc')}
        onClick={() => openMenu(back)}
      >
        {t('app.back')}
      </Button>
    );
  } else if (menu === 'main') {
    topLeft = (
      <>
        {username !== null && (
          <Button variant="text" active={false} icon="users" onClick={() => navigate('/friends')}>
            {t('menu.friends')}
            {requestCount > 0 && ` (${requestCount})`}
          </Button>
        )}
      </>
    );
  }

  let topRight = undefined;
  if ((isSubPage === true || menu === 'main') && username !== null) {
    topRight = (
      <div className="flex flex-wrap items-center gap-4">
        <Link
          to={`/profile/${encodeURIComponent(username)}`}
          className="flex items-center gap-2 text-body text-snow/60 hover:text-snow focus-visible:text-snow focus-visible:underline focus-visible:outline-none"
        >
          <Avatar name={username} avatar={me.data?.avatar ?? null} tone="self" />
          {username}
        </Link>
        <Button variant="text" active={false} onClick={handleLogout}>
          <Icon name="logOut" label={t('menu.logOut')} className="size-5" />
        </Button>
      </div>
    );
  }

  const homeMenu = (
    <>
      {menu === 'main' && (
        <>
          <h1 lang="en" className="mb-8 flex items-center gap-4 font-display text-display font-semibold tracking-wide">
            <Icon name="flame" className="size-10 text-fire-500" />
            Will Freeze Together
          </h1>
          {!checking && username === null && (
            <Button icon="logIn" onClick={() => openMenu('auth')} hint={t('key.enter')}>
              {t('menu.logIn')}
            </Button>
          )}
          {username !== null && (
            <>
              <Button icon="tent" onClick={() => openMenu('create')}>
                {t('menu.createGame')}
              </Button>
              <Button icon="users" onClick={() => openMenu('join')}>
                {t('menu.joinGame')}
              </Button>
            </>
          )}
          <Button icon="shirt" onClick={openCustomise}>
            {t('menu.customise')}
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
      {menu === 'auth' && (
        <AuthPanel
          key={`${oauthCallback?.step ?? 'credentials'}:${oauthCallback?.error ?? ''}`}
          initialStep={oauthCallback?.step ?? 'credentials'}
          initialError={oauthCallback?.error ?? null}
          onClearInitialError={() => setOAuthCallback(null)}
          onLoggedIn={handleLoggedIn}
        />
      )}
      {menu === 'create' && (
        <>
          <Button onClick={() => void openRoom(() => create('coop'))} disabled={roomDisabled}>
            {t('mode.coop')}
          </Button>
          <Button onClick={() => void openRoom(() => create('duel'))} disabled={roomDisabled}>
            {t('mode.duel')}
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
      {menu === 'room' && room?.phase === 'ended' && (
        <EndPanel
          room={room}
          userId={userId}
          disabled={roomDisabled}
          message={message}
          onPlayAgain={() => void playAgain()}
          onLeave={leaveRoom}
        />
      )}
      {menu === 'room' && room !== null && room.phase !== 'ended' && (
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
          <Button onClick={() => setMenuOpen(false)} hint={t('key.esc')}>
            {t('room.resume')}
          </Button>
          <Button onClick={leaveDebugWorld}>Leave debug</Button>
        </>
      )}
    </>
  );

  let pingPosition: 'bottom-right' | 'top-left' = 'bottom-right';
  if (overlayOpen === false && legalPage === null && inMatch === true && debugging === false) {
    pingPosition = 'top-left';
  }

  return (
    <>
      <Game
        playing={!overlayOpen && legalPage === null}
        selfId={inMatch && !debugging ? userId : null}
        campers={campers}
        debugWorld={debugWorld}
        character={character.saved}
        customising={isSubPage === false && menu === 'customise' ? character.customising : null}
        muted={sound.muted}
      />
      <div className="pointer-events-none fixed inset-0" inert={legalPage !== null}>
        <MenuScreen
          open={overlayOpen}
          showWorld={isSubPage === false && menu === 'customise'}
          topLeft={topLeft}
          topRight={
            <>
              {topRight}
              <div className="flex items-center gap-4">
                <LanguageSelect />
                <Button
                  variant="text"
                  active={false}
                  icon={sound.muted ? 'volumeOff' : 'volume'}
                  onClick={sound.toggle}
                >
                  {sound.muted ? t('app.soundOff') : t('app.soundOn')}
                </Button>
              </div>
            </>
          }
          footer={<LegalFooter />}
        >
          <Routes>
            <Route path="/" element={homeMenu} />
            <Route path="/login" element={<RedirectToLogin checking={checking} loggedIn={username !== null} />} />
            <Route path="/privacy" element={homeMenu} />
            <Route path="/terms" element={homeMenu} />
            <Route
              path="/profile"
              element={
                <RequireAuth checking={checking} loggedIn={username !== null}>
                  <Navigate to={`/profile/${encodeURIComponent(username ?? '')}`} replace />
                </RequireAuth>
              }
            />
            <Route
              path="/profile/:username"
              element={<ProfilePage currentUserId={userId} twoFactorEnabled={me.data?.twoFactorEnabled === true} />}
            />
            <Route
              path="/friends"
              element={
                <RequireAuth checking={checking} loggedIn={username !== null}>
                  <FriendsPage query={friends} joining={joining} inRoom={room !== null} />
                </RequireAuth>
              }
            />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </MenuScreen>
      </div>
      <RoomNotices notices={notices} belowHud={!overlayOpen && room !== null} onDone={dismissNotice} />
      {username !== null && <JoinRequestToasts joining={joining} />}
      {username !== null && <PingBadge status={connection} position={pingPosition} />}
      {import.meta.env.DEV && debugWorld !== null && !overlayOpen && legalPage === null && (
        <DebugPanel world={debugWorld} />
      )}
      {username !== null && !debugging && !overlayOpen && legalPage === null && <PlayerHud userId={userId} />}
      {legalPage !== null && <LegalModal page={legalPage} onClose={closeLegal} />}
    </>
  );
}
