/** AI-only diet generation — no templates, datasets, or silent fallbacks. */

export const AI_DIET_SERVICE_UNAVAILABLE = 'AI_DIET_SERVICE_UNAVAILABLE';

export const AI_DIET_SOURCES = new Set(['groq-ai', 'openai']);

export function isAiGeneratedDietSource(source?: string | null): boolean {
  return Boolean(source && AI_DIET_SOURCES.has(source));
}

export function isAiDietUnavailableError(err: unknown): boolean {
  const e = err as Error & { code?: string };
  return (
    e?.message === AI_DIET_SERVICE_UNAVAILABLE ||
    e?.code === AI_DIET_SERVICE_UNAVAILABLE
  );
}

export const AI_DIET_UNAVAILABLE_MESSAGE = 'Diet generation unavailable. Try again later.';
