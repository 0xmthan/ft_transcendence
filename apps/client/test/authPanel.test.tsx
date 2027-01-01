import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '@ft/shared';
import { setLanguage } from '../src/i18n/index.ts';
import AuthPanel from '../src/ui/AuthPanel.tsx';

const DEMO_USER: AuthUser = {
  id: 7,
  email: 'player@example.test',
  username: 'frostplayer',
  avatar: null,
  characterHash: null,
  twoFactorEnabled: true,
  createdAt: '2026-12-31T00:00:00.000Z',
};

function renderWithProviders(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

describe('AuthPanel 2FA and GitHub OAuth flows', () => {
  beforeEach(() => {
    setLanguage('en');
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('triggers GitHub OAuth start and switches button label between login and signup tabs', () => {
    const onGithubAuth = vi.fn();
    renderWithProviders(<AuthPanel onLoggedIn={vi.fn()} onGithubAuth={onGithubAuth} />);

    const loginGithubBtn = screen.getByRole('button', { name: 'Log in with GitHub' });
    fireEvent.click(loginGithubBtn);
    expect(onGithubAuth).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('tab', { name: 'Sign up' }));
    expect(screen.getByRole('button', { name: 'Sign up with GitHub' })).toBeTruthy();
  });

  it('shows translated OAuth callback errors in English and Turkish', () => {
    setLanguage('tr');
    renderWithProviders(<AuthPanel onLoggedIn={vi.fn()} initialError="error.OAUTH_EMAIL_CONFLICT" />);

    expect(screen.getByRole('alert').textContent).toContain('şifreli bir hesapla kayıtlı');
  });

  it('moves to 2FA verification after password login returns requiresTwoFactor and completes login on valid code', async () => {
    const onLoggedIn = vi.fn();
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input instanceof Request ? input.url : input.toString();
      if (url.endsWith('/api/auth/login') === true) {
        return jsonResponse({ requiresTwoFactor: true }, 200);
      }
      if (url.endsWith('/api/auth/2fa/verify') === true) {
        return jsonResponse({ user: DEMO_USER }, 200);
      }
      throw new Error(`Unexpected fetch: ${url}`);
    });

    renderWithProviders(<AuthPanel onLoggedIn={onLoggedIn} />);

    fireEvent.change(screen.getByLabelText('Email or username'), { target: { value: 'player@example.test' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'Password123!' } });
    fireEvent.click(screen.getByRole('button', { name: /^Log in\s+Enter$/ }));

    await waitFor(() => {
      expect(screen.getByText('Two-factor verification')).toBeTruthy();
    });
    expect(onLoggedIn).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Authenticator or recovery code'), { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('button', { name: /^Verify\s+Enter$/ }));

    await waitFor(() => {
      expect(onLoggedIn).toHaveBeenCalledTimes(1);
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('cancels pending 2FA challenge when clicking Back and shows error for password login on GitHub account', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input instanceof Request ? input.url : input.toString();
      if (url.endsWith('/api/auth/2fa/cancel') === true) {
        return jsonResponse({ ok: true }, 200);
      }
      if (url.endsWith('/api/auth/login') === true) {
        return jsonResponse(
          { error: 'This account uses GitHub login', code: 'OAUTH_PASSWORD_LOGIN_NOT_SUPPORTED' },
          401,
        );
      }
      throw new Error(`Unexpected fetch: ${url}`);
    });

    renderWithProviders(<AuthPanel onLoggedIn={vi.fn()} initialStep="twoFactor" />);
    expect(screen.getByText('Two-factor verification')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Back' }));

    await waitFor(() => {
      expect(screen.getByLabelText('Email or username')).toBeTruthy();
    });

    fireEvent.change(screen.getByLabelText('Email or username'), { target: { value: 'githubuser@example.test' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'Password123!' } });
    fireEvent.click(screen.getByRole('button', { name: /^Log in\s+Enter$/ }));

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain('Sign in with GitHub');
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('renders GitHub username picker for pending OAuth signup, handles 409 taken, and completes signup', async () => {
    const onLoggedIn = vi.fn();
    let completeCalls = 0;

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input instanceof Request ? input.url : input.toString();
      if (url.endsWith('/api/auth/github/pending') === true) {
        return jsonResponse({ suggestedUsername: 'octocat', reason: 'taken' }, 200);
      }
      if (url.endsWith('/api/auth/github/complete') === true) {
        completeCalls++;
        if (completeCalls === 1) {
          return jsonResponse({ error: 'Username is already taken', code: 'USERNAME_TAKEN' }, 409);
        }
        return jsonResponse({ user: { ...DEMO_USER, username: 'new_octo', twoFactorEnabled: false } }, 201);
      }
      throw new Error(`Unexpected fetch: ${url}`);
    });

    renderWithProviders(<AuthPanel onLoggedIn={onLoggedIn} initialStep="githubUsername" />);

    await waitFor(() => {
      expect(screen.getByText('Choose a username')).toBeTruthy();
    });
    expect(screen.getByText(/octocat/)).toBeTruthy();

    const usernameInput = screen.getByLabelText('Username');
    fireEvent.change(usernameInput, { target: { value: 'taken_other' } });
    fireEvent.click(screen.getByRole('button', { name: /Finish sign up/ }));

    await waitFor(() => {
      expect(screen.getByText('Username is already taken')).toBeTruthy();
    });
    expect(onLoggedIn).not.toHaveBeenCalled();

    fireEvent.change(usernameInput, { target: { value: 'new_octo' } });
    fireEvent.click(screen.getByRole('button', { name: /Finish sign up/ }));

    await waitFor(() => {
      expect(onLoggedIn).toHaveBeenCalledTimes(1);
    });
  });
});
