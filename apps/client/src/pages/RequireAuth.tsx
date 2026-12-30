import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { t } from '../i18n/index.ts';
import Card from '../ui/Card.tsx';

export interface AuthRedirectState {
  openAuth: true;
  returnTo: string;
}

export function readAuthRedirect(state: unknown): AuthRedirectState | null {
  if (typeof state !== 'object' || state === null) {
    return null;
  }
  if ('openAuth' in state === false || state.openAuth !== true) {
    return null;
  }
  if ('returnTo' in state === false || typeof state.returnTo !== 'string') {
    return null;
  }
  return { openAuth: true, returnTo: state.returnTo };
}

export function RedirectToLogin({ checking, loggedIn }: { checking: boolean; loggedIn: boolean }) {
  if (checking === true) {
    return (
      <Card className="w-full max-w-md p-6">
        <p className="text-body text-snow/60">{t('auth.checking')}</p>
      </Card>
    );
  }

  if (loggedIn === true) {
    return <Navigate to="/" replace />;
  }

  const redirectState: AuthRedirectState = {
    openAuth: true,
    returnTo: '/',
  };
  return <Navigate to="/" replace state={redirectState} />;
}

export default function RequireAuth({
  checking,
  loggedIn,
  children,
}: {
  checking: boolean;
  loggedIn: boolean;
  children: ReactNode;
}) {
  const location = useLocation();

  if (checking === true) {
    return (
      <Card className="w-full max-w-md p-6">
        <p className="text-body text-snow/60">{t('auth.checking')}</p>
      </Card>
    );
  }

  if (loggedIn === false) {
    const redirectState: AuthRedirectState = {
      openAuth: true,
      returnTo: location.pathname + location.search,
    };
    return <Navigate to="/" replace state={redirectState} />;
  }

  return <>{children}</>;
}
