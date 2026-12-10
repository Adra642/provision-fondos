import { meResponseSchema } from '@provision/shared';
import { describe, expect, it, vi } from 'vitest';
import { ZodError, z } from 'zod';
import { fetchReturning, meFixture } from '../test/fakes';
import { ApiRequestError, createApiClient } from './client';

const make = (fetchImpl: typeof fetch, onUnauthorized?: () => void) =>
  createApiClient({
    baseUrl: 'http://api.test',
    getToken: async () => 'tok',
    fetchImpl,
    onUnauthorized,
  });

describe('api client', () => {
  it('sends the bearer token and validates the response with the shared schema', async () => {
    const fetchImpl = vi.fn(fetchReturning(200, meFixture()));
    const me = await make(fetchImpl).get('/me', meResponseSchema);
    expect(me.email).toBe('usuario@fondos.test');
    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://api.test/me');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer tok');
  });

  it('turns API errors into ApiRequestError with status and message', async () => {
    const body = { statusCode: 403, error: 'FORBIDDEN', message: 'Insufficient role' };
    await expect(
      make(fetchReturning(403, body)).get('/me', meResponseSchema),
    ).rejects.toMatchObject({
      status: 403,
      message: 'Insufficient role',
    });
  });

  it('calls onUnauthorized on 401', async () => {
    const onUnauthorized = vi.fn();
    const body = { statusCode: 401, error: 'UNAUTHORIZED', message: 'x' };
    await expect(
      make(fetchReturning(401, body), onUnauthorized).get('/me', meResponseSchema),
    ).rejects.toThrow();
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });

  it('reports network failures with status 0', async () => {
    const failing = (async () => {
      throw new TypeError('failed');
    }) as typeof fetch;
    const error = await make(failing)
      .get('/me', meResponseSchema)
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiRequestError);
    expect((error as ApiRequestError).status).toBe(0);
  });

  it('rejects a response that does not match the schema', async () => {
    await expect(
      make(fetchReturning(200, { id: 'x' })).get('/me', meResponseSchema),
    ).rejects.toBeInstanceOf(ZodError);
  });
});

describe('delete and upload', () => {
  const schema = z.object({ ok: z.boolean() });

  it('sends DELETE with the token', async () => {
    const seen: { method?: string; auth?: string } = {};
    const api = createApiClient({
      baseUrl: 'http://api.test',
      getToken: async () => 'tok',
      fetchImpl: (async (_url: string, init?: RequestInit) => {
        seen.method = init?.method;
        seen.auth = (init?.headers as Record<string, string> | undefined)?.Authorization;
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      }) as typeof fetch,
    });
    expect(await api.delete('/x', schema)).toEqual({ ok: true });
    expect(seen).toEqual({ method: 'DELETE', auth: 'Bearer tok' });
  });

  it('sends the file as multipart form data without forcing a JSON content type', async () => {
    let sent: RequestInit | undefined;
    const api = createApiClient({
      baseUrl: 'http://api.test',
      getToken: async () => 'tok',
      fetchImpl: (async (_url: string, init?: RequestInit) => {
        sent = init;
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      }) as typeof fetch,
    });
    const file = new File(['%PDF-1.7'], 'a.pdf', { type: 'application/pdf' });
    await api.upload('/x/receipt', schema, file);
    const body = sent?.body;
    expect(sent?.method).toBe('POST');
    expect(body).toBeInstanceOf(FormData);
    expect(body instanceof FormData && body.get('file')).toBeInstanceOf(File);
    const headers = (sent?.headers ?? {}) as Record<string, string>;
    expect(headers['Content-Type']).toBeUndefined();
  });
});
