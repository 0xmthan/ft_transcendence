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
    return `Privacy Policy — ${APP_TITLE}`;
  }
  if (normalized === '/terms') {
    return `Terms of Service — ${APP_TITLE}`;
  }
  if (normalized === '/friends') {
    return `Friends — ${APP_TITLE}`;
  }
  if (normalized === '/leaderboard') {
    return `Leaderboard — ${APP_TITLE}`;
  }
  if (normalized === '/profile') {
    return `Profile — ${APP_TITLE}`;
  }
  if (normalized === '/login') {
    return `Log in — ${APP_TITLE}`;
  }
  if (normalized.startsWith('/profile/') === true) {
    const rest = normalized.slice('/profile/'.length);
    if (rest.length > 0 && rest.includes('/') === false) {
      return `${decodeSegment(rest)} — ${APP_TITLE}`;
    }
  }
  return `Page Not Found — ${APP_TITLE}`;
}
