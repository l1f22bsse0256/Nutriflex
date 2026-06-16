/**
 * In-app YouTube embed IDs — exact keys only (mirrors backend exerciseMediaMaps.js).
 */
export const EXERCISE_YOUTUBE: Record<string, string> = {
  squat: 'gcNh17Ckjgg',
  deadlift: 'lJ3QwaXNJfw',
  'romanian deadlift': 'FQKfr1YDhEk',
  rdl: 'FQKfr1YDhEk',
  'bench press': 'rT7DgCr-3pg',
  'overhead press': 'F3QY5vMz_6I',
  'military press': 'F3QY5vMz_6I',
  'shoulder press': 'qEwKCR5JCog',
  'push up': 'wxhNoKZlfY8',
  pushup: 'wxhNoKZlfY8',
  'jumping jack': 'iSSAk4XCsRA',
  'mountain climber': 'De3Gl-nC7IQ',
  burpee: 'wS4OsJ4yzx4',
  lunge: '3XDriUn0udo',
  plank: 'ASdvN_XEl_c',
  'pull up': 'eGo4IYlbE5g',
  'barbell row': 'roCP6wCXPqo',
  row: 'roCP6wCXPqo',
  'bicep curl': 'ykJmrZ5v0Oo',
  curl: 'ykJmrZ5v0Oo',
  crunch: 'MKmrqcoCZ-M',
  'kettlebell swing': '0_XjJjLc7NE',
  yoga: 'v7AYKMP6rOE',
  walking: 'njeZ29umqVE',
  'brisk walking': 'wQrV75N2BrI',
  jogging: 'tVpUCkMLgms',
  running: 'm3v3PN5bvZo',
  swimming: 'G-Gy76-tGLE',
  cycling: 'rEqRmKAQ5xM',
  dancing: 'Q3dotZHzxbk',
};

/** Extra IDs tried if the primary embed fails in Expo Go */
export const EXERCISE_YOUTUBE_ALTS: Record<string, string[]> = {
  deadlift: ['FQKfr1YDhEk', 'lJ3QwaXNJfw'],
  squat: ['S0H0JxLAOAY', 'aclHkVaku9U', 'gcNh17Ckjgg'],
  'romanian deadlift': ['FQKfr1YDhEk', 'lJ3QwaXNJfw'],
  'overhead press': ['tGom1Rv7lEo', 'qEwKCR5JCog', 'F3QY5vMz_6I'],
  'military press': ['tGom1Rv7lEo', 'F3QY5vMz_6I'],
  'shoulder press': ['F3QY5vMz_6I', 'qEwKCR5JCog'],
  'bench press': ['SCVCLChPQFY', 'rT7DgCr-3pg'],
  'push up': ['SKPab2YC8BE', 'J0DnG1_S92I', 'wxhNoKZlfY8'],
  walking: ['wQrV75N2BrI', 'tVpUCkMLgms'],
  'brisk walking': ['tVpUCkMLgms', 'njeZ29umqVE'],
  running: ['tVpUCkMLgms', 'm3v3PN5bvZo'],
  jogging: ['wQrV75N2BrI', 'm3v3PN5bvZo'],
  cycling: ['YeHSHwBXbAU', 'i5WE0AghY_s', 'rEqRmKAQ5xM'],
  swimming: ['TVdDpYrGTVU', 'um6lvksygb8', 'G-Gy76-tGLE'],
  dancing: ['3TKVSK1PvN8', 'Q3dotZHzxbk'],
  burpee: ['qLBImHhCXSw', 'TU8QYVW0gDU', 'wS4OsJ4yzx4'],
  'jumping jack': ['DeTBwEL4m7s', 'iSSAk4XCsRA'],
  'mountain climber': ['De3Gl-nC7IQ'],
  'kettlebell swing': ['FDn96TMfxbM', '0_XjJjLc7NE'],
  yoga: ['v7AYKMP6rOE'],
  row: ['roCP6wCXPqo'],
  curl: ['ykJmrZ5v0Oo'],
  plank: ['ASdvN_XEl_c'],
  lunge: ['3XDriUn0udo'],
  crunch: ['MKmrqcoCZ-M'],
  'pull up': ['eGo4IYlbE5g'],
};

export function youtubeEmbedUrl(videoId: string): string {
  return `https://www.youtube-nocookie.com/embed/${videoId}?playsinline=1&rel=0&modestbranding=1`;
}
