import { Injectable, UnauthorizedException } from '@nestjs/common';
import { createRemoteJWKSet, type JWTVerifyGetKey, jwtVerify } from 'jose';
import { type TokenClaims, TokenVerifier } from './auth.types';

/**
 * Verifies Supabase access tokens against the project's JWKS (asymmetric signing keys).
 * Business rule: roles are never read from the token, only identity.
 * Errors: UnauthorizedException when the signature, issuer, audience or expiry is wrong.
 */
@Injectable()
export class SupabaseTokenVerifier extends TokenVerifier {
  private readonly keys: JWTVerifyGetKey;
  private readonly issuer: string;

  constructor(supabaseUrl: string = process.env.SUPABASE_URL ?? '', keys?: JWTVerifyGetKey) {
    super();
    const base = supabaseUrl.replace(/\/+$/, '');
    this.issuer = `${base}/auth/v1`;
    this.keys = keys ?? createRemoteJWKSet(new URL(`${this.issuer}/.well-known/jwks.json`));
  }

  async verify(token: string): Promise<TokenClaims> {
    try {
      const { payload } = await jwtVerify(token, this.keys, {
        issuer: this.issuer,
        audience: 'authenticated',
      });
      if (!payload.sub) throw new Error('missing subject');
      const email = typeof payload.email === 'string' ? payload.email : null;
      return { sub: payload.sub, email };
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
}
