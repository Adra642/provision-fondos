import { z } from 'zod';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Email and password as typed by the person. Business rule: neither is trimmed for them;
 * the email takes no spaces at all and the password no leading or trailing spaces.
 * Errors: each issue message is the key of the problem, translated by the web.
 */
export const credentialsSchema = z.object({
  email: z
    .string()
    .refine((value) => !/\s/.test(value), 'emailSpaces')
    .refine((value) => EMAIL_PATTERN.test(value), 'emailRequired'),
  password: z
    .string()
    .min(1, 'passwordRequired')
    .refine((value) => value === value.trim(), 'passwordSpaces'),
});

/** Problem keys reported by `credentialsSchema`. */
export type CredentialsProblem =
  | 'emailSpaces'
  | 'emailRequired'
  | 'passwordRequired'
  | 'passwordSpaces';

/**
 * A password the person chooses. Business rule: at least 8 characters, no leading or trailing
 * spaces; Supabase reads no further than 72. Errors: as in `credentialsSchema`.
 */
export const newPasswordSchema = z
  .string()
  .min(8, 'passwordShort')
  .max(72, 'passwordLong')
  .refine((value) => value === value.trim(), 'passwordSpaces');

/** Problem keys reported by `newPasswordSchema`. */
export type NewPasswordProblem = 'passwordShort' | 'passwordLong' | 'passwordSpaces';
