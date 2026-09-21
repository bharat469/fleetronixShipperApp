export type UserRole = 'shipper' | 'transporter' | 'unknown';

export const normalizeRole = (role?: string | null): UserRole => {
  if (!role) return 'unknown';
  const lower = role.trim().toLowerCase();
  if (lower === 'shipper') return 'shipper';
  if (lower === 'transporter') return 'transporter';
  return 'unknown';
};
