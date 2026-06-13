# NutriFlex Mobile App

AI-enabled fitness and nutrition mobile app — **Frontend** built from DTS Phase 3 specifications (Group F25SE055, UCP).

## Screens (15 — DTS Section 7.2)

| # | Screen | Route |
|---|--------|-------|
| 1 | Loading | `/loading` |
| 2 | Splash / Onboarding | `/splash` |
| 3 | Sign In | `/sign-in` |
| 4 | Register | `/register` |
| 5 | Input Metrics | `/input-metrics` |
| 6 | Dashboard (Home) | `/(tabs)` |
| 7 | Diet Plan | `/diet-plan` |
| 8 | Workout Plan | `/workout-plan` |
| 9 | Workout Instruction | `/workout-instruction` |
| 10 | Time to Goal | `/time-to-goal` |
| 11 | AI Assistant Chat | `/(tabs)/chat` |
| 12 | Track Progress | `/(tabs)/progress` |
| 13 | Profile | `/(tabs)/profile` |
| 14 | Edit Profile | `/edit-profile` |
| 15 | Notifications | `/notifications` |

**Bonus screens:** Privacy (`/privacy`), Change Password (`/change-password`), Subscription (`/subscription`), Payment (`/payment`), Plans hub (`/(tabs)/plans`)

## Screen Flow

```
Loading → Splash (onboarding) → Sign In ↔ Register
         → Input Metrics → Dashboard (tabs)
Dashboard → Diet Plan | Workout Plan | Time to Goal | AI Chat
Workout Plan → Workout Instruction (guided + exercise videos)
Profile → Edit Profile | Notifications | Subscription | Privacy | Change Password
Bottom tabs: Home | Plans | Chat | Progress | Profile
```

## Tech Stack

- **Expo SDK 54** + **React Native 0.81**
- **expo-router** (file-based navigation)
- **expo-linear-gradient** (green→blue UI matching DTS mockups)
- **expo-notifications** (workout/meal/progress/AI reminders on device)
- **expo-video** + **react-native-webview** (exercise & recipe demos)
- **@expo/vector-icons** (Ionicons)

> SDK 54 is used so the app runs in the **Expo Go** version on the App Store / Play Store.

## Run the App

**Terminal 1 — Backend (required for workouts, diet, auth):**
```bash
cd E:\Nutriflex34\backend
npm install
npm run import-data
cp .env.example .env   # add GROQ_API_KEY and/or OPENAI_API_KEY
npm start
```

**Terminal 2 — Frontend:**
```bash
cd E:\Nutriflex34
npm install
npx expo start -c
```

Then choose how to run:

| Key | Action |
|-----|--------|
| **w** | Open in **browser** at `http://localhost:8081` (or the port shown in the terminal) |
| **a** | Android emulator |
| **i** | iOS simulator (macOS only) |
| QR code | Expo Go on your phone |

**Web only (opens browser automatically):**

```bash
npm run web
```

**Physical device:** set your PC LAN IP in `src/services/api.ts` (`DEV_HOST`) when not using web.

## UI Design

Colors and layout match the DTS Phase 3 screenshots:

- Primary gradient: `#43A047` → `#0288D1`
- Background: mint/teal soft gradient
- White rounded cards with subtle shadows
- Bottom navigation: Home, Plans, Chat, Progress, Profile

Reference screenshots are in `assets/screenshots/` (extracted from the DTS document).

## Backend API (`backend/`)

Full Node.js API on port **3001** (see `backend/README.md`):

| Module | Endpoints |
|--------|-----------|
| Auth | Register, login, forgot/change password (JWT) |
| User | Save/load profile + ML plan |
| Workout | `POST /api/workout/recommend` — **14,589-row gym dataset**, 7-day week |
| Health | BMI, BMR, TDEE |
| Progress | Weight log + history |
| Diet | 7-day AI plan (Groq/OpenAI) + country dish photos/videos (TheMealDB) |
| Chat | AI coach (OpenAI/Groq or fallback) |
| Notifications | Per-user prefs + **Firebase FCM cloud push** from backend |
| Subscription | Mock JazzCash payment |

### AI diet setup (`backend/.env`)

```env
JWT_SECRET=nutriflex-fyp-secret-change-in-production
GROQ_API_KEY=gsk_your_key_from_console.groq.com
AI_DIET_PROVIDER=groq
# Optional:
OPENAI_API_KEY=sk-your-key
```

Restart the backend after editing `.env`.

## Key features (beyond base DTS screens)

- **196 countries** — cuisine-aware 7-day meal plans
- **Meal media** — dish image, recipe steps, cooking video per meal
- **7-day workout week** — aligned with diet themes
- **Guided workouts** — per-exercise video demos (wger / YouTube / bundled)
- **Push reminders** — local + **Firebase FCM cloud** from backend (`firebase/FCM_SETUP.md`)

## Project Structure

```
app/                 # Expo Router screens
backend/             # Express API + gym dataset
src/
  components/        # Reusable UI (MealDishCard, ExerciseDemo, tab bar)
  context/           # User profile state
  services/          # api.ts, notificationScheduler.ts, authStorage.ts
  data/              # countries.ts (196 countries)
  theme/             # Colors & gradients
assets/screenshots/  # DTS UI reference images
```

## Team

- Talha Ahmad (L1F22BSSE0256)
- Kalsoom Waheed (L1F22BSSE0244)
- Sheharyar Ashraf (L1F22BSSE0350)

Advisor: Mam Maham Mehar Awan
