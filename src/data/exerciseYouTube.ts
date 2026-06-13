/**
 * In-app YouTube embed IDs — exact keys only (mirrors backend exerciseMediaMaps.js).
 */
export const EXERCISE_YOUTUBE: Record<string, string> = {
  squat: 'aclHkVaku9U',
  deadlift: '1ED09Z31q74',
  'romanian deadlift': 'ytwYFe9N_s0',
  rdl: 'ytwYFe9N_s0',
  'bench press': 'rT7DgCr-3pg',
  'overhead press': '5yfAI80uOGU',
  'military press': '5yfAI80uOGU',
  'shoulder press': '5yfAI80uOGU',
  'push up': 'IODxDxX7oiQ',
  pushup: 'IODxDxX7oiQ',
  'jumping jack': 'UpH7rmUcF3s',
  'mountain climber': 'nmwgirBXPAM',
  burpee: 'auBLPZ23pA8',
  lunge: 'QOVlYhdO0o4',
  plank: 'pSHjTRrsx8U',
  'pull up': 'eGo4IYlbE5g',
  'barbell row': 'roCP6wCXPqo',
  row: 'roCP6wCXPqo',
  'bicep curl': 'ykJmrZ5v0Oo',
  curl: 'ykJmrZ5v0Oo',
  crunch: 'Xyd_fa5zo00',
  'kettlebell swing': '6kALQ8Ijw0c',
  yoga: 'v7AYKMP6rOE',
  walking: 'njeZ29umqVE',
  'brisk walking': 'L2Kq8-vA0Xg',
  jogging: 'PpftLThJSV0',
  running: 'brFhyzTsUQA',
  swimming: 'pFN2n7GFq8g',
  cycling: 'N8V9ad4zNIY',
  dancing: 'hfdPQLLiteE',
};

/** Extra IDs tried if the primary embed fails in Expo Go */
export const EXERCISE_YOUTUBE_ALTS: Record<string, string[]> = {
  deadlift: ['r4MzVtPKA8I', 'ytwYFe9N_s0'],
  'romanian deadlift': ['1ED09Z31q74', 'r4MzVtPKA8I'],
  'overhead press': ['B24UO-rG5to', 'qEwKCR5JCog'],
  'bench press': ['aclHkVaku9U'],
  running: ['PpftLThJSV0'],
  walking: ['L2Kq8-vA0Xg'],
};

export function youtubeEmbedUrl(videoId: string): string {
  return `https://www.youtube-nocookie.com/embed/${videoId}?playsinline=1&rel=0&modestbranding=1&autoplay=1`;
}
