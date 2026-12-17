export type StudioContentKind = 'original' | 'fan_fiction';
export type StudioReadingFormat = 'page' | 'vertical' | 'both';

export interface StudioProjectInput {
  title: string;
  content_category: StudioContentKind;
  reading_format: StudioReadingFormat;
  genre: string;
  premise: string;
  lead_character: string;
  planned_issue_count: number;
}

export interface StudioProject extends StudioProjectInput {
  id: string;
  owner_user_id: string;
  status: string;
  updated_at: string;
}

interface AuthUser {
  id: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
}

export interface StudioSession {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  user: AuthUser;
}

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL?.trim().replace(/\/+$/, '');
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
const SESSION_KEY = 'marvelverse.comics.studio.session.v1';
let memorySession: StudioSession | null = null;

export function isStudioBackendConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_KEY);
}

function authHeaders(accessToken?: string): Record<string, string> {
  if (!SUPABASE_KEY) throw new Error('Supabase publishable key is not configured.');
  return {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${accessToken || SUPABASE_KEY}`,
    'Content-Type': 'application/json',
  };
}

async function readError(response: Response): Promise<string> {
  const payload: unknown = await response.json().catch(() => null);
  if (payload && typeof payload === 'object') {
    const record = payload as Record<string, unknown>;
    const message = record.msg ?? record.message ?? record.error_description ?? record.error;
    if (typeof message === 'string' && message.trim()) return message;
  }
  return `Supabase request failed (HTTP ${response.status}).`;
}

async function authRequest(path: string, body: Record<string, unknown>): Promise<Record<string, unknown>> {
  if (!SUPABASE_URL) throw new Error('Supabase URL is not configured.');
  const response = await fetch(`${SUPABASE_URL}/auth/v1/${path}`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(await readError(response));
  return await response.json() as Record<string, unknown>;
}

function normalizeSession(payload: Record<string, unknown>): StudioSession | null {
  const user = payload.user as AuthUser | undefined;
  if (typeof payload.access_token !== 'string' ||
      typeof payload.refresh_token !== 'string' ||
      !user || typeof user.id !== 'string') return null;
  const expiresIn = typeof payload.expires_in === 'number' ? payload.expires_in : 3600;
  return {
    access_token: payload.access_token,
    refresh_token: payload.refresh_token,
    expires_at: typeof payload.expires_at === 'number'
      ? payload.expires_at
      : Math.floor(Date.now() / 1000) + expiresIn,
    user,
  };
}

function saveSession(session: StudioSession): void {
  memorySession = session;
  try { window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(session)); } catch { /* in-memory session remains usable for this page */ }
}

function clearSession(): void {
  memorySession = null;
  try { window.sessionStorage.removeItem(SESSION_KEY); } catch { /* ignore unavailable storage */ }
}

function readSession(): StudioSession | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return memorySession;
    const value = JSON.parse(raw) as Partial<StudioSession>;
    if (typeof value.access_token !== 'string' ||
        typeof value.refresh_token !== 'string' ||
        typeof value.expires_at !== 'number' ||
        !value.user || typeof value.user.id !== 'string') return null;
    return value as StudioSession;
  } catch {
    clearSession();
    return null;
  }
}

export async function restoreStudioSession(): Promise<StudioSession | null> {
  const session = readSession();
  if (!session) return null;
  if (session.expires_at > Math.floor(Date.now() / 1000) + 60) return session;

  try {
    const payload = await authRequest('token?grant_type=refresh_token', {
      refresh_token: session.refresh_token,
    });
    const refreshed = normalizeSession(payload);
    if (!refreshed) throw new Error('Supabase did not return a refreshed session.');
    saveSession(refreshed);
    return refreshed;
  } catch {
    clearSession();
    return null;
  }
}

export async function signInStudio(email: string, password: string): Promise<StudioSession> {
  const payload = await authRequest('token?grant_type=password', { email, password });
  const session = normalizeSession(payload);
  if (!session) throw new Error('Sign-in succeeded without an active session. Check your email verification settings.');
  saveSession(session);
  await ensureCreatorProfile(session);
  return session;
}

export async function signUpStudio(email: string, password: string, displayName: string): Promise<StudioSession | null> {
  const payload = await authRequest('signup', {
    email,
    password,
    data: { display_name: displayName },
  });
  const session = normalizeSession(payload);
  if (!session) return null; // Email confirmation is enabled; user must verify then sign in.
  saveSession(session);
  await ensureCreatorProfile(session, displayName);
  return session;
}

export async function signOutStudio(session: StudioSession): Promise<void> {
  try {
    if (SUPABASE_URL) {
      await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
        method: 'POST',
        headers: authHeaders(session.access_token),
      });
    }
  } finally {
    clearSession();
  }
}

async function ensureCreatorProfile(session: StudioSession, suppliedName?: string): Promise<void> {
  if (!SUPABASE_URL) throw new Error('Supabase URL is not configured.');
  const headers = authHeaders(session.access_token);
  const lookup = new URL(`${SUPABASE_URL}/rest/v1/creator_profiles`);
  lookup.searchParams.set('select', 'user_id');
  lookup.searchParams.set('user_id', `eq.${session.user.id}`);
  const existingResponse = await fetch(lookup, { headers, cache: 'no-store' });
  if (!existingResponse.ok) throw new Error(await readError(existingResponse));
  const existing = await existingResponse.json() as unknown[];
  if (existing.length > 0) return;

  const metadataName = session.user.user_metadata?.display_name;
  const displayName = (suppliedName || (typeof metadataName === 'string' ? metadataName : '') || session.user.email?.split('@')[0] || 'Creator').trim().slice(0, 80);
  const baseHandle = displayName.toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 20);
  const suffix = session.user.id.replace(/-/g, '').slice(0, 8).toLowerCase();
  const handle = `${baseHandle.length >= 3 ? baseHandle : 'creator'}_${suffix}`.slice(0, 30);
  const insertResponse = await fetch(`${SUPABASE_URL}/rest/v1/creator_profiles`, {
    method: 'POST',
    headers: { ...headers, Prefer: 'return=minimal' },
    body: JSON.stringify({ user_id: session.user.id, handle, display_name: displayName, bio: '' }),
  });
  if (!insertResponse.ok) throw new Error(await readError(insertResponse));
}

async function studioRequest<T>(path: string, session: StudioSession, init: RequestInit = {}): Promise<T> {
  if (!SUPABASE_URL) throw new Error('Supabase URL is not configured.');
  const currentSession = await restoreStudioSession();
  if (!currentSession || currentSession.user.id !== session.user.id) {
    throw new Error('Your creator session has expired. Please sign in again.');
  }
  const headers = new Headers(authHeaders(currentSession.access_token));
  headers.set('Prefer', 'return=representation');
  new Headers(init.headers).forEach((value, key) => headers.set(key, value));
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers,
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(await readError(response));
  if (response.status === 204) return [] as T;
  return await response.json() as T;
}

export async function listStudioProjects(session: StudioSession): Promise<StudioProject[]> {
  const query = new URLSearchParams({
    select: 'id,owner_user_id,title,content_category,reading_format,genre,premise,lead_character,planned_issue_count,status,updated_at',
    order: 'updated_at.desc',
  });
  return studioRequest<StudioProject[]>(`comic_studio_projects?${query.toString()}`, session);
}

export async function createStudioProject(session: StudioSession, input: StudioProjectInput): Promise<StudioProject> {
  const rows = await studioRequest<StudioProject[]>('comic_studio_projects', session, {
    method: 'POST',
    body: JSON.stringify({ ...input, owner_user_id: session.user.id, status: 'brief' }),
  });
  if (!rows[0]) throw new Error('Project was not returned after saving.');
  return rows[0];
}
