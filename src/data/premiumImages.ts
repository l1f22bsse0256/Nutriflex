/** Curated HTTPS imagery — food + fitness (Unsplash, mobile-friendly URLs) */
const U = (id: string, w = 900) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

export const PREMIUM_IMAGES = {
  splashCollage: [
    U('photo-1517836357463-d25dfeac3438', 800),
    U('photo-1546069901-ba9599a7e63c', 800),
    U('photo-1571019614242-c5c5dee9f50b', 800),
    U('photo-1498837167922-ddd27525d352', 800),
  ],
  authCarousel: [
    {
      uri: U('photo-1504674900247-0877df9cc836'),
      title: 'Fuel your goals',
      subtitle: 'AI meals matched to your country & macros',
    },
    {
      uri: U('photo-1534438327276-14e5300c3a48'),
      title: 'Train smarter',
      subtitle: 'ML workouts from 14,000+ exercise records',
    },
    {
      uri: U('photo-1490645935967-10de6ba17061'),
      title: 'Track everything',
      subtitle: 'Calories, macros, weight & streaks in one place',
    },
  ],
  homeHero: U('photo-1498837167922-ddd27525d352', 1200),
  homeFitness: U('photo-1574680096145-d05b474e2655', 800),
  progressBg: U('photo-1517836357463-d25dfeac3438', 1200),
  chatFood: U('photo-1467003909585-2f8a72700288', 600),
  chatFitness: U('photo-1571019614242-c5c5dee9f50b', 600),
  loadingFood: U('photo-1546069901-ba9599a7e63c', 600),
  loadingWorkout: U('photo-1534438327276-14e5300c3a48', 600),
  workoutHero: U('photo-1517836357463-d25dfeac3438', 1000),
  dietHero: U('photo-1490645935967-10de6ba17061', 1000),
  exerciseDefault: U('photo-1574680096145-d05b474e2655', 400),
  exerciseCardio: U('photo-1476480862128-209bfaa8dba2', 400),
  exerciseStrength: U('photo-1583454110551-21f2efe2e136', 400),
} as const;

export function exerciseThumbnail(name: string, muscles?: string): string {
  const n = `${name} ${muscles ?? ''}`.toLowerCase();
  if (/run|cardio|walk|cycle|jump|row/.test(n)) return PREMIUM_IMAGES.exerciseCardio;
  if (/press|squat|dead|curl|bench|pull|push|lift|weight/.test(n)) {
    return PREMIUM_IMAGES.exerciseStrength;
  }
  return PREMIUM_IMAGES.exerciseDefault;
}
