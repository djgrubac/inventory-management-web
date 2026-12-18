import { Role, WarehousePermission, type User } from '../types/user';

export function permissionLabel(permission: WarehousePermission): string {
  return permission === WarehousePermission.Write ? 'Write' : 'Read';
}

// Short text for the Users table, e.g. "North (Write), South (Read)".
export function warehousesSummary(user: User): string {
  if (user.role === Role.Administrator) return 'All warehouses';
  if (user.warehouses.length === 0) return '—';
  return [...user.warehouses]
    .sort((a, b) => a.warehouseName.localeCompare(b.warehouseName))
    .map((w) => `${w.warehouseName} (${permissionLabel(w.permission)})`)
    .join(', ');
}

// Two letters for an avatar: "Djordje Grubac" → "DG", "joe.doe_staff@x.com" → "JD".
export function initials(nameOrEmail: string): string {
  const base = nameOrEmail.split('@')[0];
  const parts = base.split(/[\s._-]+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[1][0] : base.slice(0, 2);
  return letters.toUpperCase() || '?';
}

// The name to show for someone: their own, or their email when they never gave one
// (Auth0 fills in the email as the name then).
export function displayName(person: { name: string | null; email: string }): string {
  return person.name && person.name !== person.email ? person.name : person.email;
}
