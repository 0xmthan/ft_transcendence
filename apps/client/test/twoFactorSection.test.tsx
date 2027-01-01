import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '@ft/shared';
import { setLanguage } from '../src/i18n/index.ts';
import TwoFactorSection from '../src/profile/TwoFactorSection.tsx';

const BASE_USER: AuthUser = {
  id: 12,
  email: 'camper@example.test',
  username: 'camper',
  avatar: null,
  characterHash: null,
  twoFactorEnabled: false,
  createdAt: '2026-12-31T00:00:00.000Z',
};

function renderWithQuery(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

describe('TwoFactorSection setup, recovery codes, and disable UI', () => {
  beforeEach(() => {
    setLanguage('en');
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('runs setup -> QR display -> invalid code rejection -> enable -> recovery codes display', async () => {
    let enableAttempts = 0;
    const recoveryCodes = [
      'ABCD-2345',
      'EFGH-6789',
      'JKLM-2345',
      'NPQR-6789',
      'STUV-2345',
      'WXYZ-6789',
      'AB23-CD45',
      'EF67-GH89',
    ];

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input instanceof Request ? input.url : input.toString();
      if (url.endsWith('/api/auth/2fa/setup') === true) {
        return jsonResponse({
          secret: 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP',
          otpauthUrl: 'otpauth://totp/Will%20Freeze%20Together:camper%40example.test?secret=JBSWY3DPEHPK3PXP',
          qrDataUrl: 'data:image/png;base64,iVBORw0KGgo=',
        });
      }
      if (url.endsWith('/api/auth/2fa/enable') === true) {
        enableAttempts++;
        if (enableAttempts === 1) {
          return jsonResponse({ error: 'Invalid verification code', code: 'INVALID_TWO_FACTOR_CODE' }, 400);
        }
        return jsonResponse({
          user: { ...BASE_USER, twoFactorEnabled: true },
          recoveryCodes,
        });
      }
      throw new Error(`Unexpected fetch: ${url}`);
    });

    renderWithQuery(<TwoFactorSection enabled={false} />);
    expect(screen.getByText('Disabled')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Enable 2FA' }));

    await waitFor(() => {
      expect(screen.getByAltText('Two-factor authentication QR code')).toBeTruthy();
    });
    expect(screen.getByText('JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP')).toBeTruthy();

    // invalid code rejected
    const codeInput = screen.getByLabelText('6-digit code');
    fireEvent.change(codeInput, { target: { value: '111111' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm and enable' }));

    await waitFor(() => {
      expect(screen.getByText('Invalid verification code')).toBeTruthy();
    });

    // valid code reveals 8 one-time recovery codes
    fireEvent.change(codeInput, { target: { value: '654321' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm and enable' }));

    await waitFor(() => {
      expect(screen.getByText('ABCD-2345')).toBeTruthy();
    });
    expect(screen.getByText('EF67-GH89')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'I saved them' }));
    expect(screen.queryByText('ABCD-2345')).toBeNull();
  });

  it('requires a valid code to disable 2FA and surfaces rate limit error', async () => {
    let disableAttempts = 0;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input instanceof Request ? input.url : input.toString();
      if (url.endsWith('/api/auth/2fa/disable') === true) {
        disableAttempts++;
        if (disableAttempts === 1) {
          return jsonResponse({ error: 'Too many attempts', code: 'TWO_FACTOR_RATE_LIMITED' }, 429);
        }
        return jsonResponse({ user: { ...BASE_USER, twoFactorEnabled: false } }, 200);
      }
      throw new Error(`Unexpected fetch: ${url}`);
    });

    renderWithQuery(<TwoFactorSection enabled={true} />);
    expect(screen.getByText('Enabled')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Disable 2FA' }));
    const input = screen.getByLabelText('Authenticator or recovery code');

    fireEvent.change(input, { target: { value: '999999' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm disable' }));

    await waitFor(() => {
      expect(screen.getByText(/Too many wrong codes/)).toBeTruthy();
    });

    fireEvent.change(input, { target: { value: 'ABCD-2345' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm disable' }));

    await waitFor(() => {
      expect(screen.queryByLabelText('Authenticator or recovery code')).toBeNull();
    });
  });
});
