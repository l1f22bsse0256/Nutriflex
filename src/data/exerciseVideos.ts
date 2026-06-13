/**
 * Bundled in-app demo videos (work offline, no YouTube / broken Pexels links).
 * Replace files in assets/videos/ with your own MP4 demos for production.
 */
export const LOCAL_VIDEOS = {
  squat: require('../../assets/videos/squat.mp4'),
  push: require('../../assets/videos/push.mp4'),
  pull: require('../../assets/videos/pull.mp4'),
  cardio: require('../../assets/videos/cardio.mp4'),
  core: require('../../assets/videos/core.mp4'),
  default: require('../../assets/videos/default.mp4'),
} as const;

export type VideoSource = number | string;
