import { useState, type SubmitEvent } from 'react';
import { MenuButton, TextButton } from './Menu.tsx';

type Mode = 'login' | 'signup';

// TODO #14
export default function AuthPanel({ onLogin }: { onLogin: (username: string) => void }) {
  const [mode, setMode] = useState<Mode>('login');

  const onSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const username = String(data.get('username') ?? '') || String(data.get('email') ?? '').split('@')[0];
    onLogin(username || 'player');
  };

  return (
    <form noValidate className="flex w-full max-w-xs flex-col gap-3" onSubmit={onSubmit}>
      <div className="mb-4 flex gap-6">
        <TextButton active={mode === 'login'} onClick={() => setMode('login')}>
          Log in
        </TextButton>
        <TextButton active={mode === 'signup'} onClick={() => setMode('signup')}>
          Sign up
        </TextButton>
      </div>

      <Field name="email" type="email" label="Email" autoComplete="email" autoFocus />
      {mode === 'signup' && <Field name="username" type="text" label="Username" autoComplete="username" />}
      <Field
        name="password"
        type="password"
        label="Password"
        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
      />
      {mode === 'signup' && (
        <Field name="passwordRepeat" type="password" label="Repeat password" autoComplete="new-password" />
      )}

      <div className="mt-3">
        <MenuButton type="submit" hint="Enter">
          {mode === 'login' ? 'Log in' : 'Sign up'}
        </MenuButton>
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
}: {
  name: string;
  type: string;
  label: string;
  autoComplete: string;
  autoFocus?: boolean;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs tracking-wide text-white/50">{label}</span>
      <input
        name={name}
        type={type}
        autoComplete={autoComplete}
        autoFocus={autoFocus}
        className="rounded-md border border-white/10 bg-black/70 px-4 py-3 text-sm text-white outline-none select-text focus:border-white/30"
      />
    </label>
  );
}
