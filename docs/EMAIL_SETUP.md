# NutriFlex email (verification codes)

NutriFlex sends verification codes **to the email each user types** in Register / Sign In.

The mail is sent **by NutriFlex** (not your personal Gmail), using [Resend](https://resend.com) — a free transactional email API for apps.

## Setup (5 minutes)

1. Go to **[resend.com](https://resend.com)** → Sign up (free)
2. **API Keys** → **Create API Key** → copy key (starts with `re_`)
3. Add to `backend/.env`:

```env
RESEND_API_KEY=re_your_key_here
NUTRIFLEX_FROM_EMAIL=onboarding@resend.dev
NUTRIFLEX_FROM_NAME=NutriFlex
```

4. Restart backend:

```powershell
cd E:\Nutriflex34\backend
npm run restart
```

## What users see

```
From: NutriFlex <onboarding@resend.dev>
To: user@outlook.com   ← whatever they typed in the app
Subject: NutriFlex — Your sign-in verification code
```

## Flow

1. User enters **any email** + password in the app
2. NutriFlex backend saves OTP in MongoDB
3. NutriFlex sends 6-digit code **to that user's email** via Resend
4. User enters code → account verified in MongoDB

## Test

```powershell
node scripts/test-auth-setup.js
```

## Later (optional)

Verify your own domain at Resend (e.g. `noreply@nutriflex.com`) and update `NUTRIFLEX_FROM_EMAIL`.
