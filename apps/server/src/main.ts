import express, { type Express, type Request, type Response } from 'express';
import { GREETING, type HealthResponse } from '@ft/shared';

const app: Express = express();
const port = Number(process.env.PORT ?? 3000);

app.get('/api/msg', (req: Request, res: Response) => {
  res.send(GREETING + ' from server');
});

app.get('/api/health', (req: Request, res: Response) => {
  const body: HealthResponse = { ok: true };
  res.send(body);
});

app.listen(port, () => {
  console.log(`listening on ${port}`);
});
