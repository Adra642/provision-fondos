/** Display name of a person: their names joined, or the email when no name is registered. */
export function fullName(person: {
  firstName: string | null;
  lastName1: string | null;
  lastName2: string | null;
  email: string;
}): string {
  const name = [person.firstName, person.lastName1, person.lastName2].filter(Boolean).join(' ');
  return name || person.email;
}
