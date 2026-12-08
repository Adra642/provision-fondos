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
