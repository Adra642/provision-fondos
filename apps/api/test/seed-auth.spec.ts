import { afterEach, describe, expect, it, vi } from 'vitest';
import { ensureAuthUser } from '../prisma/seed-auth';

const input = {
  url: 'https://project.supabase.co',
  secretKey: 'secret',
  email: 'usuario@fondos.test',
  password: 'new-password',
};

describe('ensureAuthUser', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('updates the password of a user that already exists', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('{}', { status: 422 }))
      .mockResolvedValueOnce(Response.json({ users: [{ id: 'abc', email: input.email }] }))
      .mockResolvedValueOnce(Response.json({ id: 'abc' }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(ensureAuthUser(input)).resolves.toBe('abc');
    const [url, init] = fetchMock.mock.calls[2] as [string, RequestInit];
    expect(url).toBe(`${input.url}/auth/v1/admin/users/abc`);
    expect(init.method).toBe('PUT');
    expect(JSON.parse(init.body as string)).toEqual({ password: 'new-password' });
  });
});
