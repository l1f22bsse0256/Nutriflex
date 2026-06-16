# Stripe Premium setup (Test Mode)

Add to `backend/.env`:

```env
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...   # optional for local; confirm endpoint works without webhook
STRIPE_SUCCESS_URL=http://localhost:8081/subscription
STRIPE_CANCEL_URL=http://localhost:8081/subscription?cancelled=true
FRONTEND_URL=http://localhost:8081
```

## Test card

- Number: `4242 4242 4242 4242`
- Expiry: any future date
- CVC: any 3 digits

## Flow

1. Profile → Upgrade plan
2. Tap **Upgrade with Stripe**
3. Pay on Stripe Checkout (test mode)
4. Return to app — Premium confirms via `session_id` or **Refresh status**

## API

- `POST /api/subscription/checkout` — create Checkout Session
- `POST /api/subscription/confirm` — activate Premium from `sessionId`
- `POST /api/subscription/webhook` — Stripe webhook (optional)
- `GET /api/subscription/status` — plan, transactions, chat limits
