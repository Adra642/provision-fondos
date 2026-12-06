import { meResponseSchema } from '@provision/shared';
import { describe, expect, it, vi } from 'vitest';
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
    ).rejects.toThrow();
  });
});
