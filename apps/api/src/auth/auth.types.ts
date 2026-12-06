import type { Role } from '@provision/shared';

/** Claims the API needs from a verified Supabase access token. */
export interface TokenClaims {
  /** Supabase Auth user id. */
  sub: string;
  email: string | null;
}

/** Verifies a bearer token. Errors: rejects when the token is invalid or expired. */
export abstract class TokenVerifier {
  abstract verify(token: string): Promise<TokenClaims>;
}

/** The authenticated person as seen by controllers and services. */
export interface CurrentUser {
  personId: number;
  email: string;
  fullName: string | null;
  active: boolean;
  isAdmin: boolean;
  departmentId: number | null;
  departmentName: string | null;
  /** Id of the department this person manages, if any. */
  managedDepartmentId: number | null;
  roles: readonly Role[];
}
