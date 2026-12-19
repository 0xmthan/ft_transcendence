import { useState, type SubmitEvent } from 'react';
import { loginSchema, signupSchema } from '@ft/shared';
import { toFormErrors, type FormErrors } from '../auth/apiErrors.ts';
import { useLogin, useSignup } from '../auth/useAuth.ts';
import { LegalLinks } from '../legal/LegalModal.tsx';
import type { LegalPage } from '../legal/useLegalPage.ts';
import { MenuButton, TextButton } from './Menu.tsx';

type Mode = 'login' | 'signup';
type Values = Record<'email' | 'username' | 'password' | 'passwordRepeat', string>;

const EMPTY: Values = { email: '', username: '', password: '', passwordRepeat: '' };
const NO_ERRORS: FormErrors = { fields: {} };

function issuesToFields(issues: { path: PropertyKey[]; message: string }[]): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of issues) {
    const field = String(issue.path[0] ?? 'form');
    fields[field] ??= issue.message;
  }
  return fields;
}

export default function AuthPanel({
  onLoggedIn,
  onOpenLegal,
}: {
  onLoggedIn: () => void;
  onOpenLegal: (page: LegalPage) => void;
}) {
  const [mode, setMode] = useState<Mode>('login');
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<FormErrors>(NO_ERRORS);
  const login = useLogin();
  const signup = useSignup();
  const pending = login.isPending || signup.isPending;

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
    onChange: (value: string) => update(name, value),
  });

  return (
    <form noValidate className="flex w-full max-w-xs flex-col gap-3" onSubmit={onSubmit}>
      <div className="mb-4 flex gap-6">
        <TextButton active={mode === 'login'} onClick={() => switchMode('login')}>
          Log in
        </TextButton>
        <TextButton active={mode === 'signup'} onClick={() => switchMode('signup')}>
          Sign up
        </TextButton>
      </div>

      <Field {...field('email')} type="email" label="Email" autoComplete="email" autoFocus />
      {mode === 'signup' && <Field {...field('username')} type="text" label="Username" autoComplete="username" />}
      <Field
        {...field('password')}
        type="password"
        label="Password"
        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
      />
      {mode === 'signup' && (
        <Field {...field('passwordRepeat')} type="password" label="Repeat password" autoComplete="new-password" />
      )}

      {errors.form && (
        <p role="alert" className="text-body text-ember-400">
          {errors.form}
        </p>
      )}

      <div className="mt-3">
        <MenuButton type="submit" hint="Enter" disabled={pending}>
          {mode === 'login' ? 'Log in' : 'Sign up'}
        </MenuButton>
      </div>
      <div className="mt-2">
        <LegalLinks onOpen={onOpenLegal} />
      </div>
    </form>
  );
}

function Field({
  name,
  type,
  label,
  autoComplete,
  autoFocus,
  value,
  error,
  onChange,
}: {
  name: string;
  type: string;
  label: string;
  autoComplete: string;
  autoFocus?: boolean;
  value: string;
  error?: string;
  onChange: (value: string) => void;
}) {
  const errorId = `${name}-error`;
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-caption tracking-wide text-snow/50">{label}</span>
      <input
        name={name}
        type={type}
        autoComplete={autoComplete}
        autoFocus={autoFocus}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`rounded-md border bg-night-950/70 px-4 py-3 text-body text-snow outline-none select-text ${error ? 'border-ember-400/60 focus:border-ember-400' : 'border-snow/10 focus:border-snow/30'}`}
      />
      {error && (
        <span id={errorId} className="text-caption text-ember-400">
          {error}
        </span>
      )}
    </label>
  );
}
