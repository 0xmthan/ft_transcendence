import { useRef, useState } from 'react';
import { isHTTPError } from 'ky';
import { AVATAR_MAX_BYTES, avatarTypeOf } from '@ft/shared';
import { toFormErrors } from '../auth/apiErrors.ts';
import Button from '../ui/Button.tsx';
import { useRemoveAvatar, useUploadAvatar } from './useProfile.ts';

const TOO_BIG = `The picture must be at most ${AVATAR_MAX_BYTES / 1024 / 1024} MB`;

async function problemWith(file: File): Promise<string | null> {
  if (file.size > AVATAR_MAX_BYTES) return TOO_BIG;
  if (avatarTypeOf(new Uint8Array(await file.slice(0, 12).arrayBuffer())) === null) {
    return 'The picture must be a PNG, JPEG or WebP file';
  }
  try {
    (await createImageBitmap(file)).close();
    return null;
  } catch {
    return 'This picture is broken';
  }
}

export default function AvatarForm({ hasAvatar }: { hasAvatar: boolean }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const upload = useUploadAvatar();
  const remove = useRemoveAvatar();
  const pending = upload.isPending || remove.isPending;

  const onError = (cause: unknown) => {
    const tooBig = isHTTPError(cause) && cause.response.status === 413;
    setError(tooBig ? TOO_BIG : (toFormErrors(cause).form ?? 'Something went wrong. Try again.'));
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
          aria-label="Profile picture"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = ''; // so the same file can be picked again
            if (file !== undefined) void pick(file);
          }}
        />
        <Button variant="text" active={false} disabled={pending} onClick={() => inputRef.current?.click()}>
          {upload.isPending ? 'Uploading…' : hasAvatar ? 'Change picture' : 'Add picture'}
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
            Remove
          </Button>
        )}
      </div>
      {error !== null && (
        <p role="alert" className="text-caption text-ember-400">
          {error}
        </p>
      )}
    </div>
  );
}
