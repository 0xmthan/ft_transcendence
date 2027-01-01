import http from 'node:http';
import type { AddressInfo } from 'node:net';
import cookieParser from 'cookie-parser';
import express, { type Express } from 'express';
import { createAuthRouter, type AuthRouterOptions } from '../src/auth/routes/index.ts';
import { handleApiNotFound, handleServerError } from '../src/middleware/errorHandler.ts';

export interface TestServerHandle {
  baseUrl: string;
  close: () => Promise<void>;
}

// lightweight cookie jar for exercising httpOnly cookie flows over real http
export class CookieJar {
  private readonly values = new Map<string, string>();
  lastSetCookies: string[] = [];

  applyResponse(response: Response): void {
    const rawHeaders = response.headers.getSetCookie();
    this.lastSetCookies = rawHeaders;
    let index = 0;
    while (index < rawHeaders.length) {
      const header = rawHeaders[index];
      index++;
      const segments = header.split(';');
      const pair = segments[0];
      const eqIndex = pair.indexOf('=');
      if (eqIndex <= 0) {
        continue;
      }
      const name = pair.slice(0, eqIndex).trim();
      const value = pair.slice(eqIndex + 1).trim();
      const lowerHeader = header.toLowerCase();
      if (
        value.length === 0 ||
        lowerHeader.includes('max-age=0') === true ||
        lowerHeader.includes('expires=thu, 01 jan 1970') === true
      ) {
        this.values.delete(name);
      } else {
        this.values.set(name, value);
      }
    }
  }

  get(name: string): string | undefined {
    return this.values.get(name);
  }

  set(name: string, value: string): void {
    this.values.set(name, value);
  }

  delete(name: string): void {
    this.values.delete(name);
  }

  toHeader(): string {
    const parts: string[] = [];
    for (const [name, value] of this.values.entries()) {
      parts.push(`${name}=${value}`);
    }
    return parts.join('; ');
  }

  findSetCookie(name: string): string | undefined {
    let index = 0;
    while (index < this.lastSetCookies.length) {
      const header = this.lastSetCookies[index];
      if (header.startsWith(`${name}=`) === true) {
        return header;
      }
      index++;
    }
    return undefined;
  }
}

export async function startAuthTestServer(options?: AuthRouterOptions): Promise<TestServerHandle> {
  const app: Express = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '16kb' }));
  app.use(cookieParser());
  app.use('/api/auth', createAuthRouter(undefined, undefined, options));
  app.use('/api', handleApiNotFound);
  app.use(handleServerError);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });

  const address = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${address.port}`;

  return {
    baseUrl,
    close: async () => {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => {
          if (error !== undefined && error !== null) {
            reject(error);
            return;
          }
          resolve();
        });
      });
    },
  };
}

export async function requestWithJar(
  baseUrl: string,
  jar: CookieJar,
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(init.headers);
  const cookieHeader = jar.toHeader();
  if (cookieHeader.length > 0) {
    headers.set('cookie', cookieHeader);
  }
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers,
    redirect: 'manual',
  });
  jar.applyResponse(response);
  return response;
}
