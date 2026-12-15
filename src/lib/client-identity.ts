import {
  AVATAR_COLORS,
  COLLABORATOR_NAMES,
  type TabIdentity,
} from '@/lib/identity';

const STORAGE_KEY = 'syncboard_tab_identity';
const IDENTITY_CHANGE_EVENT = 'syncboard:identity-change';

let cachedClientIdentity: TabIdentity | null = null;

function randomFrom<T>(items: readonly T[]): T {
  const index = Math.floor(Math.random() * items.length);
  return items[index];
}

export function getOrCreateTabIdentity(): TabIdentity {
  if (typeof window === 'undefined') {
    return {
      sessionId: 'ssr-placeholder',
      displayName: 'Alex',
      avatarColor: AVATAR_COLORS[0],
    };
  }

  if (cachedClientIdentity) {
    return cachedClientIdentity;
  }

  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<TabIdentity>;
      if (
        typeof parsed.sessionId === 'string' &&
        parsed.sessionId.trim() &&
        typeof parsed.displayName === 'string' &&
        parsed.displayName.trim() &&
        typeof parsed.avatarColor === 'string' &&
        parsed.avatarColor.trim()
      ) {
        cachedClientIdentity = {
          sessionId: parsed.sessionId,
          displayName: parsed.displayName,
          avatarColor: parsed.avatarColor,
        };
        return cachedClientIdentity;
      }
    }
  } catch {
    // Ignore malformed sessionStorage and regenerate
  }

  const identity: TabIdentity = {
    sessionId:
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `tab-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    displayName: randomFrom(COLLABORATOR_NAMES),
    avatarColor: randomFrom(AVATAR_COLORS),
  };

  cachedClientIdentity = identity;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(identity));
  } catch {
    // Ignore storage quota errors
  }

  return identity;
}

export function saveTabIdentity(identity: TabIdentity): void {
  if (typeof window === 'undefined') return;
  cachedClientIdentity = identity;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(identity));
  } catch {
    // Ignore storage quota errors
  }
  window.dispatchEvent(new Event(IDENTITY_CHANGE_EVENT));
}

export function subscribeTabIdentity(onStoreChange: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => undefined;
  }
  window.addEventListener(IDENTITY_CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener(IDENTITY_CHANGE_EVENT, onStoreChange);
  };
}

export function getClientIdentitySnapshot(): TabIdentity | null {
  if (typeof window === 'undefined') return null;
  return getOrCreateTabIdentity();
}

export function getServerIdentitySnapshot(): TabIdentity | null {
  return null;
}
