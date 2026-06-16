import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { authHeaders, getToken, setToken } from './authStorage';
import {
  markBackendProbed,
  setBackendOnline,
  shouldProbeBackend,
  warnBackendOnce,
} from './backendConnectivity';

const DEFAULT_PORT = 3001;
const PORT_CANDIDATES = [3001, 3002, 3003];
const FETCH_TIMEOUT_MS = 12000;
const PORT_PROBE_MS = 2500;

let resolvedBase: string | null = null;
let resolvePromise: Promise<string> | null = null;

function normalizeHost(raw?: string | null): string | null {
  if (!raw) return null;
  const host = String(raw).split(':')[0].trim();
  return host || null;
}

/** Ordered host candidates: Metro LAN IP, env override, emulator bridge, localhost fallbacks. */
function collectHostCandidates(): string[] {
  const seen = new Set<string>();
  const add = (raw?: string | null) => {
    const host = normalizeHost(raw);
    if (host && !seen.has(host)) seen.add(host);
  };

  if (Platform.OS === 'web') {
    add('localhost');
    add('127.0.0.1');
    return [...seen];
  }

  add(process.env.EXPO_PUBLIC_DEV_HOST?.trim());
  add(Constants.expoGoConfig?.debuggerHost);
  add(Constants.expoConfig?.hostUri?.split(':')[0]);
  add((Constants as { manifest?: { debuggerHost?: string } }).manifest?.debuggerHost);

  if (Platform.OS === 'android') add('10.0.2.2');
  add('localhost');
  add('127.0.0.1');

  return [...seen];
}

function getDevHost(): string {
  const hosts = collectHostCandidates();
  return hosts[0] ?? 'localhost';
}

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

export { AI_DIET_SERVICE_UNAVAILABLE } from '../utils/dietAi';

export function resetApiBase() {
  resolvedBase = null;
  resolvePromise = null;
}

async function probeBackendBase(force = false): Promise<string | null> {
  if (!force && resolvedBase) return resolvedBase;
  if (!force && !shouldProbeBackend() && resolvedBase) return resolvedBase;

  markBackendProbed();
  const hosts = collectHostCandidates();

  for (const host of hosts) {
    for (const port of PORT_CANDIDATES) {
      try {
        const url = `http://${host}:${port}/api/health`;
        const res = await fetchWithTimeout(url, { method: 'GET' }, PORT_PROBE_MS);
        if (!res.ok) continue;
        const data = (await res.json()) as { version?: string; api?: string };
        if (data.version !== '2.0.0' && data.api !== 'full') continue;
        const base = `http://${host}:${port}`;
        resolvedBase = base;
        setBackendOnline(true);
        if (port !== DEFAULT_PORT) {
          console.info(`[NutriFlex] Backend on port ${port} (auto-detected)`);
        }
        return base;
      } catch {
        /* try next host/port */
      }
    }
  }

  setBackendOnline(false);
  return null;
}

/** Finds backend across LAN IP, localhost, and alternate ports (3001–3003). */
export async function resolveApiBase(force = false): Promise<string> {
  if (!force && resolvedBase) return resolvedBase;
  if (!force && resolvePromise) return resolvePromise;

  resolvePromise = (async () => {
    const found = await probeBackendBase(force);
    resolvePromise = null;
    if (found) return found;
    return getApiBaseSync();
  })();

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

export interface WorkoutMlStructure {
  workoutType: string;
  intensity: string;
  split: string;
  daysPerWeek: string;
  focus: string;
  calorieBurnLevel: string;
}

export interface RecommendResponse {
  matchQuality: string;
  ml?: {
    model: string;
    confidence: number;
    structure: WorkoutMlStructure;
    fieldConfidence?: Record<string, number>;
  };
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
  type?: 'weight' | 'workout' | 'water';
  weight: number | null;
  bodyFat: number | null;
  note: string;
  date: string;
  glasses?: number | null;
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
  workoutsThisWeek?: number;
  waterToday?: number;
  entries: ProgressEntry[];
}

export interface DietFoodItem {
  food: string;
  name?: string;
  itemId?: string;
  kcal: number;
  calories?: number;
  protein: number;
  carbs: number;
  fat: number;
  fats?: number;
  done?: boolean;
  eatenAt?: string;
  imageUrl?: string | null;
  videoUrl?: string | null;
  youtubeUrl?: string | null;
  youtubeSearchUrl?: string | null;
  instructions?: string[];
  source?: 'themealdb' | 'ai-generated' | 'fallback' | string;
  enrichmentSource?: string;
  recipeSteps?: string[];
  recipeVideoUrl?: string | null;
  recipeWatchUrl?: string | null;
  recipeEmbedUrl?: string | null;
  mealArea?: string | null;
  mealCategory?: string | null;
  matchedDish?: string | null;
  matchType?: 'exact' | 'alias' | 'country' | 'high_confidence' | 'keyword' | 'none' | null;
  countryCode?: string;
  countryName?: string;
  mediaMatched?: boolean;
  mediaMissing?: boolean;
  verified?: boolean;
  verifiedDishId?: string | null;
  canonicalName?: string | null;
  youtubeVideoId?: string | null;
  imageFallback?: boolean;
  enrichmentVersion?: number;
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
  goal?: string;
  cached?: boolean;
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

async function apiFetchOnce<T>(
  base: string,
  path: string,
  options: RequestInit,
  timeoutMs: number,
): Promise<T> {
  const res = await fetchWithTimeout(
    `${base}${path}`,
    {
      ...options,
      headers: { ...authHeaders(), ...(options.headers as Record<string, string>) },
    },
    timeoutMs,
  );
  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as {
      error?: string;
      code?: string;
      friendlyMessage?: string;
      fixSuggestion?: string;
      failedStage?: string;
    };
    const error = new Error(
      errBody.friendlyMessage || errBody.error || `API error ${res.status}`,
    ) as Error & {
      code?: string;
      friendlyMessage?: string;
      fixSuggestion?: string;
      failedStage?: string;
      status?: number;
    };
    error.code = errBody.code || errBody.error;
    error.friendlyMessage = errBody.friendlyMessage;
    error.fixSuggestion = errBody.fixSuggestion;
    error.failedStage = errBody.failedStage;
    error.status = res.status;
    throw error;
  }
  setBackendOnline(true);
  return res.json() as Promise<T>;
}

async function apiFetch<T>(path: string, options: RequestInit = {}, timeoutMs = FETCH_TIMEOUT_MS): Promise<T> {
  let base = await resolveApiBase();
  try {
    return await apiFetchOnce<T>(base, path, options, timeoutMs);
  } catch (e) {
    if (!isNetworkError(e)) throw e;

    resetApiBase();
    const retriedBase = await resolveApiBase(true);
    if (retriedBase !== base) {
      try {
        return await apiFetchOnce<T>(retriedBase, path, options, timeoutMs);
      } catch (retryErr) {
        if (!isNetworkError(retryErr)) throw retryErr;
        e = retryErr;
        base = retriedBase;
      }
    }

    setBackendOnline(false);
    const aborted = (e as Error)?.name === 'AbortError';
    const msg = aborted
      ? 'Server not responding. Please try again in a moment.'
      : `Unable to connect to NutriFlex. Check your internet connection.`;
    warnBackendOnce(`[NutriFlex] ${msg}`);
    const error = new Error(msg) as Error & { offline?: boolean };
    error.offline = true;
    throw error;
  }
}

export async function fetchWorkoutRecommendation(body: RecommendRequest): Promise<RecommendResponse> {
  const plan = await apiFetch<RecommendResponse>(
    '/api/workout/recommend',
    {
      method: 'POST',
      body: JSON.stringify(body),
    },
    90000,
  );
  return plan;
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

export async function requestRegister(name: string, email: string, password: string) {
  return sendOtp('signup', email, password, name);
}

export async function verifyRegister(email: string, code: string) {
  return verifyOtp('signup', email, code);
}

/** @deprecated Use requestRegister + verifyRegister (OTP flow) */
export async function registerAccount(name: string, email: string, password: string) {
  const challenge = await requestRegister(name, email, password);
  return { requiresVerification: true, ...challenge };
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

export interface SubscriptionInfo {
  active: boolean;
  isPremium?: boolean;
  plan: string;
  status?: string;
  planName?: string;
  amount?: number;
  currency?: string;
  paymentProvider?: string | null;
  transactionId?: string | null;
  purchaseDate?: string | null;
  expiresAt?: string | null;
}

export interface SubscriptionTransaction {
  id: string;
  plan: string;
  status: string;
  amount: number;
  currency: string;
  paymentProvider: string;
  transactionId: string;
  purchaseDate: string;
  stripeSessionId?: string | null;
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
    60000,
  );
}

export interface DailyState {
  date: string;
  waterIntake: number;
  mealDoneIds: string[];
  profile: Record<string, unknown> | null;
  plan: RecommendResponse | null;
  aiDiet: GeneratedDiet | null;
  aiDietMeta?: {
    source?: string;
    goal?: string;
    calorieTarget?: number;
    countryName?: string;
    cacheKey?: string;
  } | null;
  dayIndex: number;
}

export async function getDailyState() {
  return apiFetch<DailyState>('/api/user/daily-state');
}

export async function patchDailyState(body: {
  waterIntake?: number;
  mealDone?: { itemId: string; done: boolean };
  plan?: RecommendResponse | null;
  aiDiet?: GeneratedDiet | null;
}) {
  return apiFetch<DailyState>('/api/user/daily-state', {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

export async function saveProgressEntry(weight: number, bodyFat?: number, note?: string) {
  return apiFetch<{ entry: ProgressEntry }>('/api/progress/entry', {
    method: 'POST',
    body: JSON.stringify({ weight, bodyFat, note, type: 'weight' }),
  });
}

export async function saveWorkoutComplete(payload: {
  weight?: number;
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
      ...(payload.weight != null ? { weight: payload.weight } : {}),
      note,
      workoutTitle: payload.workoutTitle,
      exercisesCompleted: payload.exercisesCompleted,
      exercisesTotal: payload.exercisesTotal,
      durationMin: payload.durationMin,
      caloriesBurn: payload.caloriesBurn,
    }),
  });
}

export async function saveWaterProgress(glasses: number) {
  return apiFetch<{ entry: ProgressEntry }>('/api/progress/entry', {
    method: 'POST',
    body: JSON.stringify({ type: 'water', glasses }),
  });
}

export async function getProgressSummary() {
  return apiFetch<ProgressSummary>('/api/progress/summary');
}

export async function generateDiet(
  refresh = false,
  profile?: Record<string, unknown>,
  workoutWeek?: unknown,
) {
  type DietGenerateRaw = {
    diet?: GeneratedDiet;
    dietPlan?: GeneratedDiet;
    source?: string;
    cached?: boolean;
    calorieTarget?: number;
    goal?: string;
    validation?: { productionReady?: boolean };
  };

  const raw = await apiFetch<DietGenerateRaw>(
    '/api/diet/generate',
    {
      method: 'POST',
      body: JSON.stringify({ refresh, profile, workoutWeek }),
    },
    180000,
  );

  const diet = raw.diet ?? raw.dietPlan;
  const source = raw.source ?? diet?.source ?? '';
  const goal = raw.goal ?? diet?.goal;
  const calorieTarget = raw.calorieTarget ?? diet?.totalKcal;

  return {
    ...raw,
    diet,
    dietPlan: diet,
    source,
    goal,
    calorieTarget,
    cached: raw.cached ?? Boolean(diet?.cached),
  };
}

export async function sendChatMessage(message: string) {
  return apiFetch<{
    reply: string;
    source: string;
    premium?: boolean;
    chatUsage?: { used: number; limit: number | null };
    code?: string;
    limit?: number;
    used?: number;
  }>('/api/chat/message', {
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
  return apiFetch<{
    subscription: SubscriptionInfo;
    transactions: SubscriptionTransaction[];
    chatUsage: { used: number; limit: number | null };
    stripeConfigured?: boolean;
  }>('/api/subscription/status');
}

export async function getPremiumPlans() {
  return apiFetch<{
    plans: {
      free: { id: string; name: string; price: number; currency: string; features: string[] };
      premium: {
        id: string;
        name: string;
        price: number;
        currency: string;
        interval: string;
        days: number;
        features: string[];
      };
    };
    stripeConfigured: boolean;
  }>('/api/subscription/plans');
}

export async function createStripeCheckout(options?: {
  successUrl?: string;
  cancelUrl?: string;
}) {
  return apiFetch<{ url: string; sessionId: string }>('/api/subscription/checkout', {
    method: 'POST',
    body: JSON.stringify({
      successUrl: options?.successUrl,
      cancelUrl: options?.cancelUrl,
    }),
  });
}

export async function confirmStripeCheckout(sessionId: string) {
  return apiFetch<{
    success: boolean;
    message: string;
    subscription: SubscriptionInfo;
    transaction?: SubscriptionTransaction;
  }>('/api/subscription/confirm', {
    method: 'POST',
    body: JSON.stringify({ sessionId }),
  });
}

/** @deprecated Use createStripeCheckout + confirmStripeCheckout */
export async function processPayment(_planId: string, _phone: string) {
  throw new Error('Use Stripe checkout via createStripeCheckout()');
}
