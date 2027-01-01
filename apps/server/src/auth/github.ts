import type { Request } from 'express';

const GITHUB_AUTHORIZE_URL = 'https://github.com/login/oauth/authorize';
const GITHUB_TOKEN_URL = 'https://github.com/login/oauth/access_token';
const GITHUB_USER_URL = 'https://api.github.com/user';
const GITHUB_EMAILS_URL = 'https://api.github.com/user/emails';
const GITHUB_TIMEOUT_MS = 10_000;
const GITHUB_USER_AGENT = 'WillFreezeTogether';

export interface GithubConfig {
  clientId: string;
  clientSecret: string;
  callbackUrl: string;
}

export interface GithubIdentity {
  githubId: string;
  login: string;
  email: string;
}

export type GithubAuthErrorCode =
  | 'OAUTH_NOT_CONFIGURED'
  | 'OAUTH_ACCESS_DENIED'
  | 'OAUTH_INVALID_STATE'
  | 'OAUTH_PROVIDER_UNAVAILABLE'
  | 'OAUTH_PROVIDER_ERROR'
  | 'OAUTH_EMAIL_REQUIRED'
  | 'OAUTH_EMAIL_CONFLICT';

export class GithubOAuthError extends Error {
  readonly code: GithubAuthErrorCode;

  constructor(code: GithubAuthErrorCode, message: string) {
    super(message);
    this.name = 'GithubOAuthError';
    this.code = code;
  }
}

interface GithubTokenPayload {
  access_token?: unknown;
  error?: unknown;
}

interface GithubUserPayload {
  id?: unknown;
  login?: unknown;
  email?: unknown;
}

interface GithubEmailEntry {
  email?: unknown;
  primary?: unknown;
  verified?: unknown;
}

function readEnvTrimmed(name: string): string {
  const value = process.env[name];
  if (value === undefined) {
    return '';
  }
  return value.trim();
}

export function resolveGithubConfig(req: Request): GithubConfig | null {
  const clientId = readEnvTrimmed('GITHUB_CLIENT_ID');
  const clientSecret = readEnvTrimmed('GITHUB_CLIENT_SECRET');
  if (clientId.length === 0 || clientSecret.length === 0) {
    return null;
  }

  let callbackUrl = readEnvTrimmed('GITHUB_CALLBACK_URL');
  if (callbackUrl.length === 0) {
    const host = req.get('host');
    if (host === undefined || host.length === 0) {
      return null;
    }
    callbackUrl = `${req.protocol}://${host}/api/auth/github/callback`;
  }

  return { clientId, clientSecret, callbackUrl };
}

export function buildGithubAuthorizeUrl(config: GithubConfig, state: string): string {
  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.callbackUrl,
    scope: 'read:user user:email',
    state,
  });
  return `${GITHUB_AUTHORIZE_URL}?${params.toString()}`;
}

export function sanitizeSuggestedUsername(login: string): string {
  return login.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20);
}

function normalizeEmail(raw: unknown): string | null {
  if (typeof raw !== 'string') {
    return null;
  }
  const normalized = raw.trim().toLowerCase();
  if (normalized.length === 0 || normalized.length > 254 || normalized.includes('@') === false) {
    return null;
  }
  return normalized;
}

async function fetchJsonWithTimeout(url: string, init: RequestInit, fetchImpl: typeof fetch): Promise<Response> {
  try {
    return await fetchImpl(url, {
      ...init,
      signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
    });
  } catch {
    throw new GithubOAuthError('OAUTH_PROVIDER_UNAVAILABLE', 'Could not reach GitHub');
  }
}

// backchannel code-to-token exchange so the client secret never leaves the server
export async function exchangeGithubCode(
  config: GithubConfig,
  code: string,
  fetchImpl: typeof fetch = fetch,
): Promise<string> {
  const response = await fetchJsonWithTimeout(
    GITHUB_TOKEN_URL,
    {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'User-Agent': GITHUB_USER_AGENT,
      },
      body: JSON.stringify({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        code,
        redirect_uri: config.callbackUrl,
      }),
    },
    fetchImpl,
  );

  if (response.ok === false) {
    throw new GithubOAuthError('OAUTH_PROVIDER_UNAVAILABLE', 'GitHub token exchange failed');
  }

  let data: GithubTokenPayload;
  try {
    data = (await response.json()) as GithubTokenPayload;
  } catch {
    throw new GithubOAuthError('OAUTH_PROVIDER_ERROR', 'Invalid GitHub token response');
  }

  if (typeof data.access_token !== 'string' || data.access_token.length === 0) {
    throw new GithubOAuthError('OAUTH_PROVIDER_ERROR', 'GitHub did not return an access token');
  }

  return data.access_token;
}

// fallback when a github user keeps their profile email private: pick primary + verified from /user/emails
async function fetchPrimaryVerifiedEmail(accessToken: string, fetchImpl: typeof fetch): Promise<string | null> {
  const response = await fetchJsonWithTimeout(
    GITHUB_EMAILS_URL,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': GITHUB_USER_AGENT,
      },
    },
    fetchImpl,
  );

  if (response.ok === false) {
    throw new GithubOAuthError('OAUTH_PROVIDER_UNAVAILABLE', 'Could not load GitHub emails');
  }

  let entries: unknown;
  try {
    entries = await response.json();
  } catch {
    throw new GithubOAuthError('OAUTH_PROVIDER_ERROR', 'Invalid GitHub emails response');
  }

  if (Array.isArray(entries) === false) {
    return null;
  }

  let fallbackVerified: string | null = null;
  let index = 0;
  while (index < entries.length) {
    const entry = entries[index] as GithubEmailEntry;
    index++;
    if (entry.verified !== true) {
      continue;
    }
    const email = normalizeEmail(entry.email);
    if (email === null) {
      continue;
    }
    if (entry.primary === true) {
      return email;
    }
    if (fallbackVerified === null) {
      fallbackVerified = email;
    }
  }

  return fallbackVerified;
}

export async function fetchGithubIdentity(
  accessToken: string,
  fetchImpl: typeof fetch = fetch,
): Promise<GithubIdentity> {
  const response = await fetchJsonWithTimeout(
    GITHUB_USER_URL,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': GITHUB_USER_AGENT,
      },
    },
    fetchImpl,
  );

  if (response.ok === false) {
    throw new GithubOAuthError('OAUTH_PROVIDER_UNAVAILABLE', 'Could not load GitHub profile');
  }

  let profile: GithubUserPayload;
  try {
    profile = (await response.json()) as GithubUserPayload;
  } catch {
    throw new GithubOAuthError('OAUTH_PROVIDER_ERROR', 'Invalid GitHub profile response');
  }

  if (typeof profile.id !== 'number' || Number.isInteger(profile.id) === false || profile.id <= 0) {
    throw new GithubOAuthError('OAUTH_PROVIDER_ERROR', 'Missing GitHub account id');
  }
  if (typeof profile.login !== 'string' || profile.login.length === 0) {
    throw new GithubOAuthError('OAUTH_PROVIDER_ERROR', 'Missing GitHub username');
  }

  let email = normalizeEmail(profile.email);
  if (email === null) {
    email = await fetchPrimaryVerifiedEmail(accessToken, fetchImpl);
  }
  if (email === null) {
    throw new GithubOAuthError('OAUTH_EMAIL_REQUIRED', 'GitHub account has no verified email');
  }

  return {
    githubId: String(profile.id),
    login: profile.login,
    email,
  };
}
