import OpenAI from 'openai';
import { enrichDietPlan } from './mealEnrichmentService.js';
import { getVerifiedDishPromptBlock } from './verifiedDishService.js';
import { buildChatSystemPrompt } from './chatContextService.js';

export const AI_DIET_SERVICE_UNAVAILABLE = 'AI_DIET_SERVICE_UNAVAILABLE';
const AI_DIET_SOURCES = new Set(['groq-ai', 'openai']);

let client = null;
const dietCache = new Map();
const DIET_CACHE_TTL_MS = 30 * 60 * 1000;

function isValidOpenAIKey() {
  const key = process.env.OPENAI_API_KEY?.trim();
  return key && key.startsWith('sk-') && key !== 'sk-your-key';
}

function isValidGroqKey() {
  const key = process.env.GROQ_API_KEY?.trim();
  return key && key.startsWith('gsk_');
}

function getClient() {
  if (!isValidOpenAIKey()) return null;
  if (!client) client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY.trim() });
  return client;
}

export function openaiConfigured() {
  return isValidOpenAIKey();
}

export function aiDietConfigured() {
  return isValidOpenAIKey() || isValidGroqKey();
}

export function getDietProviderLabel() {
  return getDietProvider();
}

/** groq = only Groq (no OpenAI calls). openai = only OpenAI. auto = Groq first if GROQ key exists */
function getDietProvider() {
  const pref = (process.env.AI_DIET_PROVIDER || 'auto').trim().toLowerCase();
  if (pref === 'groq') return 'groq';
  if (pref === 'openai') return 'openai';
  if (isValidGroqKey()) return 'groq';
  if (isValidOpenAIKey()) return 'openai';
  return 'none';
}

function goalLabel(goal) {
  if (goal === 'lose') return 'weight loss (calorie deficit, higher protein)';
  if (goal === 'gain') return 'muscle gain (calorie surplus, high protein)';
  return 'maintain weight (balanced macros)';
}

function dietServiceUnavailable(detail = '') {
  const err = new Error(AI_DIET_SERVICE_UNAVAILABLE);
  err.code = AI_DIET_SERVICE_UNAVAILABLE;
  if (detail) err.detail = detail;
  throw err;
}

function dietPrompt(profile, varietyToken = '', options = {}) {
  const kcal = profile.calorieTarget || 2200;
  const label = profile.fitnessGoalLabel || goalLabel(profile.fitnessGoal);
  const goal = profile.fitnessGoal || 'maintain';
  const budget = profile.dietBudget || 'medium';
  const budgetGuide =
    budget === 'low'
      ? 'LOW budget — economical local ingredients, street-food style, lentils/rice/eggs, avoid premium cuts.'
      : budget === 'high'
        ? 'HIGH budget — premium proteins, restaurant-quality dishes, varied ingredients.'
        : 'MEDIUM budget — balanced home-cooked meals, moderate cost.';
  const sampleMeals = JSON.stringify([
    {
      name: 'Breakfast',
      items: [
        {
          food: `authentic ${profile.countryName} breakfast dish`,
          kcal: 0,
          protein: 0,
          carbs: 0,
          fat: 0,
          recipeSteps: ['step1', 'step2', 'step3'],
        },
      ],
    },
    { name: 'Lunch', items: [{ food: `authentic ${profile.countryName} lunch dish`, kcal: 0, protein: 0, carbs: 0, fat: 0, recipeSteps: ['step1', 'step2', 'step3'] }] },
    { name: 'Dinner', items: [{ food: `authentic ${profile.countryName} dinner dish`, kcal: 0, protein: 0, carbs: 0, fat: 0, recipeSteps: ['step1', 'step2', 'step3'] }] },
    { name: 'Snack', items: [{ food: `authentic ${profile.countryName} snack`, kcal: 0, protein: 0, carbs: 0, fat: 0, recipeSteps: ['step1', 'step2', 'step3'] }] },
  ]);
  const verifiedMenu = getVerifiedDishPromptBlock(profile);
  const workoutLines = (options.workoutWeek?.days || [])
    .map((d, i) => `Day ${i + 1} (${d.dayName}): workout "${d.theme}" burns ~${d.caloriesBurn || 0} kcal`)
    .join('\n');
  const workoutBlock = workoutLines
    ? `User's ACTUAL workout week (align diet macros/calories per day):\n${workoutLines}`
    : 'Workout week themes: Mon strength, Tue cardio, Wed recovery, Thu intervals, Fri strength, Sat active, Sun light.';
  return `You are a clinical nutritionist. Create a customized 7-DAY (Monday–Sunday) meal plan from the user's FULL metrics below.
User: ${profile.name || 'User'}, ${profile.sex}, age ${profile.age}, ${profile.weightKg}kg, ${profile.heightCm}cm, BMI ${profile.bmi} (${profile.bmiLevel || 'Normal'}).
Target weight: ${profile.targetWeightKg}kg. Primary goal: ${label} (${goal}).
Activity level: ${profile.activityLevel || 'moderate'}. Workout preference: ${profile.fitnessTypePreference || 'auto'}.
Diet budget: ${budget.toUpperCase()}. ${budgetGuide}
Health: hypertension ${profile.hypertension}, diabetes ${profile.diabetes}.
BMR ${profile.bmr} kcal, TDEE ${profile.tdee} kcal. Daily calorie target: ${kcal} kcal EACH day (derived from user metrics — do NOT use a generic number).
Country: ${profile.countryName || 'Unknown'} (${profile.countryCode || ''}) — EVERY meal must be authentic ${profile.countryName} cuisine only.
Cuisine guide: ${profile.cuisineGuide || 'Balanced local traditional foods'}.
VERIFIED DISH LIBRARY — you MUST use ONLY these exact dish names (copy spelling exactly, one per meal item):
${verifiedMenu}
Do NOT invent, paraphrase, or combine dish names. Pick from the list above for each meal slot and country budget (${budget}).
Each day must use DIFFERENT dishes from the library (no repeating the same breakfast all week).
${workoutBlock}

Sample meal structure (vary dishes daily, keep meal slots Breakfast/Lunch/Dinner/Snack):
${sampleMeals}

Each food item needs recipeSteps: 3-4 short cooking steps in English.
Return ONLY valid JSON:
{"days":[{"day":1,"dayName":"Monday","theme":"short theme","meals":[{"name":"Breakfast","items":[{"food":"local dish name","kcal":0,"protein":0,"carbs":0,"fat":0,"recipeSteps":["step1","step2","step3"]}]}],"totalKcal":${kcal}}, ... 7 days],"totalKcal":${kcal},"advice":"weekly summary for ${label}"}${varietyToken ? ` Variation: ${varietyToken}` : ''}`;
}

/** Drop cached diets when profile/goal changes */
export function clearDietCacheForUser(userId) {
  for (const key of [...dietCache.keys()]) {
    if (key.startsWith(`${userId}-`)) dietCache.delete(key);
  }
}

export function clearDietCacheKey(key) {
  dietCache.delete(key);
}

function parseDietJson(content) {
  const parsed = JSON.parse(content);
  return normalizeDietShape(parsed);
}

const WEEK_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function normalizeFoodItem(item) {
  if (!item || typeof item !== 'object') return null;
  const food = String(item.food || item.name || item.dish || item.title || '').trim();
  if (!food) return null;
  return {
    food,
    kcal: Number(item.kcal ?? item.calories ?? 0),
    protein: Number(item.protein ?? 0),
    carbs: Number(item.carbs ?? 0),
    fat: Number(item.fat ?? 0),
    recipeSteps: Array.isArray(item.recipeSteps) ? item.recipeSteps.filter(Boolean) : [],
  };
}

function normalizeMeals(meals) {
  if (!Array.isArray(meals)) return [];
  return meals.map((meal) => ({
    name: String(meal?.name || meal?.type || 'Meal'),
    items: (meal?.items || []).map(normalizeFoodItem).filter(Boolean),
  }));
}

function normalizeDietShape(parsed) {
  if (parsed.days?.length) {
    const days = parsed.days.slice(0, 7).map((d, i) => ({
      day: d.day ?? i + 1,
      dayName: d.dayName || WEEK_DAYS[i],
      theme: d.theme || `Day ${i + 1}`,
      meals: normalizeMeals(d.meals),
      totalKcal: d.totalKcal || parsed.totalKcal,
    }));
    while (days.length < 7) {
      const src = days[days.length % Math.max(1, days.length)];
      days.push({
        ...src,
        day: days.length + 1,
        dayName: WEEK_DAYS[days.length],
        theme: `${src.theme} (alt)`,
      });
    }
    return {
      days,
      totalKcal: parsed.totalKcal,
      advice: parsed.advice || '',
    };
  }
  if (parsed.meals?.length) {
    const normalizedMeals = normalizeMeals(parsed.meals);
    const days = WEEK_DAYS.map(
      (dayName, i) => ({
        day: i + 1,
        dayName,
        theme: `Day ${i + 1}`,
        meals: normalizedMeals,
        totalKcal: parsed.totalKcal,
      }),
    );
    return { days, totalKcal: parsed.totalKcal, advice: parsed.advice || '' };
  }
  throw new Error('Invalid diet JSON from AI');
}

function isQuotaError(e) {
  const msg = e?.message || String(e);
  return msg.includes('429') || msg.includes('quota') || msg.includes('insufficient_quota');
}

async function callOpenAI(prompt, retries = 2) {
  const openai = getClient();
  if (!openai) return null;
  const model = process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini';
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await openai.chat.completions.create({
        model,
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
        max_tokens: 3500,
        temperature: 0.85,
      });
      return parseDietJson(res.choices[0].message.content);
    } catch (e) {
      if (isQuotaError(e) && attempt < retries) {
        await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
        continue;
      }
      throw e;
    }
  }
  return null;
}

function groqDietModels() {
  const preferred = process.env.GROQ_MODEL?.trim();
  return [...new Set([preferred, 'llama-3.1-8b-instant', 'llama-3.3-70b-versatile'].filter(Boolean))];
}

/** Free-tier Groq — rotates models on 429 (each model has separate rate limits). */
async function callGroq(prompt) {
  const key = process.env.GROQ_API_KEY?.trim();
  if (!key) return null;

  const models = groqDietModels();
  let lastError = null;

  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          messages: [
            {
              role: 'system',
              content:
                'You output JSON meal plans using ONLY exact dish names from the verified library in the user prompt. Never invent new dish names. Honor goal, budget, and local cuisine.',
            },
            { role: 'user', content: prompt },
          ],
          response_format: { type: 'json_object' },
          max_tokens: 3200,
          temperature: 0.9,
        }),
      });

      if (res.status === 429) {
        lastError = new Error(`Groq 429 (${model})`);
        await sleep(attempt === 0 ? 800 : 1500);
        continue;
      }

      if (!res.ok) {
        const err = await res.text();
        lastError = new Error(`Groq ${res.status}: ${err.slice(0, 200)}`);
        break;
      }

      const data = await res.json();
      if (model !== models[0]) {
        console.log(`Groq diet succeeded on fallback model: ${model}`);
      }
      return parseDietJson(data.choices[0].message.content);
    }
  }

  throw lastError || new Error('Groq diet failed');
}

function getCached(key) {
  const hit = dietCache.get(key);
  if (!hit) return null;
  if (Date.now() - hit.at > DIET_CACHE_TTL_MS) {
    dietCache.delete(key);
    return null;
  }
  if (!AI_DIET_SOURCES.has(hit.diet?.source)) {
    dietCache.delete(key);
    return null;
  }
  return hit.diet;
}

function setCache(key, diet) {
  dietCache.set(key, { at: Date.now(), diet });
}

async function finalizeDiet(parsed, source, profile) {
  let diet = {
    ...parsed,
    source,
    advice: (parsed.advice || `Personalized 7-day ${profile.countryName || ''} meal plan.`).trim(),
  };
  return enrichDietPlan(diet, profile);
}

async function generateWithGroq(prompt, ck, profile) {
  const parsed = await callGroq(prompt);
  if (!parsed) dietServiceUnavailable('Groq returned empty response');
  const diet = await finalizeDiet(parsed, 'groq-ai', profile);
  setCache(ck, diet);
  console.log('7-day diet generated via Groq AI');
  return diet;
}

async function generateWithOpenAI(prompt, ck, profile) {
  const parsed = await callOpenAI(prompt);
  if (!parsed) dietServiceUnavailable('OpenAI returned empty response');
  const diet = await finalizeDiet(parsed, 'openai', profile);
  setCache(ck, diet);
  console.log('7-day diet generated via OpenAI (ChatGPT)');
  return diet;
}

export async function generateDietPlan(profile, cacheKey = '', skipCache = false, options = {}) {
  if (!aiDietConfigured()) {
    dietServiceUnavailable('No Groq or OpenAI API key configured');
  }

  const varietyToken = skipCache ? String(Date.now()) : '';
  const prompt = dietPrompt(profile, varietyToken, options);
  const ck = cacheKey || JSON.stringify(profile);

  if (!skipCache) {
    const cached = getCached(ck);
    if (cached) {
      const out = await enrichDietPlan(cached, profile);
      return { ...out, source: cached.source, cached: true };
    }
  }

  const provider = getDietProvider();

  if (provider === 'groq') {
    if (!isValidGroqKey()) {
      dietServiceUnavailable('GROQ_API_KEY missing or invalid');
    }
    try {
      const diet = await generateWithGroq(prompt, ck, profile);
      console.log(
        `Diet goal=${profile.fitnessGoal} kcal=${profile.calorieTarget} days=${diet.days?.length} day1=${diet.days?.[0]?.meals?.[0]?.items?.[0]?.food?.slice(0, 40)}`,
      );
      return diet;
    } catch (e) {
      console.error('Groq diet error:', e.message?.slice(0, 200));
      dietServiceUnavailable(e.message?.slice(0, 200));
    }
  }

  if (provider === 'openai') {
    if (!isValidOpenAIKey()) {
      dietServiceUnavailable('OPENAI_API_KEY missing');
    }
    try {
      return await generateWithOpenAI(prompt, ck, profile);
    } catch (e) {
      console.error('OpenAI diet error:', e.message?.slice(0, 200));
      if (isQuotaError(e)) {
        dietServiceUnavailable('OpenAI quota or rate limit exceeded');
      }
      dietServiceUnavailable(e.message?.slice(0, 200));
    }
  }

  dietServiceUnavailable('AI diet provider not configured');
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function groqChatModels() {
  const preferred = process.env.GROQ_CHAT_MODEL?.trim();
  const dietModel = process.env.GROQ_MODEL?.trim();
  return [...new Set([preferred, 'llama-3.1-8b-instant', 'llama-3.3-70b-versatile', dietModel].filter(Boolean))];
}

export async function chatReply(userId, message, context, history = []) {
  const system = buildChatSystemPrompt(context);
  const useGroqFirst = getDietProvider() === 'groq';

  if (useGroqFirst && isValidGroqKey()) {
    try {
      const reply = await callGroqChat(system, message, history);
      return { reply, source: 'groq' };
    } catch (e) {
      const is429 = String(e.message).includes('429');
      console.warn(is429 ? 'Groq chat rate-limited — using plan-aware fallback' : `Groq chat error: ${e.message}`);
    }
  }

  const openai = getClient();
  if (openai && !useGroqFirst) {
    try {
      const res = await openai.chat.completions.create({
        model: process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini',
        messages: [
          { role: 'system', content: system },
          ...history.slice(-4),
          { role: 'user', content: message },
        ],
        max_tokens: 700,
      });
      return { reply: res.choices[0].message.content, source: 'openai' };
    } catch (e) {
      if (isQuotaError(e) && isValidGroqKey()) {
        try {
          const reply = await callGroqChat(system, message, history);
          return { reply, source: 'groq' };
        } catch {
          /* fall through */
        }
      }
    }
  } else if (isValidGroqKey()) {
    try {
      const reply = await callGroqChat(system, message, history);
      return { reply, source: 'groq' };
    } catch {
      /* fall through */
    }
  }

  return { reply: fallbackChat(message, context), source: 'fallback' };
}

async function callGroqChat(system, message, history) {
  const key = process.env.GROQ_API_KEY?.trim();
  const models = groqChatModels();
  let lastError = null;

  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: system },
            ...history.slice(-4).map((m) => ({ role: m.role, content: m.content })),
            { role: 'user', content: message },
          ],
          max_tokens: 700,
          temperature: 0.6,
        }),
      });

      if (res.status === 429) {
        lastError = new Error(`Groq chat 429 (${model})`);
        await sleep(attempt === 0 ? 1200 : 2500);
        continue;
      }

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        lastError = new Error(`Groq chat ${res.status}: ${err.error?.message || res.statusText}`);
        break;
      }

      const data = await res.json();
      return data.choices[0].message.content;
    }
  }

  throw lastError || new Error('Groq chat failed');
}

function fallbackChat(message, context) {
  const lower = message.toLowerCase();
  const country = context.countryName || 'your country';
  const todayMeals = context.todayMeals;
  const todayWorkout = context.todayWorkout;
  const dishes = (context.dishCatalog || []).slice(0, 5).join(', ') || 'local traditional dishes';

  if (
    lower.includes('breakfast') ||
    lower.includes("don't like") ||
    lower.includes('dont like') ||
    lower.includes('dislike') ||
    lower.includes('swap') ||
    lower.includes('replace')
  ) {
    const breakfast =
      todayMeals?.meals?.find((m) => /breakfast/i.test(m.name))?.items?.[0]?.food ||
      'your planned breakfast';
    return `I see you're not enjoying "${breakfast}" (${country} plan). Try swapping for another ${country} option with similar calories — e.g. ${dishes}. Keep protein high and match ~${context.calorieTarget || 2000} kcal/day for your ${context.fitnessGoal || 'maintain'} goal. Add GROQ_API_KEY for full AI meal swaps from your exact plan.`;
  }

  if (lower.includes('meal') || lower.includes('diet') || lower.includes('food') || lower.includes('lunch') || lower.includes('dinner')) {
    const mealList =
      todayMeals?.meals
        ?.map((m) => `${m.name}: ${m.items?.map((i) => i.food).join(', ')}`)
        .join(' · ') || 'See Food diary for your 7-day plan';
    return `Your ${country} meal plan today (${context.today}): ${mealList}. Cuisine guide: ${(context.cuisineGuide || '').slice(0, 120)}… Add GROQ_API_KEY for personalized swaps.`;
  }

  if (lower.includes('exercise') || lower.includes('workout') || lower.includes('form') || lower.includes('squat') || lower.includes('push')) {
    const ex = todayWorkout?.exercises?.[0];
    if (ex) {
      const steps = (ex.instructions || []).slice(0, 3).join(' · ') || 'Control the movement and breathe steadily';
      return `Today's ${context.today} workout (${todayWorkout.theme}): ${ex.name} — ${ex.sets} × ${ex.reps}. Form: ${steps}. Add GROQ_API_KEY for full coaching on every exercise in your plan.`;
    }
    return `Your ML workout plan covers strength and cardio across the week. Complete exercises in the Exercise log with video demos. Add GROQ_API_KEY for live form coaching.`;
  }

  return `NutriFlex coach (${country}, ${context.fitnessGoal || 'maintain'} goal, ~${context.calorieTarget || 2000} kcal/day). Ask about meals, workouts, or swaps — add GROQ_API_KEY in backend/.env for full AI answers.`;
}
