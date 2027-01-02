import { toFormErrors } from '../auth/apiErrors.ts';
import { formatDate, t } from '../i18n/index.ts';
import Button from '../ui/Button.tsx';
import { useCopy } from '../ui/useCopy.ts';
import { useApiKey, useCreateApiKey, useRevokeApiKey } from './useApiKey.ts';

// the key for the public API.. it is only here until the page is closed, the server can't show it again
export default function ApiKeySection() {
  const { data, error: loadError } = useApiKey();
  const create = useCreateApiKey();
  const revoke = useRevokeApiKey();
  const newKey = create.data?.key ?? '';
  const { copied, copy } = useCopy(newKey);
  const error = create.error ?? revoke.error ?? loadError;
  const pending = create.isPending || revoke.isPending;

  const createKey = () => {
    revoke.reset();
    create.mutate();
  };
  const revokeKey = () => {
    create.reset(); // also hides the new key
    revoke.mutate();
  };

  return (
    <section className="flex flex-col gap-3 border-t border-snow/10 pt-4">
      <h2 className="text-body font-semibold text-snow">{t('apiKey.title')}</h2>
      <p className="text-caption text-snow/60">
        {data?.createdAt ? t('apiKey.created', { date: formatDate(data.createdAt) }) : t('apiKey.hint')}{' '}
        <a
          href="/api/docs"
          target="_blank"
          className="underline underline-offset-2 hover:text-snow focus-visible:text-snow focus-visible:outline-2 focus-visible:outline-frost-400"
        >
          {t('apiKey.docs')}
        </a>
      </p>

      {newKey !== '' && (
        <div className="flex flex-col gap-2">
          <p role="status" className="text-caption text-fire-300">
            {t('apiKey.once')}
          </p>
          <code className="rounded-md border border-snow/10 bg-night-900 p-3 font-mono text-caption break-all text-snow select-text">
            {newKey}
          </code>
          <Button variant="text" icon={copied ? 'check' : 'copy'} onClick={() => void copy()}>
            {copied ? t('room.copied') : t('room.copy')}
          </Button>
        </div>
      )}

      {error !== null && (
        <p role="alert" className="text-caption text-ember-400">
          {t(toFormErrors(error).form ?? 'error.unknown')}
        </p>
      )}
      {data !== undefined && (
        <Button variant="text" active={false} disabled={pending} onClick={data.createdAt ? revokeKey : createKey}>
          {data.createdAt ? t('apiKey.revoke') : t('apiKey.create')}
        </Button>
      )}
    </section>
  );
}
