import { useState, type SubmitEvent } from 'react';
import { useNavigate } from 'react-router';
import { updateUsernameSchema } from '@ft/shared';
import { toFormErrors, toValidationMessage } from '../auth/apiErrors.ts';
import { t, type MessageKey } from '../i18n/index.ts';
import Button from '../ui/Button.tsx';
import Input from '../ui/Input.tsx';
import { useUpdateUsername } from './useProfile.ts';

export default function UsernameForm({ username, onClose }: { username: string; onClose: () => void }) {
  const [value, setValue] = useState(username);
  const [error, setError] = useState<MessageKey | null>(null);
  const update = useUpdateUsername();
  const navigate = useNavigate();

  const onSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (update.isPending) return;

    const parsed = updateUsernameSchema.safeParse({ username: value });
    if (!parsed.success) return setError(toValidationMessage(parsed.error.issues[0].message));
    if (parsed.data.username === username) return onClose();

    update.mutate(parsed.data, {
      onSuccess: ({ user }) => {
        onClose();
        navigate(`/profile/${encodeURIComponent(user.username)}`, { replace: true });
      },
      onError: (cause) => {
        const errors = toFormErrors(cause);
        setError(errors.fields.username ?? errors.form ?? 'error.unknown');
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
        label={t('profile.newUsername')}
        autoComplete="username"
        autoFocus
        value={value}
        error={error && t(error)}
        onChange={(event) => {
          setValue(event.target.value);
          setError(null);
        }}
      />
      <div className="flex items-center gap-6">
        <Button type="submit" variant="text" icon="check" disabled={update.isPending}>
          {t('character.save')}
        </Button>
        <Button variant="text" active={false} hint={t('key.esc')} onClick={onClose}>
          {t('friends.cancel')}
        </Button>
      </div>
    </form>
  );
}
