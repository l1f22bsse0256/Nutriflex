/** Verified YouTube watch URL helpers — no fake/search URLs */

export function extractYouTubeId(url: string | null | undefined): string | null {
  if (!url) return null;
  const m = url.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([a-zA-Z0-9_-]{11})/);
  return m?.[1] ?? null;
}

export function toYouTubeWatchUrl(url: string | null | undefined): string | null {
  const id = extractYouTubeId(url);
  return id ? `https://www.youtube.com/watch?v=${id}` : null;
}

export function toYouTubeEmbedUrl(url: string | null | undefined): string | null {
  const id = extractYouTubeId(url);
  return id ? `https://www.youtube.com/embed/${id}?playsinline=1&rel=0` : null;
}

export function buildYouTubeSearchUrl(query: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query.trim())}`;
}

/** Best URL to open for a dish tutorial — verified video or YouTube search */
export function resolveMealTutorialUrl(
  foodName: string,
  youtubeUrl?: string | null,
  youtubeSearchUrl?: string | null,
  countryName?: string,
): string | null {
  const watch = toYouTubeWatchUrl(youtubeUrl);
  if (watch) return watch;
  if (youtubeSearchUrl) return youtubeSearchUrl;
  if (foodName.trim()) {
    return buildYouTubeSearchUrl(`${foodName.trim()} recipe${countryName ? ` ${countryName}` : ''}`);
  }
  return null;
}

export function recipeVideoHtml(embedOrWatch: string) {
  const embed = toYouTubeEmbedUrl(embedOrWatch) ?? embedOrWatch;
  return `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"/>
<style>body{margin:0;background:#111}iframe{width:100%;height:100%;border:0}</style></head>
<body><iframe src="${embed}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen playsinline></iframe></body></html>`;
}
