interface AuthUserInput {
  url: string;
  secretKey: string;
  email: string;
  password: string;
}

interface AdminUser {
  id: string;
  email?: string;
}

/**
 * Creates a Supabase Auth user with a confirmed email, or returns the id of the existing one.
 * Uses the admin REST API with the secret key; never call it from the browser.
 */
export async function ensureAuthUser(input: AuthUserInput): Promise<string> {
  const headers = {
    apikey: input.secretKey,
    Authorization: `Bearer ${input.secretKey}`,
    'Content-Type': 'application/json',
  };
  const response = await fetch(`${input.url}/auth/v1/admin/users`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ email: input.email, password: input.password, email_confirm: true }),
  });
  if (response.ok) return ((await response.json()) as AdminUser).id;
  if (response.status === 422) return findAuthUserId(input.url, headers, input.email);
  throw new Error(`Supabase Auth user creation failed (${response.status})`);
}

async function findAuthUserId(
  url: string,
  headers: Record<string, string>,
  email: string,
): Promise<string> {
  for (let page = 1; page <= 20; page++) {
    const response = await fetch(`${url}/auth/v1/admin/users?page=${page}&per_page=200`, {
      headers,
    });
    if (!response.ok) throw new Error(`Supabase Auth listing failed (${response.status})`);
    const { users } = (await response.json()) as { users: AdminUser[] };
    const match = users.find((user) => user.email?.toLowerCase() === email.toLowerCase());
    if (match) return match.id;
    if (users.length < 200) break;
  }
  throw new Error(`Auth user ${email} exists but was not found`);
}
