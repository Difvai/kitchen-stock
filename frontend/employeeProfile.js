export function employeeInitials(name) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return words.slice(0, 2).map(word => [...word][0]).join('').toLocaleUpperCase('ru') || '–';
}

// PATCH only edited fields. Renaming must not clear a portrait missing from this build.
export function profileChanges(employee, name, avatarKey) {
  const changes = {};
  const cleanName = name.trim();
  if (cleanName !== employee?.name) changes.name = cleanName;
  if (avatarKey !== (employee?.avatarKey ?? null)) changes.avatarKey = avatarKey;
  return changes;
}
