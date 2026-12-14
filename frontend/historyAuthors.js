export function authorId(operation) {
  return operation.employeeId ?? operation.employee?.id ?? null;
}

export function historyAuthors(employees, operations) {
  // The directory includes inactive people and reflects edits made since the last operation.
  const authors = new Map(employees.map(person => [person.id, person]));
  for (const operation of operations) {
    const id = authorId(operation);
    if (id != null && !authors.has(id)) {
      authors.set(id, operation.employee ?? { id, name: 'Сотрудник № ' + id });
    }
  }
  return authors;
}

export function filterHistory(operations, { employee, type }) {
  return operations.filter(operation => {
    if (type && type !== operation.type) return false;
    if (!employee) return true;
    const id = authorId(operation);
    return employee === 'missing' ? id == null : id === Number(employee);
  });
}
