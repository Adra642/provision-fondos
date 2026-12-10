interface Names {
  firstName: string | null;
  lastName1: string | null;
  lastName2: string | null;
}

/** The registered names of a person joined, or an empty string when there is none. */
export function joinedName(person: Names): string {
  return [person.firstName, person.lastName1, person.lastName2].filter(Boolean).join(' ');
}

/** Display name of a person: their names joined, or the email when no name is registered. */
export function fullName(person: Names & { email: string }): string {
  return joinedName(person) || person.email;
}
