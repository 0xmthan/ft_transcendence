import { useState, type SubmitEvent } from 'react';
import { useNavigate } from 'react-router';
import { updateUsernameSchema } from '@ft/shared';
import { toFormErrors } from '../auth/apiErrors.ts';
import Button from '../ui/Button.tsx';
import Input from '../ui/Input.tsx';
import { useUpdateUsername } from './useProfile.ts';

export default function UsernameForm({ username, onClose }: { username: string; onClose: () => void }) {
  const [value, setValue] = useState(username);
  const [error, setError] = useState<string | null>(null);
  const update = useUpdateUsername();
  const navigate = useNavigate();

  const onSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (update.isPending) return;

    const parsed = updateUsernameSchema.safeParse({ username: value });
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    if (parsed.data.username === username) return onClose();

    update.mutate(parsed.data, {
      onSuccess: ({ user }) => {
        onClose();
        navigate(`/profile/${encodeURIComponent(user.username)}`, { replace: true });
      },
      onError: (cause) => {
        const errors = toFormErrors(cause);
        setError(errors.fields.username ?? errors.form ?? 'Something went wrong. Try again.');
      },
    });
  };

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={onSubmit}
      // Esc closes the form, not the whole page
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return;
        event.stopPropagation();
        onClose();
      }}
    >
      <Input
        type="text"
        name="username"
        label="New username"
        autoComplete="username"
        autoFocus
        value={value}
        error={error}
        onChange={(event) => {
          setValue(event.target.value);
          setError(null);
        }}
      />
      <div className="flex items-center gap-6">
        <Button type="submit" variant="text" icon="check" disabled={update.isPending}>
          Save
        </Button>
        <Button variant="text" active={false} hint="Esc" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
