import { t } from '../i18n/index.ts';
import type { LegalPage } from '../legal/legalContent.ts';

const APP_TITLE = 'Will Freeze Together';

function decodeSegment(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

function normalizePath(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, '');
  if (trimmed.length === 0) {
    return '/';
  }
  return trimmed;
}

export function legalPageFromPath(pathname: string): LegalPage | null {
  const normalized = normalizePath(pathname);
  if (normalized === '/privacy') {
    return 'privacy';
  }
  if (normalized === '/terms') {
    return 'terms';
  }
  return null;
}

export function isSubPagePath(pathname: string): boolean {
  const normalized = normalizePath(pathname);
  if (normalized === '/' || normalized === '/privacy' || normalized === '/terms') {
    return false;
  }
  return true;
}

export function cameFromApp(state: unknown): boolean {
  if (typeof state !== 'object' || state === null) {
    return false;
  }
  return 'fromApp' in state && state.fromApp === true;
}

export function routeTitle(pathname: string): string {
  const normalized = normalizePath(pathname);
  if (normalized === '/') {
    return APP_TITLE;
  }
  if (normalized === '/privacy') {
    return `${t('legal.privacy')} — ${APP_TITLE}`;
  }
  if (normalized === '/terms') {
    return `${t('legal.terms')} — ${APP_TITLE}`;
  }
  if (normalized === '/friends') {
    return `${t('menu.friends')} — ${APP_TITLE}`;
  }
  if (normalized === '/profile') {
    return `${t('page.profile.title')} — ${APP_TITLE}`;
  }
  if (normalized === '/login') {
    return `${t('menu.logIn')} — ${APP_TITLE}`;
  }
  if (normalized.startsWith('/profile/') === true) {
    const rest = normalized.slice('/profile/'.length);
    if (rest.length > 0 && rest.includes('/') === false) {
      return `${decodeSegment(rest)} — ${APP_TITLE}`;
    }
  }
  return `${t('page.notFound.title')} — ${APP_TITLE}`;
}
