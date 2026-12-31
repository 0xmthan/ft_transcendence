import { useId, useState, type SubmitEvent } from 'react';
import { loginSchema, signupSchema } from '@ft/shared';
import { toFormErrors, toValidationMessage, type FormErrors } from '../auth/apiErrors.ts';
import { useLogin, useSignup } from '../auth/useAuth.ts';
import { t, type MessageKey } from '../i18n/index.ts';
import { LegalLinks } from '../legal/LegalModal.tsx';
import Button from './Button.tsx';
import Input from './Input.tsx';
import Tabs, { tabId } from './Tabs.tsx';

type Mode = 'login' | 'signup';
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
  const [mode, setMode] = useState<Mode>('login');
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<FormErrors>(NO_ERRORS);
  const login = useLogin();
  const signup = useSignup();
  const pending = login.isPending || signup.isPending;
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
    const callbacks = { onSuccess: onLoggedIn, onError: (error: unknown) => setErrors(toFormErrors(error)) };

    if (mode === 'login') {
      const parsed = loginSchema.safeParse(values);
      if (!parsed.success) return setErrors({ fields: issuesToFields(parsed.error.issues) });
      login.mutate(parsed.data, callbacks);
      return;
    }

    const parsed = signupSchema.safeParse(values);
    const fields = parsed.success ? {} : issuesToFields(parsed.error.issues);
    if (values.passwordRepeat !== values.password) fields.passwordRepeat = 'validation.passwordRepeat';
    if (!parsed.success || fields.passwordRepeat) return setErrors({ fields });
    signup.mutate(parsed.data, callbacks);
  };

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
