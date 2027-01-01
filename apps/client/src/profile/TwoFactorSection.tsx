import { useState, type FormEvent } from 'react';
import { disableTwoFactorSchema, enableTwoFactorSchema, type TwoFactorSetupResponse } from '@ft/shared';
import { toFormErrors, toValidationMessage } from '../auth/apiErrors.ts';
import { useDisableTwoFactor, useEnableTwoFactor, useSetupTwoFactor } from '../auth/useAuth.ts';
import { t, type MessageKey } from '../i18n/index.ts';
import Badge, { type BadgeTone } from '../ui/Badge.tsx';
import Button from '../ui/Button.tsx';
import Icon from '../ui/Icon.tsx';
import Input from '../ui/Input.tsx';
import { useCopy } from '../ui/useCopy.ts';

type SectionMode = 'idle' | 'setup' | 'recovery' | 'disable';

function firstErrorKey(error: unknown): MessageKey {
  const parsed = toFormErrors(error);
  if (parsed.fields.code !== undefined) {
    return parsed.fields.code;
  }
  if (parsed.form !== undefined) {
    return parsed.form;
  }
  return 'error.unknown';
}

export default function TwoFactorSection({ enabled }: { enabled: boolean }) {
  const [mode, setMode] = useState<SectionMode>('idle');
  const [setupData, setSetupData] = useState<TwoFactorSetupResponse | null>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [code, setCode] = useState('');
  const [error, setError] = useState<MessageKey | null>(null);

  const setup = useSetupTwoFactor();
  const enable = useEnableTwoFactor();
  const disable = useDisableTwoFactor();

  let secretToCopy = '';
  if (setupData !== null) {
    secretToCopy = setupData.secret;
  }
  const secretCopy = useCopy(secretToCopy);
  const codesCopy = useCopy(recoveryCodes.join('\n'));

  const resetForm = () => {
    setMode('idle');
    setSetupData(null);
    setCode('');
    setError(null);
  };

  const startSetup = () => {
    if (setup.isPending === true) {
      return;
    }
    setError(null);
    setup.mutate(undefined, {
      onSuccess: (data) => {
        setSetupData(data);
        setCode('');
        setMode('setup');
      },
      onError: (cause) => {
        setError(firstErrorKey(cause));
      },
    });
  };

  const submitEnable = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (enable.isPending === true) {
      return;
    }

    const parsed = enableTwoFactorSchema.safeParse({ code });
    if (parsed.success === false) {
      setError(toValidationMessage(parsed.error.issues[0].message));
      return;
    }

    enable.mutate(parsed.data, {
      onSuccess: (data) => {
        setRecoveryCodes(data.recoveryCodes);
        setSetupData(null);
        setCode('');
        setError(null);
        setMode('recovery');
      },
      onError: (cause) => {
        setError(firstErrorKey(cause));
      },
    });
  };

  const openDisable = () => {
    setCode('');
    setError(null);
    setMode('disable');
  };

  const submitDisable = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (disable.isPending === true) {
      return;
    }

    const parsed = disableTwoFactorSchema.safeParse({ code });
    if (parsed.success === false) {
      setError(toValidationMessage(parsed.error.issues[0].message));
      return;
    }

    disable.mutate(parsed.data, {
      onSuccess: () => {
        resetForm();
      },
      onError: (cause) => {
        setError(firstErrorKey(cause));
      },
    });
  };

  const closeRecovery = () => {
    setRecoveryCodes([]);
    setMode('idle');
  };

  let badgeTone: BadgeTone = 'neutral';
  let badgeLabel: MessageKey = 'twoFactor.disabled';
  let hintKey: MessageKey = 'twoFactor.disabledHint';
  if (enabled === true) {
    badgeTone = 'success';
    badgeLabel = 'twoFactor.enabled';
    hintKey = 'twoFactor.enabledHint';
  }

  let inputError: string | undefined = undefined;
  if (error !== null) {
    inputError = t(error);
  }

  let secretCopyLabel: MessageKey = 'room.copy';
  if (secretCopy.copied === true) {
    secretCopyLabel = 'room.copied';
  }

  let codesCopyLabel: MessageKey = 'twoFactor.copyCodes';
  if (codesCopy.copied === true) {
    codesCopyLabel = 'room.copied';
  }

  return (
    <section className="flex flex-col gap-3 border-t border-snow/10 pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-body font-semibold text-snow">
          <Icon name="shield" className="size-4 text-snow/60" />
          <h2>{t('twoFactor.title')}</h2>
        </div>
        <Badge tone={badgeTone} dot>
          {t(badgeLabel)}
        </Badge>
      </div>

      {mode === 'idle' && (
        <>
          <p className="text-caption text-snow/60">{t(hintKey)}</p>
          {error !== null && (
            <p role="alert" className="text-caption text-ember-400">
              {t(error)}
            </p>
          )}
          {enabled === false && (
            <Button variant="text" active={false} icon="shield" disabled={setup.isPending} onClick={startSetup}>
              {t('twoFactor.enable')}
            </Button>
          )}
          {enabled === true && (
            <Button variant="text" active={false} icon="shield" onClick={openDisable}>
              {t('twoFactor.disable')}
            </Button>
          )}
        </>
      )}

      {mode === 'setup' && setupData !== null && (
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={submitEnable}
          onKeyDown={(event) => {
            if (event.key !== 'Escape') {
              return;
            }
            event.stopPropagation();
            resetForm();
          }}
        >
          <p className="text-caption text-snow/60">{t('twoFactor.scanPrompt')}</p>
          <img
            src={setupData.qrDataUrl}
            alt={t('twoFactor.qrAlt')}
            className="size-44 rounded-md border border-snow/15 bg-snow p-2"
          />
          <div className="flex flex-col gap-1.5 rounded-md border border-snow/10 bg-night-900 p-3">
            <span className="text-caption text-snow/60">{t('twoFactor.manualKey')}</span>
            <code className="font-mono text-caption break-all text-snow select-text">{setupData.secret}</code>
            <div className="pt-1">
              <Button variant="text" active={false} icon="copy" onClick={() => void secretCopy.copy()}>
                {t(secretCopyLabel)}
              </Button>
            </div>
          </div>

          <Input
            type="text"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            label={t('twoFactor.codeLabel')}
            autoFocus
            value={code}
            error={inputError}
            onChange={(event) => {
              setCode(event.target.value);
              setError(null);
            }}
          />

          <div className="flex flex-wrap items-center gap-6">
            <Button type="submit" variant="text" icon="check" disabled={enable.isPending}>
              {t('twoFactor.confirmEnable')}
            </Button>
            <Button variant="text" active={false} hint={t('key.esc')} onClick={resetForm}>
              {t('friends.cancel')}
            </Button>
          </div>
        </form>
      )}

      {mode === 'recovery' && (
        <div className="flex flex-col gap-4">
          <p role="status" className="text-caption text-fire-300">
            {t('twoFactor.recoveryWarning')}
          </p>
          <ul className="grid grid-cols-2 gap-2">
            {recoveryCodes.map((item) => (
              <li
                key={item}
                className="rounded-md border border-snow/10 bg-night-900 px-3 py-2 text-center font-mono text-body tabular-nums text-snow select-text"
              >
                {item}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-6">
            <Button variant="text" active={false} icon="copy" onClick={() => void codesCopy.copy()}>
              {t(codesCopyLabel)}
            </Button>
            <Button variant="text" icon="check" onClick={closeRecovery}>
              {t('twoFactor.done')}
            </Button>
          </div>
        </div>
      )}

      {mode === 'disable' && (
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={submitDisable}
          onKeyDown={(event) => {
            if (event.key !== 'Escape') {
              return;
            }
            event.stopPropagation();
            resetForm();
          }}
        >
          <p className="text-caption text-snow/60">{t('twoFactor.disablePrompt')}</p>
          <Input
            type="text"
            name="code"
            autoComplete="one-time-code"
            label={t('twoFactor.codeOrRecoveryLabel')}
            autoFocus
            value={code}
            error={inputError}
            onChange={(event) => {
              setCode(event.target.value);
              setError(null);
            }}
          />
          <div className="flex flex-wrap items-center gap-6">
            <Button type="submit" variant="text" icon="check" disabled={disable.isPending}>
              {t('twoFactor.confirmDisable')}
            </Button>
            <Button variant="text" active={false} hint={t('key.esc')} onClick={resetForm}>
              {t('friends.cancel')}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
