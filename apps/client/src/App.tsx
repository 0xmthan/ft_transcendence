import { useQuery } from '@tanstack/react-query';
import { GREETING, type HealthResponse } from '@ft/shared';
import { api } from './api.ts';

export default function App() {
  const health = useQuery({
    queryKey: ['health'],
    queryFn: () => api.get('health').json<HealthResponse>(),
  });
  const msg = useQuery({
    queryKey: ['msg'],
    queryFn: () => api.get('msg').text(),
  });

  let status = 'loading';
  if (health.isError) status = 'unreachable';
  else if (health.data) status = health.data.ok ? 'ok' : 'down';

  return (
    <main>
      <h1>{GREETING}</h1>
      <p>{`server: ${status}: ${msg.data ?? ''}`}</p>
    </main>
  );
}
