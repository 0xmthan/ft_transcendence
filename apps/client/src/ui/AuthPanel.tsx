import { useId, useState, type SubmitEvent } from 'react';
import { loginSchema, signupSchema, verifyTwoFactorSchema } from '@ft/shared';
import { toFormErrors, toValidationMessage, type FormErrors } from '../auth/apiErrors.ts';
import { useCancelTwoFactor, useLogin, useSignup, useVerifyTwoFactor } from '../auth/useAuth.ts';
import { t, type MessageKey } from '../i18n/index.ts';
import { LegalLinks } from '../legal/LegalModal.tsx';
import Button from './Button.tsx';
import Input from './Input.tsx';
import Tabs, { tabId } from './Tabs.tsx';

type Mode = 'login' | 'signup';
type AuthStep = 'credentials' | 'twoFactor';
type Values = Record<'identifier' | 'email' | 'username' | 'password' | 'passwordRepeat', string>;

const EMPTY: Values = { identifier: '', email: '', username: '', password: '', passwordRepeat: '' };
const NO_ERRORS: FormErrors = { fields: {} };

function issuesToFields(issues: { path: PropertyKey[]; message: string }[]): FormErrors['fields'] {
  const fields: FormErrors['fields'] = {};
  for (const issue of issues) {
    const field = String(issue.path[0] ?? 'form');
    fields[field] ??= toValidationMessage(issue.message);
  }
  return fields;
}

function getGithubLabel(mode: Mode): MessageKey {
  if (mode === 'login') {
    return 'auth.githubLogin';
  }
  return 'auth.githubSignUp';
}

const errorText = (key: MessageKey | undefined) => key && t(key);

export default function AuthPanel({ onLoggedIn }: { onLoggedIn: () => void }) {
  const [step, setStep] = useState<AuthStep>('credentials');
  const [mode, setMode] = useState<Mode>('login');
  const [values, setValues] = useState<Values>(EMPTY);
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [errors, setErrors] = useState<FormErrors>(NO_ERRORS);
  const login = useLogin();
  const signup = useSignup();
  const verifyTwoFactor = useVerifyTwoFactor();
  const cancelTwoFactor = useCancelTwoFactor();
  const pending = login.isPending || signup.isPending || verifyTwoFactor.isPending;
  const panelId = useId();
  const modes: { id: Mode; label: string }[] = [
    { id: 'login', label: t('auth.logIn') },
    { id: 'signup', label: t('auth.signUp') },
  ];

  const switchMode = (next: Mode) => {
    setMode(next);
    setErrors(NO_ERRORS);
  };

  const update = (field: keyof Values, value: string) => {
    setValues((v) => ({ ...v, [field]: value }));
    setErrors((e) => ({ fields: { ...e.fields, [field]: undefined } }));
  };

  const onSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;

    if (mode === 'login') {
      const parsed = loginSchema.safeParse(values);
      if (!parsed.success) return setErrors({ fields: issuesToFields(parsed.error.issues) });
      login.mutate(parsed.data, {
        onSuccess: (body) => {
          if (body.requiresTwoFactor === true) {
            setTwoFactorCode('');
            setErrors(NO_ERRORS);
            setStep('twoFactor');
            return;
          }
          onLoggedIn();
        },
        onError: (error: unknown) => setErrors(toFormErrors(error)),
      });
      return;
    }

    const parsed = signupSchema.safeParse(values);
    const fields = parsed.success ? {} : issuesToFields(parsed.error.issues);
    if (values.passwordRepeat !== values.password) fields.passwordRepeat = 'validation.passwordRepeat';
    if (!parsed.success || fields.passwordRepeat) return setErrors({ fields });
    signup.mutate(parsed.data, { onSuccess: onLoggedIn, onError: (error: unknown) => setErrors(toFormErrors(error)) });
  };

  const onSubmitTwoFactor = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (verifyTwoFactor.isPending === true) {
      return;
    }

    const parsed = verifyTwoFactorSchema.safeParse({ code: twoFactorCode });
    if (parsed.success === false) {
      setErrors({ fields: issuesToFields(parsed.error.issues) });
      return;
    }

    verifyTwoFactor.mutate(parsed.data, {
      onSuccess: () => {
        onLoggedIn();
      },
      onError: (error: unknown) => {
        setErrors(toFormErrors(error));
      },
    });
  };

  const leaveTwoFactor = () => {
    cancelTwoFactor.mutate();
    setTwoFactorCode('');
    setErrors(NO_ERRORS);
    setStep('credentials');
  };

  if (step === 'twoFactor') {
    return (
      <div className="flex w-full max-w-xs flex-col gap-5">
        <div className="flex flex-col gap-2">
          <h2 className="font-display text-title font-semibold tracking-label text-snow uppercase">
            {t('twoFactor.verifyTitle')}
          </h2>
          <p className="text-body text-snow/60">{t('twoFactor.verifyPrompt')}</p>
        </div>
        <form noValidate className="flex flex-col gap-3" onSubmit={onSubmitTwoFactor}>
          <Input
            name="code"
            type="text"
            autoComplete="one-time-code"
            label={t('twoFactor.codeOrRecoveryLabel')}
            value={twoFactorCode}
            error={errorText(errors.fields.code)}
            autoFocus
            onChange={(event) => {
              setTwoFactorCode(event.target.value);
              setErrors(NO_ERRORS);
            }}
          />

          {errors.form && (
            <p role="alert" className="text-body text-ember-400">
              {t(errors.form)}
            </p>
          )}

          <div className="mt-3">
            <Button type="submit" hint={t('key.enter')} disabled={verifyTwoFactor.isPending}>
              {t('twoFactor.verifyButton')}
            </Button>
          </div>
          <div className="mt-1">
            <Button type="button" variant="text" active={false} icon="arrowLeft" onClick={leaveTwoFactor}>
              {t('app.back')}
            </Button>
          </div>
        </form>
      </div>
    );
  }

  const field = (name: keyof Values) => ({
    name,
    label: t(`auth.${name}`),
    value: values[name],
    error: errorText(errors.fields[name]),
    onChange: (event: { target: { value: string } }) => update(name, event.target.value),
  });

  return (
    <div className="flex w-full max-w-xs flex-col gap-7">
      <Tabs label={t('auth.tabs')} panelId={panelId} tabs={modes} value={mode} onChange={switchMode} />
      <form
        noValidate
        id={panelId}
        role="tabpanel"
        aria-labelledby={tabId(panelId, mode)}
        className="flex flex-col gap-3"
        onSubmit={onSubmit}
      >
        {mode === 'login' ? (
          <Input
            {...field('identifier')}
            key="identifier"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            autoFocus
          />
        ) : (
          <Input {...field('email')} key="email" type="email" autoComplete="email" autoFocus />
        )}
        {mode === 'signup' && <Input {...field('username')} type="text" autoComplete="username" />}
        <Input
          {...field('password')}
          type="password"
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
        />
        {mode === 'signup' && <Input {...field('passwordRepeat')} type="password" autoComplete="new-password" />}

        {errors.form && (
          <p role="alert" className="text-body text-ember-400">
            {t(errors.form)}
          </p>
        )}

        <div className="mt-3">
          <Button type="submit" hint={t('key.enter')} disabled={pending}>
            {mode === 'login' ? t('auth.logIn') : t('auth.signUp')}
          </Button>
        </div>
        <div className="mt-2">
          <Button type="button" variant="provider" icon="github">
            {t(getGithubLabel(mode))}
          </Button>
        </div>
        <div className="mt-2">
          <LegalLinks />
        </div>
      </form>
    </div>
  );
}
