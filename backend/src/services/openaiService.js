import OpenAI from 'openai';
import { buildGoalBasedDiet, buildGoalBasedWeekDiet } from './goalMealBuilder.js';
import { alignDietToCountry, enrichDietPlan, dietNeedsEnrichment } from './mealEnrichmentService.js';
import { getCountryDishCatalog } from './countryMealDb.js';
import { buildChatSystemPrompt } from './chatContextService.js';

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

function dietPrompt(profile, baseDiet, varietyToken = '') {
  const kcal = profile.calorieTarget || 2200;
  const label = profile.fitnessGoalLabel || goalLabel(profile.fitnessGoal);
  const goal = profile.fitnessGoal || 'maintain';
  const sampleDay = baseDiet.days?.[0] || { meals: baseDiet.meals };
  const baseJson = JSON.stringify(sampleDay.meals);
  const dishCatalog = getCountryDishCatalog(profile.countryCode, profile.countryName)
    .map((d) => d.name)
    .slice(0, 20)
    .join(', ');
  return `You are a clinical nutritionist. Create a customized 7-DAY (Monday–Sunday) meal plan from the user's FULL metrics below.
User: ${profile.name || 'User'}, ${profile.sex}, age ${profile.age}, ${profile.weightKg}kg, ${profile.heightCm}cm, BMI ${profile.bmi} (${profile.bmiLevel || 'Normal'}).
Target weight: ${profile.targetWeightKg}kg. Primary goal: ${label} (${goal}).
Activity level: ${profile.activityLevel || 'moderate'}. Workout preference: ${profile.fitnessTypePreference || 'auto'}.
Health: hypertension ${profile.hypertension}, diabetes ${profile.diabetes}.
BMR ${profile.bmr} kcal, TDEE ${profile.tdee} kcal. Daily calorie target: ${kcal} kcal EACH day.
Country: ${profile.countryName || 'Unknown'} (${profile.countryCode || ''}) — EVERY meal must be authentic ${profile.countryName} cuisine only.
Cuisine guide: ${profile.cuisineGuide || 'Balanced local traditional foods'}.
OFFICIAL ${profile.countryName} DISH NAMES (use ONLY these styles of real dish names in the "food" field — e.g. ${dishCatalog}):
Never use generic Western meals (no plain oatmeal, grilled chicken salad, salmon bowl) unless that country eats them daily.
Spell dish names in clear English suitable for recipe lookup (e.g. "Chicken Biryani", "Daal", "Chapati", "Fish Curry").
Each day must have DIFFERENT dishes (no repeating the same breakfast all week). Align higher carbs on training days and lighter meals on rest days.
Workout week themes: Mon strength, Tue cardio, Wed recovery, Thu intervals, Fri strength, Sat active, Sun light.

Sample meal structure (vary dishes daily, keep meal slots Breakfast/Lunch/Dinner/Snack):
${baseJson}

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

/** Free-tier compatible OpenAI API (use when OpenAI billing has no quota) */
async function callGroq(prompt) {
  const key = process.env.GROQ_API_KEY?.trim();
  if (!key) return null;
  const model = process.env.GROQ_MODEL?.trim() || 'llama-3.3-70b-versatile';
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
            'You output JSON meal plans using the user country cuisine. Never default to generic Western meals when a country is specified. Honor goal and local food culture.',
        },
        { role: 'user', content: prompt },
      ],
      response_format: { type: 'json_object' },
      max_tokens: 4000,
      temperature: 0.9,
    }),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Groq ${res.status}: ${err.slice(0, 200)}`);
  }
  const data = await res.json();
  return parseDietJson(data.choices[0].message.content);
}

function getCached(key) {
  const hit = dietCache.get(key);
  if (!hit) return null;
  if (Date.now() - hit.at > DIET_CACHE_TTL_MS) {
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
  diet = alignDietToCountry(diet, profile);
  return enrichDietPlan(diet, profile);
}

async function generateWithGroq(prompt, ck, profile) {
  const parsed = await callGroq(prompt);
  const diet = await finalizeDiet(parsed, 'groq-ai', profile);
  setCache(ck, diet);
  console.log('7-day diet generated via Groq AI');
  return diet;
}

async function generateWithOpenAI(prompt, ck, profile) {
  const parsed = await callOpenAI(prompt);
  const diet = await finalizeDiet(parsed, 'openai', profile);
  setCache(ck, diet);
  console.log('7-day diet generated via OpenAI (ChatGPT)');
  return diet;
}

export async function generateDietPlan(profile, _datasetDiet, cacheKey = '', skipCache = false) {
  const baseDiet = buildGoalBasedWeekDiet(profile);
  const varietyToken = skipCache ? String(Date.now()) : '';
  const prompt = dietPrompt(profile, baseDiet, varietyToken);
  const ck = cacheKey || JSON.stringify(profile);
  if (!skipCache) {
    const cached = getCached(ck);
    if (cached) {
      const aligned = alignDietToCountry(cached, profile);
      const out = dietNeedsEnrichment(aligned) ? await enrichDietPlan(aligned, profile) : aligned;
      return { ...out, source: cached.source, cached: true };
    }
  }

  const provider = getDietProvider();

  if (provider === 'groq') {
    if (!isValidGroqKey()) {
      const err = new Error(
        'GROQ_API_KEY missing or invalid (must start with gsk_). Get one at https://console.groq.com and add to backend/.env',
      );
      err.code = 'GROQ_NOT_CONFIGURED';
      throw err;
    }
    try {
      const diet = await generateWithGroq(prompt, ck, profile);
      console.log(
        `Diet goal=${profile.fitnessGoal} kcal=${profile.calorieTarget} days=${diet.days?.length} day1=${diet.days?.[0]?.meals?.[0]?.items?.[0]?.food?.slice(0, 40)}`,
      );
      return diet;
    } catch (e) {
      console.warn('Groq diet error, using country fallback template:', e.message?.slice(0, 120));
      const fallback = await enrichDietPlan(baseDiet, profile);
      const out = { ...fallback, source: 'country-fallback', cached: false };
      setCache(ck, out);
      return out;
    }
  }

  if (provider === 'openai') {
    if (!isValidOpenAIKey()) {
      throw new Error('OPENAI_API_KEY missing. Set it in backend/.env or use AI_DIET_PROVIDER=groq');
    }
    try {
      return await generateWithOpenAI(prompt, ck, profile);
    } catch (e) {
      if (isQuotaError(e) && isValidGroqKey()) {
        console.warn('OpenAI quota exceeded — switching to Groq for this request');
        return await generateWithGroq(prompt, ck, profile);
      }
      if (isQuotaError(e)) {
        const err = new Error(
          'OPENAI_QUOTA_EXCEEDED: Add billing at platform.openai.com OR set GROQ_API_KEY in backend/.env',
        );
        err.code = 'OPENAI_QUOTA_EXCEEDED';
        throw err;
      }
      throw e;
    }
  }

  return await fallbackDiet(_datasetDiet, profile);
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

async function fallbackDiet(datasetDiet, profile) {
  const catalog = getCountryDishCatalog(profile.countryCode, profile.countryName);
  const dishA = catalog[0]?.name || 'Traditional breakfast';
  const dishB = catalog[1]?.name || 'Traditional lunch';
  const dishC = catalog[2]?.name || 'Traditional dinner';
  const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const days = dayNames.map((dayName, i) => ({
    day: i + 1,
    dayName,
    theme: `${profile.countryName} cuisine`,
    meals: [
      { name: 'Breakfast', items: [{ food: dishA, kcal: 350, protein: 12, carbs: 55, fat: 8 }] },
      { name: 'Lunch', items: [{ food: dishB, kcal: 450, protein: 35, carbs: 45, fat: 12 }] },
      { name: 'Dinner', items: [{ food: dishC, kcal: 400, protein: 30, carbs: 20, fat: 18 }] },
    ],
    totalKcal: profile.calorieTarget || 2200,
  }));
  const diet = {
    days,
    totalKcal: profile.calorieTarget || 2200,
    advice: `7-day ${profile.countryName} meal template — add GROQ_API_KEY for full AI variety.`,
    source: 'dataset',
  };
  return enrichDietPlan(alignDietToCountry(diet, profile), profile);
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
