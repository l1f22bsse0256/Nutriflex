# NutriFlex Email OTP Authentication

Production-ready email OTP via **Resend** + **MongoDB** + **JWT**.

## Environment variables

```env
# MongoDB
MONGODB_URI=mongodb+srv://...
MONGODB_DB=nutriflex

# JWT
JWT_SECRET=your-secret

# NutriFlex email (Resend — no personal Gmail)
RESEND_API_KEY=re_your_key
NUTRIFLEX_FROM_EMAIL=onboarding@resend.dev
NUTRIFLEX_FROM_NAME=NutriFlex

# Optional rate limits (defaults: 3 requests / 10 min)
OTP_RATE_LIMIT_MAX=3
OTP_RATE_LIMIT_WINDOW_MS=600000
```

## Setup

1. **MongoDB Atlas** — see `docs/MONGODB_AUTH.md`
2. **Resend** — sign up at [resend.com](https://resend.com) → API Keys
3. Add vars to `backend/.env`
4. Restart:

```powershell
cd backend
npm run restart
```

## API (v1)

### POST `/api/v1/auth/send-otp`

```json
{
  "action": "signup",
  "email": "user@outlook.com",
  "password": "secret123",
  "name": "Talha"
}
```

Login: `"action": "login"` (no `name`).

**Response:**
```json
{
  "success": true,
  "message": "NutriFlex verification code sent to user@outlook.com",
  "data": {
    "email": "user@outlook.com",
    "action": "signup",
    "expiresIn": 600,
    "emailConfigured": true
  }
}
```

### POST `/api/v1/auth/verify-otp`

```json
{
  "action": "signup",
  "email": "user@outlook.com",
  "otp": "482910"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Email verified — welcome to NutriFlex",
  "data": {
    "token": "jwt...",
    "user": { "id": "...", "name": "...", "email": "..." }
  }
}
```

### POST `/api/v1/auth/resend-otp`

Same body as `send-otp`. Rate-limited.

### POST `/api/v1/auth/forgot-password`

```json
{ "email": "user@outlook.com" }
```

Sends a 6-digit reset code if the account exists (same response either way — prevents email enumeration).

### POST `/api/v1/auth/reset-password`

```json
{
  "email": "user@outlook.com",
  "otp": "482910",
  "newPassword": "newsecret123"
}
```

Verifies the reset code, updates the password, and returns a JWT (user is signed in).

### POST `/api/v1/auth/resend-reset`

```json
{ "email": "user@outlook.com" }
```

## Security

| Feature | Implementation |
|---------|----------------|
| OTP length | 6 digits |
| OTP expiry | 10 minutes (MongoDB TTL) |
| OTP storage | bcrypt hash (never plaintext in DB) |
| OTP reuse | Deleted after successful verify |
| Failed attempts | Max 5, then code invalidated |
| Rate limit | 3 OTP requests per email per 10 min |
| Email validation | RFC-style regex |

## Flow

```
User → email + password → send-otp
     → NutriFlex emails 6-digit code to user's inbox (Resend)
     → user enters OTP → verify-otp
     → JWT issued → signup/login complete
```

## Legacy endpoints (still supported)

- `POST /api/auth/register` → maps to signup send-otp
- `POST /api/auth/register/verify`
- `POST /api/auth/login`
- `POST /api/auth/login/verify`
- `POST /api/auth/forgot-password`
- `POST /api/auth/reset-password`
- `POST /api/auth/resend-reset`

## Test

```powershell
node scripts/test-auth-setup.js your@email.com
node scripts/verify-otp-recipients.js
```

## Why OTP only reaches one Gmail (not a NutriFlex bug)

With `NUTRIFLEX_FROM_EMAIL=onboarding@resend.dev`, **Resend** restricts delivery to your Resend account email only. NutriFlex correctly sends `to: [userProvidedEmail]` — Resend returns 403 for other addresses.

**Code path (no hardcoded recipient):**
```
register.tsx → api.ts sendOtp({ email }) → authOtpController → issueOtp({ email }) → sendVerificationEmail(toEmail) → Resend to: [userEmail]
```

## Send OTP to ANY email

1. [resend.com/domains](https://resend.com/domains) → add domain → verify DNS
2. Update `.env`: `NUTRIFLEX_FROM_EMAIL=noreply@yourdomain.com`
3. `npm run restart`
