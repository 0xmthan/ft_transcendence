import { useCallback, useEffect, useState } from 'react';

export type LegalPage = 'privacy' | 'terms';

function pageFromPath(): LegalPage | null {
  const path = window.location.pathname.replace(/\/+$/, '');
  if (path === '/privacy') return 'privacy';
  if (path === '/terms') return 'terms';
  return null;
}

export function useLegalPage() {
  const [page, setPage] = useState<LegalPage | null>(pageFromPath);

  useEffect(() => {
    const onPopState = () => setPage(pageFromPath());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const open = useCallback((next: LegalPage) => {
    window.history.pushState({ legal: true }, '', `/${next}`);
    setPage(next);
  }, []);

  const close = useCallback(() => {
    if ((window.history.state as { legal?: boolean } | null)?.legal) {
      window.history.back();
    } else {
      window.history.replaceState(null, '', '/');
      setPage(null);
    }
  }, []);

  return { page, open, close };
}
