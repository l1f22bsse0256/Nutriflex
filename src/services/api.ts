import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { authHeaders, getToken, setToken } from './authStorage';

/** LAN IP for Expo Go — auto-detected from Metro; override in .env as EXPO_PUBLIC_DEV_HOST */
function getDevHost(): string {
  if (Platform.OS === 'web') return 'localhost';
  const override = process.env.EXPO_PUBLIC_DEV_HOST?.trim();
  if (override) return override;
  const fromExpo =
    Constants.expoGoConfig?.debuggerHost ??
    Constants.expoConfig?.hostUri?.split(':')[0] ??
    (Constants as { manifest?: { debuggerHost?: string } }).manifest?.debuggerHost?.split(':')[0];
  if (fromExpo) return String(fromExpo).split(':')[0];
  return '192.168.100.39';
}
const DEFAULT_PORT = 3001;
const PORT_CANDIDATES = [3001, 3002, 3003];
const FETCH_TIMEOUT_MS = 12000;
const PORT_PROBE_MS = 800;

let resolvedBase: string | null = null;
let resolvePromise: Promise<string> | null = null;

async function fetchWithTimeout(url: string, options: RequestInit = {}, ms = FETCH_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/** Sync fallback (may be wrong until resolveApiBase runs) */
export function getApiBaseSync(): string {
  return `http://${getDevHost()}:${DEFAULT_PORT}`;
}

export const API_BASE = getApiBaseSync();

export { getToken, setToken };

/** Finds backend when it auto-switched port (3001 busy → 3002, etc.) */
export async function resolveApiBase(): Promise<string> {
  if (resolvedBase) return resolvedBase;
  if (!resolvePromise) {
    resolvePromise = (async () => {
      for (const port of PORT_CANDIDATES) {
        try {
          const host = getDevHost();
          const url = `http://${host}:${port}/api/health`;
          const res = await fetchWithTimeout(url, { method: 'GET' }, PORT_PROBE_MS);
          if (!res.ok) continue;
          const data = (await res.json()) as { version?: string; api?: string };
          if (data.version !== '2.0.0' && data.api !== 'full') continue;
          resolvedBase = `http://${host}:${port}`;
          if (port !== DEFAULT_PORT) {
            console.warn(`[NutriFlex] Backend on port ${port} (auto-detected)`);
          }
          return resolvedBase;
        } catch {
          /* try next port */
        }
      }
      resolvedBase = API_BASE;
      return resolvedBase;
    })();
  }
  return resolvePromise;
}

export function isNetworkError(err: unknown): boolean {
  const msg = (err as Error)?.message ?? '';
  return (
    msg.includes('Failed to fetch') ||
    msg.includes('Network request failed') ||
    msg.includes('Cannot reach NutriFlex') ||
    msg.includes('timed out') ||
    msg.includes('ECONNREFUSED') ||
    msg.includes('AbortError') ||
    (err as Error)?.name === 'AbortError'
  );
}

export type BackendHealth = {
  ok: boolean;
  mongoConfigured?: boolean;
  mongoConnected?: boolean;
  emailDelivery?: boolean;
  /** @deprecated use mongoConnected */
  mongo?: boolean;
  /** @deprecated use emailDelivery */
  gmailSmtp?: boolean;
};

export async function pingBackend(): Promise<boolean> {
  const h = await getBackendHealth();
  return h.ok;
}

export async function getBackendHealth(): Promise<BackendHealth> {
  try {
    const base = await resolveApiBase();
    const res = await fetchWithTimeout(`${base}/api/health`, { method: 'GET' }, PORT_PROBE_MS);
    if (!res.ok) return { ok: false };
    const data = (await res.json()) as {
      version?: string;
      api?: string;
      mongoConfigured?: boolean;
      mongoConnected?: boolean;
      emailDelivery?: boolean;
      mongo?: boolean;
      gmailSmtp?: boolean;
    };
    const ok = data.version === '2.0.0' || data.api === 'full';
    const mongoConnected = data.mongoConnected ?? data.mongo;
    const emailDelivery = data.emailDelivery ?? data.gmailSmtp;
    return {
      ok,
      mongoConfigured: data.mongoConfigured,
      mongoConnected,
      emailDelivery,
      mongo: mongoConnected,
      gmailSmtp: emailDelivery,
    };
  } catch {
    return { ok: false };
  }
}

export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
export type FitnessTypePreference = 'cardio' | 'muscular' | 'auto';

export interface RecommendRequest {
  sex: 'Male' | 'Female';
  age: number;
  height: number;
  weight: number;
  goal: 'lose' | 'gain' | 'maintain';
  hypertension: 'Yes' | 'No';
  diabetes: 'Yes' | 'No';
  activityLevel: ActivityLevel;
  fitnessTypePreference?: FitnessTypePreference;
  targetWeight?: number;
}

export interface WorkoutExercise {
  id: number;
  name: string;
  sets: string;
  reps: string;
  level: string;
  muscles: string;
  done: boolean;
  imageUrl?: string | null;
  thumbnailUrl?: string | null;
  videoUrl?: string | null;
  youtubeUrl?: string | null;
  youtubeVideoId?: string | null;
  instructions?: string[];
  targetMuscles?: string;
  equipment?: string;
  difficulty?: string;
  mediaSource?: string;
  matchedName?: string | null;
  wgerId?: number | null;
}

export interface RecommendResponse {
  matchQuality: string;
  profile: Record<string, unknown>;
  health: {
    bmr: number;
    tdee: number;
    calorieTarget: number;
    daysToGoal: number;
    targetWeight: number;
  };
  workout: {
    title: string;
    subtitle: string;
    durationMin: number;
    caloriesBurn: number;
    difficulty: string;
    exercises: WorkoutExercise[];
    equipment: string;
    rawExercises: string;
    dayIndex?: number;
    dayName?: string;
    theme?: string;
  };
  workoutWeek?: WorkoutWeek;
  diet: {
    plan: string;
    recommendation: string;
  };
  weightProjection: { week: number; weight: number; pct: number }[];
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  profile?: Record<string, unknown> | null;
  plan?: RecommendResponse | null;
}

export interface ProgressEntry {
  id: string;
  userId: string;
  type?: 'weight' | 'workout';
  weight: number;
  bodyFat: number | null;
  note: string;
  date: string;
  workoutTitle?: string | null;
  exercisesCompleted?: number | null;
  exercisesTotal?: number | null;
  durationMin?: number | null;
  caloriesBurn?: number | null;
}

export interface ProgressSummary {
  totalEntries: number;
  latestWeight: number | null;
  changeKg: number;
  workoutsCompleted?: number;
  entries: ProgressEntry[];
}

export interface DietFoodItem {
  food: string;
  name?: string;
  kcal: number;
  calories?: number;
  protein: number;
  carbs: number;
  fat: number;
  fats?: number;
  imageUrl?: string | null;
  youtubeUrl?: string | null;
  youtubeSearchUrl?: string | null;
  instructions?: string[];
  source?: 'themealdb' | 'fallback' | string;
  enrichmentSource?: string;
  recipeSteps?: string[];
  recipeVideoUrl?: string | null;
  recipeWatchUrl?: string | null;
  recipeEmbedUrl?: string | null;
  mealArea?: string | null;
  mealCategory?: string | null;
  matchedDish?: string | null;
  matchType?: 'exact' | 'keyword' | null;
  countryCode?: string;
  countryName?: string;
  mediaMatched?: boolean;
  imageFallback?: boolean;
}

export interface DietMeal {
  name: string;
  items: DietFoodItem[];
}

export interface DietDay {
  day: number;
  dayName: string;
  theme?: string;
  meals: DietMeal[];
  totalKcal?: number;
}

export interface GeneratedDiet {
  days?: DietDay[];
  meals?: DietMeal[];
  totalKcal: number;
  advice: string;
  source?: string;
}

export interface WorkoutDay {
  day: number;
  dayName: string;
  theme: string;
  dietTheme?: string;
  subtitle: string;
  durationMin: number;
  caloriesBurn: number;
  difficulty: string;
  exercises: WorkoutExercise[];
  equipment: string;
  rawExercises?: string;
}

export interface WorkoutWeek {
  title: string;
  subtitle: string;
  days: WorkoutDay[];
}

export interface NotificationPrefs {
  workout: boolean;
  meal: boolean;
  progress: boolean;
  ai: boolean;
  morningTime?: string;
  eveningTime?: string;
}

async function apiFetch<T>(path: string, options: RequestInit = {}, timeoutMs = FETCH_TIMEOUT_MS): Promise<T> {
  const base = await resolveApiBase();
  let res: Response;
  try {
    res = await fetchWithTimeout(
      `${base}${path}`,
      {
        ...options,
        headers: { ...authHeaders(), ...(options.headers as Record<string, string>) },
      },
      timeoutMs,
    );
  } catch (e) {
    const aborted = (e as Error)?.name === 'AbortError';
    throw new Error(
      aborted
        ? `Request timed out. Is the backend running? cd backend && npm run restart`
        : `Cannot reach NutriFlex server at ${base}. Start backend: cd backend && npm run restart`,
    );
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error || `API error ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function fetchWorkoutRecommendation(body: RecommendRequest): Promise<RecommendResponse> {
  const { enrichWorkoutPlan } = await import('./exerciseMedia');
  const plan = await apiFetch<RecommendResponse>(
    '/api/workout/recommend',
    {
      method: 'POST',
      body: JSON.stringify(body),
    },
    90000,
  );
  return enrichWorkoutPlan(plan);
}

export async function enrichWorkoutPlanApi(plan: RecommendResponse): Promise<RecommendResponse> {
  const { enrichWorkoutPlan } = await import('./exerciseMedia');
  try {
    const enriched = await apiFetch<RecommendResponse>(
      '/api/workout/enrich-plan',
      {
        method: 'POST',
        body: JSON.stringify({ plan }),
      },
      90000,
    );
    return enrichWorkoutPlan(enriched);
  } catch {
    return enrichWorkoutPlan(plan);
  }
}

export async function checkApiHealth(): Promise<boolean> {
  try {
    const base = await resolveApiBase();
    const res = await fetch(`${base}/api/health`, { method: 'GET' });
    return res.ok;
  } catch {
    return false;
  }
}

type V1Response<T> = { success: boolean; message: string; data: T; error?: string };

async function apiFetchV1<T>(path: string, options: RequestInit = {}): Promise<{ message: string } & T> {
  const raw = await apiFetch<V1Response<T>>(path, options);
  if (!raw.success) throw new Error(raw.error || 'Request failed');
  return { message: raw.message, ...raw.data };
}

export type AuthChallenge = {
  message: string;
  email: string;
  expiresIn?: number;
  emailConfigured?: boolean;
  devCode?: string;
  deliveryNote?: string;
};

export type OtpAction = 'signup' | 'login';

export async function sendOtp(
  action: OtpAction,
  email: string,
  password: string,
  name?: string,
) {
  return apiFetchV1<AuthChallenge>('/api/v1/auth/send-otp', {
    method: 'POST',
    body: JSON.stringify({ action, email, password, name }),
  });
}

export async function verifyOtp(action: OtpAction, email: string, otp: string) {
  const data = await apiFetchV1<{ token: string; user: AuthUser }>('/api/v1/auth/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ action, email, otp }),
  });
  await setToken(data.token);
  return data;
}

export async function resendOtp(
  action: OtpAction,
  email: string,
  password: string,
  name?: string,
) {
  return apiFetchV1<AuthChallenge & { resent?: boolean }>('/api/v1/auth/resend-otp', {
    method: 'POST',
    body: JSON.stringify({ action, email, password, name }),
  });
}

export async function registerAccount(name: string, email: string, password: string) {
  const data = await apiFetch<{
    token?: string;
    user?: AuthUser;
    message?: string;
    error?: string;
    success?: boolean;
  }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
  });

  if (data.error || data.success === false || !data.token || !data.user) {
    throw new Error(data.error || 'Registration failed');
  }

  await setToken(data.token);
  return { token: data.token, user: data.user, message: data.message };
}

/** @deprecated Register uses direct account creation — no OTP */
export async function requestRegister(name: string, email: string, password: string) {
  return registerAccount(name, email, password);
}

/** @deprecated Register uses direct account creation — no OTP */
export async function verifyRegister(_email: string, _code: string) {
  throw new Error('Registration no longer requires a verification code');
}

export async function requestLogin(email: string, password: string) {
  return sendOtp('login', email, password);
}

export async function verifyLogin(email: string, code: string) {
  return verifyOtp('login', email, code);
}

export async function logout() {
  try {
    await apiFetch('/api/auth/logout', { method: 'POST' });
  } catch {
    /* ignore */
  }
  await setToken(null);
}

export async function requestPasswordReset(email: string) {
  return apiFetchV1<AuthChallenge>('/api/v1/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function verifyPasswordReset(email: string, otp: string, newPassword: string) {
  const data = await apiFetchV1<{ token: string; user: AuthUser }>('/api/v1/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ email, otp, newPassword }),
  });
  await setToken(data.token);
  return data;
}

export async function resendPasswordReset(email: string) {
  return apiFetchV1<AuthChallenge & { resent?: boolean }>('/api/v1/auth/resend-reset', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

/** @deprecated Use requestPasswordReset */
export async function forgotPassword(email: string) {
  const res = await requestPasswordReset(email);
  return { message: res.message };
}

export async function changePassword(currentPassword: string, newPassword: string) {
  return apiFetch<{ message: string }>('/api/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export async function getProfile() {
  return apiFetch<{
    id: string;
    name: string;
    email: string;
    profile: Record<string, unknown> | null;
    plan: RecommendResponse | null;
    aiDiet?: GeneratedDiet | null;
    aiDietMeta?: {
      source?: string;
      goal?: string;
      calorieTarget?: number;
      countryName?: string;
      cacheKey?: string;
      savedAt?: string;
      mealCount?: number;
    } | null;
    subscription: { active: boolean; plan: string };
  }>('/api/user/profile');
}

export async function updateProfile(body: {
  name?: string;
  profile?: Record<string, unknown>;
  plan?: RecommendResponse | null;
  aiDiet?: GeneratedDiet | null;
  aiDietMeta?: Record<string, unknown> | null;
}) {
  return apiFetch<{ name: string; email: string; profile: Record<string, unknown> | null; plan: RecommendResponse | null }>(
    '/api/user/profile',
    { method: 'PUT', body: JSON.stringify(body) },
  );
}

export async function saveProgressEntry(weight: number, bodyFat?: number, note?: string) {
  return apiFetch<{ entry: ProgressEntry }>('/api/progress/entry', {
    method: 'POST',
    body: JSON.stringify({ weight, bodyFat, note, type: 'weight' }),
  });
}

export async function saveWorkoutComplete(payload: {
  weight: number;
  workoutTitle: string;
  exercisesCompleted: number;
  exercisesTotal: number;
  durationMin: number;
  caloriesBurn: number;
  exerciseNames: string[];
}) {
  const note = `Workout: ${payload.workoutTitle} — ${payload.exercisesCompleted}/${payload.exercisesTotal} exercises (${payload.exerciseNames.join(', ')})`;
  return apiFetch<{ entry: ProgressEntry }>('/api/progress/entry', {
    method: 'POST',
    body: JSON.stringify({
      type: 'workout',
      weight: payload.weight,
      note,
      workoutTitle: payload.workoutTitle,
      exercisesCompleted: payload.exercisesCompleted,
      exercisesTotal: payload.exercisesTotal,
      durationMin: payload.durationMin,
      caloriesBurn: payload.caloriesBurn,
    }),
  });
}

export async function getProgressSummary() {
  return apiFetch<ProgressSummary>('/api/progress/summary');
}

export async function generateDiet(
  refresh = false,
  profile?: Record<string, unknown>,
) {
  return apiFetch<{
    diet: GeneratedDiet;
    source: string;
    cached?: boolean;
    calorieTarget?: number;
    goal?: string;
  }>(
    '/api/diet/generate',
    {
      method: 'POST',
      body: JSON.stringify({ refresh, profile }),
    },
    90000,
  );
}

export async function sendChatMessage(message: string) {
  return apiFetch<{ reply: string; source: string }>('/api/chat/message', {
    method: 'POST',
    body: JSON.stringify({ message }),
  });
}

export async function getChatHistory() {
  return apiFetch<{ messages: { role: string; content: string }[] }>('/api/chat/history');
}

export async function getNotificationPrefs() {
  return apiFetch<{ prefs: NotificationPrefs }>('/api/notifications/prefs');
}

export async function updateNotificationPrefs(prefs: Partial<NotificationPrefs>) {
  return apiFetch<{ prefs: NotificationPrefs }>('/api/notifications/prefs', {
    method: 'PUT',
    body: JSON.stringify(prefs),
  });
}

export async function registerPushToken(body: {
  token: string;
  platform: string;
  provider: 'fcm' | 'expo';
}) {
  return apiFetch<{ ok: boolean; count: number; fcmConfigured: boolean }>(
    '/api/notifications/register-token',
    { method: 'POST', body: JSON.stringify(body) },
  );
}

export async function sendTestCloudPush() {
  return apiFetch<{ ok: boolean; sent: number; fcmConfigured: boolean }>(
    '/api/notifications/test-push',
    { method: 'POST', body: JSON.stringify({}) },
  );
}

export async function getNotificationPushStatus() {
  return apiFetch<{
    fcmConfigured: boolean;
    tokensRegistered: number;
    tokens: { platform: string; provider: string; updatedAt: string }[];
  }>('/api/notifications/status');
}

export async function getSubscriptionStatus() {
  return apiFetch<{ subscription: { active: boolean; plan: string; planName?: string } }>(
    '/api/subscription/status',
  );
}

export async function processPayment(planId: string, phone: string) {
  return apiFetch<{ success: boolean; transactionId: string; message: string }>('/api/subscription/payment', {
    method: 'POST',
    body: JSON.stringify({ planId, phone, method: 'jazzcash' }),
  });
}
