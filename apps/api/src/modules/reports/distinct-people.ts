export type PersonIdentity = {
  id: string;
  employeeCode?: string | null;
  email?: string | null;
  userId?: string | null;
  personCode?: string | null;
};

export function countDistinctPeople(rows: PersonIdentity[]) {
  const identities = new Set<string>();
  let unidentified = 0;
  for (const row of rows) {
    const identity = row.userId?.trim()
      || row.personCode?.trim().toUpperCase()
      || row.employeeCode?.trim().toUpperCase()
      || row.email?.trim().toLowerCase();
    if (identity) identities.add(identity);
    else unidentified++;
  }
  return { people: identities.size, unidentified };
}
