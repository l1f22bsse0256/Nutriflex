import AsyncStorage from '@react-native-async-storage/async-storage';

const TOKEN_KEY = 'nutriflex_token';
const LAST_EMAIL_KEY = 'nutriflex_last_email';

let token: string | null = null;
let loaded = false;

export function getToken(): string | null {
  return token;
}

/** Call once at app startup before authenticated API calls */
export async function loadToken(): Promise<string | null> {
  if (loaded) return token;
  try {
    token = await AsyncStorage.getItem(TOKEN_KEY);
  } catch {
    token = null;
  }
  loaded = true;
  return token;
}

export async function setToken(value: string | null): Promise<void> {
  token = value;
  try {
    if (value) await AsyncStorage.setItem(TOKEN_KEY, value);
    else await AsyncStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage unavailable (e.g. private browsing) */
  }
}

/** Clear auth token + last email from memory and AsyncStorage. */
export async function clearAuthStorage(): Promise<void> {
  token = null;
  loaded = false;
  try {
    await AsyncStorage.multiRemove([TOKEN_KEY, LAST_EMAIL_KEY]);
  } catch {
    /* storage unavailable */
  }
}

export function authHeaders(): Record<string, string> {
  const t = getToken();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (t) headers.Authorization = `Bearer ${t}`;
  return headers;
}

export async function getLastSignInEmail(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(LAST_EMAIL_KEY);
  } catch {
    return null;
  }
}

export async function setLastSignInEmail(email: string): Promise<void> {
  try {
    const trimmed = email.trim().toLowerCase();
    if (trimmed) await AsyncStorage.setItem(LAST_EMAIL_KEY, trimmed);
  } catch {
    /* ignore */
  }
}
