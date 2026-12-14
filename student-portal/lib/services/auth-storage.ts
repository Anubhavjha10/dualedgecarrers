import type { User } from "@/lib/types/platform";

export interface StoredAuthSession {
  accessToken: string;
  refreshToken: string;
  user: User;
  rememberMe: boolean;
}

const STORAGE_KEY = "dualedge_auth_session_v1";
export const AUTH_CHANGED_EVENT = "dualedge:auth-changed";

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function notifyAuthChanged(): void {
  if (isBrowser()) {
    window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
  }
}

export function getStoredAuthSession(): StoredAuthSession | null {
  if (!isBrowser()) return null;

  const raw =
    window.localStorage.getItem(STORAGE_KEY) ??
    window.sessionStorage.getItem(STORAGE_KEY);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as StoredAuthSession;
    if (!parsed?.accessToken || !parsed?.refreshToken || !parsed?.user) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function getAccessToken(): string | null {
  return getStoredAuthSession()?.accessToken ?? null;
}

export function getRefreshToken(): string | null {
  return getStoredAuthSession()?.refreshToken ?? null;
}

export function saveAuthSession(session: StoredAuthSession): void {
  if (!isBrowser()) return;
  const serialized = JSON.stringify(session);
  if (session.rememberMe) {
    window.localStorage.setItem(STORAGE_KEY, serialized);
    window.sessionStorage.removeItem(STORAGE_KEY);
  } else {
    window.sessionStorage.setItem(STORAGE_KEY, serialized);
    window.localStorage.removeItem(STORAGE_KEY);
  }
  notifyAuthChanged();
}

export function updateStoredTokens(updates: {
  accessToken: string;
  refreshToken: string;
  user?: User;
}): void {
  const existing = getStoredAuthSession();
  const rememberMe = existing?.rememberMe ?? true;
  const user = updates.user ?? existing?.user;
  if (!user) return;

  saveAuthSession({
    accessToken: updates.accessToken,
    refreshToken: updates.refreshToken,
    user,
    rememberMe,
  });
}

export function clearAuthSession(): void {
  if (!isBrowser()) return;
  window.localStorage.removeItem(STORAGE_KEY);
  window.sessionStorage.removeItem(STORAGE_KEY);
  notifyAuthChanged();
}
