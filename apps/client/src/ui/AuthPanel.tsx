import { useId, useState, type SubmitEvent } from 'react';
import { loginSchema, signupSchema } from '@ft/shared';
import { toFormErrors, type FormErrors } from '../auth/apiErrors.ts';
import { useLogin, useSignup } from '../auth/useAuth.ts';
import { LegalLinks } from '../legal/LegalModal.tsx';
import Button from './Button.tsx';
import Input from './Input.tsx';
import Tabs, { tabId } from './Tabs.tsx';

type Mode = 'login' | 'signup';
type Values = Record<'identifier' | 'email' | 'username' | 'password' | 'passwordRepeat', string>;

const EMPTY: Values = { identifier: '', email: '', username: '', password: '', passwordRepeat: '' };
const NO_ERRORS: FormErrors = { fields: {} };
const MODES: { id: Mode; label: string }[] = [
  { id: 'login', label: 'Log in' },
  { id: 'signup', label: 'Sign up' },
];

function issuesToFields(issues: { path: PropertyKey[]; message: string }[]): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of issues) {
    const field = String(issue.path[0] ?? 'form');
    fields[field] ??= issue.message;
  }
  return fields;
}

export default function AuthPanel({ onLoggedIn }: { onLoggedIn: () => void }) {
  const [mode, setMode] = useState<Mode>('login');
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<FormErrors>(NO_ERRORS);
  const login = useLogin();
  const signup = useSignup();
  const pending = login.isPending || signup.isPending;
  const panelId = useId();

  const switchMode = (next: Mode) => {
    setMode(next);
    setErrors(NO_ERRORS);
  };

  const update = (field: keyof Values, value: string) => {
    setValues((v) => ({ ...v, [field]: value }));
    setErrors((e) => ({ fields: { ...e.fields, [field]: '' } }));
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
    if (values.passwordRepeat !== values.password) fields.passwordRepeat = 'Passwords do not match';
    if (!parsed.success || fields.passwordRepeat) return setErrors({ fields });
    signup.mutate(parsed.data, callbacks);
  };

  const field = (name: keyof Values) => ({
    name,
    value: values[name],
    error: errors.fields[name],
    onChange: (event: { target: { value: string } }) => update(name, event.target.value),
  });

  return (
    <div className="flex w-full max-w-xs flex-col gap-7">
      <Tabs label="Account" panelId={panelId} tabs={MODES} value={mode} onChange={switchMode} />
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
            label="Email or username"
            autoComplete="username"
            autoCapitalize="none"
            autoFocus
          />
        ) : (
          <Input {...field('email')} key="email" type="email" label="Email" autoComplete="email" autoFocus />
        )}
        {mode === 'signup' && <Input {...field('username')} type="text" label="Username" autoComplete="username" />}
        <Input
          {...field('password')}
          type="password"
          label="Password"
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
        />
        {mode === 'signup' && (
          <Input {...field('passwordRepeat')} type="password" label="Repeat password" autoComplete="new-password" />
        )}

        {errors.form && (
          <p role="alert" className="text-body text-ember-400">
            {errors.form}
          </p>
        )}

        <div className="mt-3">
          <Button type="submit" hint="Enter" disabled={pending}>
            {mode === 'login' ? 'Log in' : 'Sign up'}
          </Button>
        </div>
        <div className="mt-2">
          <LegalLinks />
        </div>
      </form>
    </div>
  );
}
