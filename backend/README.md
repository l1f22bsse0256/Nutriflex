# NutriFlex Backend API

Node.js + Express API for the NutriFlex mobile app. Workout/diet recommendations use the **gym recommendation.xlsx** dataset (14,589 records). **All user and app data is stored in MongoDB** (DTS architecture).

## Setup

```bash
cd backend
npm install
npm run import-data   # reads E:\gym recommendation\gym recommendation.xlsx
cp .env.example .env  # set MONGODB_URI, JWT_SECRET, GROQ_API_KEY, RESEND_API_KEY
npm start             # http://localhost:3001
```

### MongoDB (required)

Add to `backend/.env`:

```env
MONGODB_URI=mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
MONGODB_DB=nutriflex
```

Migrate legacy JSON data (one-time, if you have `backend/data/*.json`):

```bash
npm run migrate-mongo
```

## API overview

| Module | Endpoints |
|--------|-----------|
| **Auth (v1)** | `POST /api/v1/auth/send-otp`, `verify-otp`, `resend-otp` |
| **Auth (legacy)** | `POST /api/auth/register`, `login`, `logout`, `forgot-password`, `change-password` |
| **User** | `GET/PUT /api/user/profile` (Bearer token) |
| **Health** | `POST /api/health/calculate` |
| **Workout** | `POST /api/workout/recommend` (ML dataset lookup) |
| **Progress** | `GET /api/progress/history`, `summary`, `POST /api/progress/entry` |
| **Diet** | `POST /api/diet/generate` (Groq/OpenAI or dataset fallback) |
| **Chat** | `POST /api/chat/message`, `GET /api/chat/history` |
| **Notifications** | `GET/PUT /api/notifications/prefs`, `POST register-token` |
| **Subscription** | `GET /api/subscription/plans`, `status`, `POST /api/subscription/payment` (mock JazzCash) |

All protected routes require header: `Authorization: Bearer <token>`

## MongoDB collections

| Collection | Purpose |
|------------|---------|
| `users` | Accounts, profile, saved plan |
| `verification_codes` | OTP codes (TTL index) |
| `otp_rate_limits` | Rate limiting for OTP sends |
| `progress` | Weight & workout tracking entries |
| `chats` | AI conversation history per user |
| `notifications` | Per-user notification preferences |
| `push_tokens` | Expo/FCM device tokens |
| `subscriptions` | Mock JazzCash subscription state |

## Data files (`backend/data/`)

- `gym-recommendations.json` — imported from xlsx (read-only dataset, not in MongoDB)
- `*.json` — legacy files; run `npm run migrate-mongo` to import into MongoDB

## Frontend

Set `DEV_HOST` in `src/services/api.ts` — use your PC LAN IP for Expo Go on a physical device.

See also: `docs/MONGODB_AUTH.md`, `docs/OTP_AUTH.md`, `docs/EMAIL_SETUP.md`
