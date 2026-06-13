# MongoDB architecture (DTS)

NutriFlex uses **MongoDB Atlas** as the primary data store for all app data — matching the DTS Phase 3 architecture.

## Collections

| Collection | Service | Routes |
|------------|---------|--------|
| `users` | `usersRepo.js` | `/api/auth/*`, `/api/user/*`, `/api/diet/*` |
| `verification_codes` | `otpService.js` | `/api/v1/auth/*` |
| `otp_rate_limits` | `rateLimitService.js` | `/api/v1/auth/*` |
| `progress` | `progressRepo.js` | `/api/progress/*` |
| `chats` | `chatRepo.js` | `/api/chat/*` |
| `notifications` | `notificationsRepo.js` | `/api/notifications/*` |
| `push_tokens` | `pushTokensRepo.js` | `/api/notifications/*`, FCM scheduler |
| `subscriptions` | `subscriptionsRepo.js` | `/api/subscription/*` |

The workout ML dataset (`gym-recommendations.json`) stays as a local JSON file — it is read-only reference data, not user state.

## Setup

1. [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas) → Create cluster
2. Database Access → add user + password
3. Network Access → allow your server IP (or `0.0.0.0/0` for development)
4. Connect → Drivers → copy connection string

Add to `backend/.env`:

```env
MONGODB_URI=mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
MONGODB_DB=nutriflex
```

## Migrate legacy JSON

If you have existing data in `backend/data/`:

```powershell
cd E:\Nutriflex34\backend
npm run migrate-mongo
```

This imports `users.json`, `progress.json`, `chats.json`, `notifications.json`, `push-tokens.json`, and `subscriptions.json` into MongoDB (upsert — safe to run multiple times).

## Email OTP auth

NutriFlex uses **email OTP** for register and sign-in. Any valid email can register. Codes are stored hashed in `verification_codes` with a 10-minute TTL.

See `docs/OTP_AUTH.md` and `docs/EMAIL_SETUP.md` for Resend configuration.

## Verify connection

```powershell
cd E:\Nutriflex34\backend
npm start
```

Expected logs:

```
MongoDB connected: nutriflex
NutriFlex API running at http://localhost:3001
```

Health check: `GET http://localhost:3001/api/health` should return `"dataStore": "mongodb"`.

## API endpoints (auth)

| Step | Endpoint | Body |
|------|----------|------|
| Send OTP | `POST /api/v1/auth/send-otp` | `{ email, password, name?, purpose: "register" \| "login" }` |
| Verify OTP | `POST /api/v1/auth/verify-otp` | `{ email, code, purpose }` |
| Resend OTP | `POST /api/v1/auth/resend-otp` | `{ email, purpose }` |

Legacy routes (`/api/auth/register`, `/api/auth/login`) still work via controller adapters.
