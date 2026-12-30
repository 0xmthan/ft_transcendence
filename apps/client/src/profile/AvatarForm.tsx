import { useRef, useState } from 'react';
import { isHTTPError } from 'ky';
import { AVATAR_MAX_BYTES, avatarTypeOf } from '@ft/shared';
import { toFormErrors } from '../auth/apiErrors.ts';
import { t, type MessageKey } from '../i18n/index.ts';
import Button from '../ui/Button.tsx';
import { useRemoveAvatar, useUploadAvatar } from './useProfile.ts';

async function problemWith(file: File): Promise<MessageKey | null> {
  if (file.size > AVATAR_MAX_BYTES) return 'error.PAYLOAD_TOO_LARGE';
  if (avatarTypeOf(new Uint8Array(await file.slice(0, 12).arrayBuffer())) === null) {
    return 'error.INVALID_IMAGE';
  }
  try {
    (await createImageBitmap(file)).close();
    return null;
  } catch {
    return 'error.BROKEN_IMAGE';
  }
}

export default function AvatarForm({ hasAvatar }: { hasAvatar: boolean }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<MessageKey | null>(null);
  const upload = useUploadAvatar();
  const remove = useRemoveAvatar();
  const pending = upload.isPending || remove.isPending;

  const onError = (cause: unknown) => {
    // nginx answers this one itself, without a code
    const tooBig = isHTTPError(cause) && cause.response.status === 413;
    setError(tooBig ? 'error.PAYLOAD_TOO_LARGE' : (toFormErrors(cause).form ?? 'error.unknown'));
  };

  const pick = async (file: File) => {
    const problem = await problemWith(file);
    setError(problem);
    if (problem === null) upload.mutate(file, { onError });
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-6">
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          aria-label={t('avatar.label')}
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = ''; // so the same file can be picked again
            if (file !== undefined) void pick(file);
          }}
        />
        <Button variant="text" active={false} disabled={pending} onClick={() => inputRef.current?.click()}>
          {t(upload.isPending ? 'avatar.uploading' : hasAvatar ? 'avatar.change' : 'avatar.add')}
        </Button>
        {hasAvatar && (
          <Button
            variant="text"
            active={false}
            disabled={pending}
            onClick={() => {
              setError(null);
              remove.mutate(undefined, { onError });
            }}
          >
            {t('friends.remove')}
          </Button>
        )}
      </div>
      {error !== null && (
        <p role="alert" className="text-caption text-ember-400">
          {t(error, { size: AVATAR_MAX_BYTES / 1024 / 1024 })}
        </p>
      )}
    </div>
  );
}
