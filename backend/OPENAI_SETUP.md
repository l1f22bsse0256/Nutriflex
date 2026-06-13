# ChatGPT diet + AI coach setup

## Why you see `429 quota exceeded`

Your **OpenAI API key is valid**, but the account has **no credits / billing**. ChatGPT cannot run until you fix that **or** use the free Groq fallback below.

---

## Option A — Real ChatGPT (recommended for viva report)

1. Open [https://platform.openai.com/settings/billing](https://platform.openai.com/settings/billing)
2. Add a payment method and **$5 minimum credit** (pay-as-you-go)
3. Restart backend:
   ```powershell
   cd E:\Nutriflex34\backend
   npm run restart
   ```
4. Open **Diet Plan** in the app — terminal should **not** show `429` anymore; `source` will be `openai`.

---

## Option B — Free AI diet (Groq) when OpenAI has no quota

Still **AI-generated** at the backend (LLM), not the raw dataset.

1. Go to [https://console.groq.com](https://console.groq.com) → sign up → **API Keys** → Create key (`gsk_...`)
2. Add to `backend/.env`:
   ```
   GROQ_API_KEY=gsk_your_groq_key_here
   ```
3. Restart: `npm run restart`
4. Diet uses **Groq** automatically when OpenAI returns 429 (`source: groq-ai` in API).

For the report you can write: *Primary: OpenAI GPT-4o-mini; fallback: Groq LLM when quota unavailable.*

---

## Your `.env` should look like

```env
PORT=3001
JWT_SECRET=nutriflex-fyp-secret-2026
OPENAI_API_KEY=sk-proj-...
GROQ_API_KEY=gsk_...
```

Optional:
```env
OPENAI_MODEL=gpt-4o-mini
GROQ_MODEL=llama-3.3-70b-versatile
```

---

## Verify

```powershell
Invoke-RestMethod http://localhost:3001/api/health
```

After login, generate diet from the app or:

```powershell
# Replace TOKEN from login response
$h = @{ Authorization = "Bearer YOUR_TOKEN" }
Invoke-RestMethod http://localhost:3001/api/diet/generate -Method POST -Headers $h -ContentType "application/json" -Body "{}"
```

Check `source`: `openai` | `groq-ai` | `dataset`

---

## What we cannot fix in code

- **429 quota** = OpenAI account billing — no code patch replaces paid API credits.
- The backend now: **retries OpenAI → Groq AI → clear error** (no silent dataset hide when only OpenAI is set).
