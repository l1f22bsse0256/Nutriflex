/** Client fallback when backend image missing — mirrors backend mealEnrichmentService.js */
const FOODISH_TAGS = [
  'biryani',
  'burger',
  'pizza',
  'pasta',
  'rice',
  'chicken',
  'fish',
  'samosa',
  'dosa',
  'egg',
  'dessert',
];

export function guessFoodishTag(food: string): string {
  const n = food.toLowerCase();
  for (const tag of FOODISH_TAGS) {
    if (n.includes(tag)) return tag;
  }
  return 'rice';
}

/** Per-dish Foodish variant (hash 1–9) — avoids duplicate images for different dishes. */
export function foodishImageUrl(food: string, countryCode = ''): string {
  const n = String(food || '').toLowerCase();
  const tag = guessFoodishTag(n);
  const seed = `${countryCode}:${n}`;
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash + seed.charCodeAt(i)) % 9;
  return `https://foodish-api.com/images/${tag}/${tag}${hash + 1}.jpg`;
}

export function youtubeMealThumbnail(videoId?: string | null): string | null {
  if (!videoId || !/^[a-zA-Z0-9_-]{11}$/.test(videoId)) return null;
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}

function hashSeed(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

/** Last-resort unique image when Foodish fails to load. */
export function dishSpecificFallbackImage(name: string): string {
  const key = name.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim() || 'dish';
  const seed = `nutriflex-meal-${key.replace(/\s+/g, '-')}-${hashSeed(key)}`;
  return `https://picsum.photos/seed/${encodeURIComponent(seed)}/600/400`;
}
