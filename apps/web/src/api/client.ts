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
  return {
    async get<T>(path: string, schema: ZodType<T>): Promise<T> {
      const token = await options.getToken();
      let response: Response;
      try {
        response = await doFetch(`${options.baseUrl}${path}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
      } catch {
        throw new ApiRequestError(0, 'network');
      }
      if (!response.ok) {
        if (response.status === 401) options.onUnauthorized?.();
        const parsed = apiErrorSchema.safeParse(await response.json().catch(() => null));
        throw new ApiRequestError(
          response.status,
          parsed.success ? parsed.data.message : response.statusText,
          parsed.success ? parsed.data : undefined,
        );
      }
      return schema.parse(await response.json());
    },
  };
}
