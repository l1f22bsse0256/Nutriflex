/** Verified YouTube watch URL helpers — no fake/search URLs */

import * as WebBrowser from 'expo-web-browser';
import { Alert, Linking, Platform } from 'react-native';

const BARE_YOUTUBE_ID = /^[a-zA-Z0-9_-]{11}$/;

export function extractYouTubeId(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (BARE_YOUTUBE_ID.test(trimmed)) return trimmed;
  const m = trimmed.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([a-zA-Z0-9_-]{11})/);
  return m?.[1] ?? null;
}

/** Resolve video id from API fields (bare id or watch/embed URL). */
export function resolveYouTubeVideoId(
  youtubeVideoId?: string | null,
  youtubeUrl?: string | null,
  recipeVideoUrl?: string | null,
): string | null {
  return (
    extractYouTubeId(youtubeVideoId) ||
    extractYouTubeId(youtubeUrl) ||
    extractYouTubeId(recipeVideoUrl)
  );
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

/** Open YouTube search/watch links — WebBrowser works in Expo Go where Linking often fails on iOS */
export async function openYoutubeUrl(url: string): Promise<boolean> {
  const target = url.trim();
  if (!target) return false;

  try {
    if (Platform.OS === 'web' && typeof globalThis !== 'undefined' && 'open' in globalThis) {
      (globalThis as Window & typeof globalThis).open(target, '_blank', 'noopener,noreferrer');
      return true;
    }

    await WebBrowser.openBrowserAsync(target, {
      presentationStyle: WebBrowser.WebBrowserPresentationStyle.AUTOMATIC,
      enableBarCollapsing: true,
    });
    return true;
  } catch {
    try {
      if (await Linking.canOpenURL(target)) {
        await Linking.openURL(target);
        return true;
      }
    } catch {
      // fall through
    }
    Alert.alert(
      'Could not open YouTube',
      'Copy the dish name and search for it in the YouTube app.',
    );
    return false;
  }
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
