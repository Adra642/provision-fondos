import { type ApiError, apiErrorSchema } from '@provision/shared';
import type { ZodType } from 'zod';

/** Error returned by the API (or by the network) with the HTTP status. */
export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly body?: ApiError,
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

export interface ApiClient {
  get<T>(path: string, schema: ZodType<T>): Promise<T>;
  post<T>(path: string, schema: ZodType<T>, body?: unknown): Promise<T>;
  put<T>(path: string, schema: ZodType<T>, body: unknown): Promise<T>;
  patch<T>(path: string, schema: ZodType<T>, body: unknown): Promise<T>;
  /** For endpoints that answer 204 without a body. */
  send(method: 'PUT' | 'PATCH' | 'POST', path: string, body?: unknown): Promise<void>;
}

interface Options {
  baseUrl: string;
  getToken(): Promise<string | null>;
  /** Called on 401 so the session can be cleared. */
  onUnauthorized?(): void;
  fetchImpl?: typeof fetch;
}

/**
 * Typed HTTP client. It adds the bearer token, parses errors into `ApiRequestError`
 * and validates every successful response with a shared Zod schema.
 * Errors: status 0 for network failures; the API status otherwise.
 */
export function createApiClient(options: Options): ApiClient {
  const doFetch = options.fetchImpl ?? fetch;

  const call = async (method: string, path: string, body?: unknown): Promise<Response> => {
    const token = await options.getToken();
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    let response: Response;
    try {
      response = await doFetch(`${options.baseUrl}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new ApiRequestError(0, 'network');
    }
    if (response.ok) return response;
    if (response.status === 401) options.onUnauthorized?.();
    const parsed = apiErrorSchema.safeParse(await response.json().catch(() => null));
    throw new ApiRequestError(
      response.status,
      parsed.success ? parsed.data.message : response.statusText,
      parsed.success ? parsed.data : undefined,
    );
  };

  const parse = async <T>(response: Response, schema: ZodType<T>): Promise<T> =>
    schema.parse(await response.json());

  return {
    async get(path, schema) {
      return parse(await call('GET', path), schema);
    },
    async post(path, schema, body) {
      return parse(await call('POST', path, body), schema);
    },
    async put(path, schema, body) {
      return parse(await call('PUT', path, body), schema);
    },
    async patch(path, schema, body) {
      return parse(await call('PATCH', path, body), schema);
    },
    async send(method, path, body) {
      await call(method, path, body);
    },
  };
}
