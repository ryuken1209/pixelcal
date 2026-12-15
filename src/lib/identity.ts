export const COLLABORATOR_NAMES = [
  'Alex',
  'Sam',
  'Jordan',
  'Maya',
  'Liam',
  'Chloe',
  'Noah',
  'Zoe',
] as const;

export const AVATAR_COLORS = [
  '#6366f1', // Indigo
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#ec4899', // Pink
  '#0ea5e9', // Sky
  '#8b5cf6', // Violet
  '#ef4444', // Rose/Red
  '#14b8a6', // Teal
] as const;

export interface TabIdentity {
  sessionId: string;
  displayName: string;
  avatarColor: string;
}

export function pickColorForName(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}
