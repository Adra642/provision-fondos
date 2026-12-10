/**
 * Local stand-in for the parts of Supabase the application calls: Auth (password sign-in,
 * sign-up, admin users, JWKS) and private Storage. State lives in memory. It exists only for
 * the end-to-end tests (decision 0018) and must never be deployed.
 */
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { FAKE_SUPABASE_PORT, FAKE_SUPABASE_URL } from './env';

interface User {
  id: string;
  email: string;
  password: string;
  confirmed: boolean;
}

type Body = Record<string, unknown>;

const users = new Map<string, User>();
const refreshTokens = new Map<string, string>();
const objects = new Map<string, { content: Buffer; type: string }>();
const signedTokens = new Map<string, string>();
/** Links that would have been emailed, by address. */
const recoveryLinks = new Map<string, string>();

const keys = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, [
  'sign',
  'verify',
]);
const publicKey = {
  ...(await crypto.subtle.exportKey('jwk', keys.publicKey)),
  kid: 'e2e',
  alg: 'ES256',
  use: 'sig',
};

const base64Url = (value: string | ArrayBuffer): string =>
  Buffer.from(value as string).toString('base64url');

async function accessToken(user: User, expiresAt: number): Promise<string> {
  const header = base64Url(JSON.stringify({ alg: 'ES256', kid: 'e2e', typ: 'JWT' }));
  const payload = base64Url(
    JSON.stringify({
      iss: `${FAKE_SUPABASE_URL}/auth/v1`,
      aud: 'authenticated',
      role: 'authenticated',
      sub: user.id,
      email: user.email,
      exp: expiresAt,
    }),
  );
  const signature = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    keys.privateKey,
    new TextEncoder().encode(`${header}.${payload}`),
  );
  return `${header}.${payload}.${base64Url(signature)}`;
}

function publicUser(user: User, withIdentity = true): Body {
  return {
    id: user.id,
    aud: 'authenticated',
    email: user.email,
    identities: withIdentity ? [{ id: user.id, provider: 'email' }] : [],
    app_metadata: {},
    user_metadata: {},
    created_at: new Date().toISOString(),
  };
}

async function session(user: User): Promise<Body> {
  const expiresAt = Math.floor(Date.now() / 1000) + 3600;
  const refreshToken = crypto.randomUUID();
  refreshTokens.set(refreshToken, user.email);
  return {
    access_token: await accessToken(user, expiresAt),
    refresh_token: refreshToken,
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: expiresAt,
    user: publicUser(user),
  };
}

function addUser(email: string, password: string, confirmed: boolean): User {
  const user = { id: crypto.randomUUID(), email: email.toLowerCase(), password, confirmed };
  users.set(user.email, user);
  return user;
}

async function readBody(request: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks);
}

function send(response: ServerResponse, status: number, body?: Body): void {
  response.writeHead(status, { 'Content-Type': 'application/json' });
  response.end(body ? JSON.stringify(body) : undefined);
}

const authError = (response: ServerResponse, status: number, code: string): void =>
  send(response, status, { code, error_code: code, msg: code.replaceAll('_', ' ') });

async function handleToken(response: ServerResponse, grant: string | null, body: Body) {
  if (grant === 'refresh_token') {
    const email = refreshTokens.get(String(body.refresh_token));
    const user = email ? users.get(email) : undefined;
    if (!user) return authError(response, 400, 'refresh_token_not_found');
    return send(response, 200, await session(user));
  }
  const user = users.get(String(body.email).toLowerCase());
  if (!user || user.password !== body.password) {
    return authError(response, 400, 'invalid_credentials');
  }
  if (!user.confirmed) return authError(response, 400, 'email_not_confirmed');
  return send(response, 200, await session(user));
}

async function handleRecover(response: ServerResponse, url: URL, body: Body) {
  const user = users.get(String(body.email).toLowerCase());
  // Like Supabase, the answer is the same for an unknown address.
  if (user) {
    const link = new URLSearchParams({ ...((await session(user)) as Record<string, string>) });
    link.delete('user');
    link.set('type', 'recovery');
    recoveryLinks.set(user.email, `${url.searchParams.get('redirect_to')}#${link}`);
  }
  return send(response, 200, {});
}

/** The signed-in person reading or changing their own account. */
function handleOwnUser(response: ServerResponse, method: string, body: Body, token: string) {
  const payload = token.split('.')[1] ?? '';
  const email = (JSON.parse(Buffer.from(payload, 'base64url').toString() || '{}') as Body).email;
  const user = users.get(String(email));
  if (!user) return authError(response, 401, 'bad_jwt');
  if (method === 'PUT') {
    if (body.password === user.password) return authError(response, 422, 'same_password');
    user.password = String(body.password);
  }
  return send(response, 200, publicUser(user));
}

function handleAuth(response: ServerResponse, method: string, url: URL, body: Body, token: string) {
  const path = url.pathname.replace('/auth/v1', '');
  if (path === '/.well-known/jwks.json') return send(response, 200, { keys: [publicKey] });
  if (path === '/token') return handleToken(response, url.searchParams.get('grant_type'), body);
  if (path === '/logout') return send(response, 204);
  if (path === '/recover') return handleRecover(response, url, body);
  if (path === '/user') return handleOwnUser(response, method, body, token);
  if (path === '/signup') {
    const existing = users.get(String(body.email).toLowerCase());
    // Like Supabase, an existing email is hidden behind a user without identities.
    if (existing) return send(response, 200, publicUser(existing, false));
    const user = addUser(String(body.email), String(body.password), false);
    return send(response, 200, publicUser(user));
  }
  if (path === '/admin/users' && method === 'GET') {
    return send(response, 200, { users: [...users.values()].map((user) => publicUser(user)) });
  }
  if (path === '/admin/users' && method === 'POST') {
    if (users.has(String(body.email).toLowerCase())) {
      return authError(response, 422, 'email_exists');
    }
    const user = addUser(String(body.email), String(body.password), body.email_confirm === true);
    return send(response, 200, publicUser(user));
  }
  const user = [...users.values()].find((candidate) => path === `/admin/users/${candidate.id}`);
  if (user && method === 'PUT') {
    user.password = String(body.password);
    return send(response, 200, publicUser(user));
  }
  return authError(response, 404, 'not_found');
}

function handleStorage(
  response: ServerResponse,
  method: string,
  url: URL,
  content: Buffer,
  type: string,
) {
  const path = url.pathname.replace('/storage/v1/object/', '');
  if (path.startsWith('sign/')) {
    const object = path.slice('sign/'.length);
    if (method === 'POST') {
      const token = crypto.randomUUID();
      signedTokens.set(token, object);
      return send(response, 200, { signedURL: `/object/sign/${object}?token=${token}` });
    }
    const stored = objects.get(object);
    if (!stored || signedTokens.get(url.searchParams.get('token') ?? '') !== object) {
      return send(response, 404);
    }
    response.writeHead(200, { 'Content-Type': stored.type });
    return response.end(stored.content);
  }
  if (method === 'POST') objects.set(path, { content, type });
  else if (method === 'DELETE') objects.delete(path);
  else return send(response, 404);
  return send(response, 200, {});
}

createServer(async (request, response) => {
  response.setHeader('Access-Control-Allow-Origin', '*');
  response.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  response.setHeader(
    'Access-Control-Allow-Headers',
    request.headers['access-control-request-headers'] ?? '*',
  );
  const method = request.method ?? 'GET';
  if (method === 'OPTIONS') return send(response, 204);

  const url = new URL(request.url ?? '/', FAKE_SUPABASE_URL);
  const content = await readBody(request);
  if (url.pathname.startsWith('/storage/v1/')) {
    const type = request.headers['content-type'] ?? 'application/octet-stream';
    return handleStorage(response, method, url, content, type);
  }

  const body = content.length > 0 ? (JSON.parse(content.toString()) as Body) : {};
  // Test hook: stands in for the person clicking the confirmation link.
  if (url.pathname === '/test/confirm') {
    const user = users.get(String(body.email).toLowerCase());
    if (!user) return send(response, 404);
    user.confirmed = true;
    return send(response, 204);
  }
  if (url.pathname === '/test/recovery-link') {
    return send(response, 200, { link: recoveryLinks.get(String(body.email).toLowerCase()) });
  }
  const token = request.headers.authorization?.replace('Bearer ', '') ?? '';
  return handleAuth(response, method, url, body, token);
}).listen(FAKE_SUPABASE_PORT);
