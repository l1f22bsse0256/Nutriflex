# NutriFlex — Complete by 12pm (Agent Handoff)

**Deadline:** Today 12:00 PM  
**Project:** `E:\Nutriflex34`

## Already working (DO NOT break)

- **Frontend:** Expo app, 15 DTS screens, premium UI, expo-router
- **Backend:** `E:\Nutriflex34\backend` — port 3001
  - `POST /api/workout/recommend` — gym xlsx dataset (14,589 rows)
  - `POST /api/health/calculate` — BMI, BMR, TDEE
  - Data: `backend/data/gym-recommendations.json`
- **Run:**
  ```bash
  # Terminal 1
  cd E:\Nutriflex34\backend && npm start

  # Terminal 2
  cd E:\Nutriflex34 && npm start
  # Press w for web
  ```
- **Frontend API host:** `src/services/api.ts` — `DEV_HOST` = localhost (web) or PC IP for phone

## Demo path (must work at viva)

Loading → Splash → Sign In → **Input Metrics** → **Generate my plan** → Home → Workout / Diet / Time to Goal / Progress / Profile

## Still missing for full DTS (implement in this order)

### 1. Backend packages (5 min)
```bash
cd backend
npm install bcryptjs jsonwebtoken uuid dotenv openai
```

### 2. Backend files to CREATE

| File | Purpose |
|------|---------|
| `src/services/storage.js` | JSON file DB (users, progress, chats) in `backend/data/` |
| `src/middleware/auth.js` | JWT sign/verify |
| `src/routes/auth.js` | POST register, login, logout, forgot-password |
| `src/routes/user.js` | GET/PUT profile (auth) |
| `src/routes/progress.js` | POST entry, GET history (auth) |
| `src/routes/diet.js` | POST generate — OpenAI or dataset fallback |
| `src/routes/chat.js` | POST message — OpenAI or fallback |
| `src/routes/notifications.js` | GET/PUT prefs (auth) |
| `src/routes/subscription.js` | POST mock JazzCash payment |
| `src/services/openaiService.js` | ChatGPT with fallback if no `OPENAI_API_KEY` |
| `backend/.env.example` | JWT_SECRET, OPENAI_API_KEY optional |

### 3. Wire `src/index.js`
```js
import authRoutes from './routes/auth.js';
import userRoutes from './routes/user.js';
import progressRoutes from './routes/progress.js';
import dietRoutes from './routes/diet.js';
import chatRoutes from './routes/chat.js';
import notificationRoutes from './routes/notifications.js';
import subscriptionRoutes from './routes/subscription.js';
import dotenv from 'dotenv';
dotenv.config();

app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/diet', dietRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/subscription', subscriptionRoutes);
```

### 4. Frontend — extend `src/services/api.ts`
- `register`, `login`, `getProfile`, `updateProfile`
- `saveProgress`, `getProgress`
- `generateDiet`, `sendChatMessage`
- `updateNotifications`, `processPayment`
- Store JWT in `AsyncStorage` (@react-native-async-storage/async-storage)

### 5. Frontend screens to wire
- `sign-in.tsx`, `register.tsx` → auth API + save token
- `input-metrics.tsx` → already calls recommend; also save profile after login
- `(tabs)/progress.tsx` → load/save from API
- `(tabs)/chat.tsx` → POST /api/chat
- `diet-plan.tsx` → use plan.diet OR POST /api/diet/generate
- `notifications.tsx` → PUT prefs
- **NEW:** `app/subscription.tsx` + `app/payment.tsx` — link from Profile
- `app/_layout.tsx` — register new routes

### 6. DTS honesty in report (if not all done)
| Module | Label |
|--------|-------|
| ML Workout | Complete |
| Time-to-Goal | Complete |
| Auth | Complete when JWT done |
| Diet ChatGPT | Complete if OPENAI_API_KEY set, else Partial |
| FCM push | Partial (local notifications demo) |
| JazzCash | Partial (mock payment API) |

## OpenAI (optional for demo)
Create `backend/.env`:
```
JWT_SECRET=nutriflex-secret
OPENAI_API_KEY=sk-...
```
Without key: diet/chat use dataset + rule-based fallbacks (still demoable).

## Port 3001 busy
```powershell
netstat -ano | findstr :3001
taskkill /PID <pid> /F
npm start
```

## Reference docs
- DTS doc: `E:\gym recommendation\DTS-Phase 3 Template_...docx`
- Dataset: `E:\gym recommendation\gym recommendation.xlsx`

## User request
Full app per DTS Phase 3 by 12pm — prioritize runnable demo over perfect MongoDB; JSON file storage is OK for deadline; mention MongoDB as production upgrade in report.
