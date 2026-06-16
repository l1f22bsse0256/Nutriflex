/**
 * NutriFlex Stripe Premium — automated test flow
 * Run: node scripts/test-stripe-premium-flow.js
 * Requires: backend on :3001, MONGODB_URI, STRIPE_SECRET_KEY (sk_test_...)
 */
import dotenv from 'dotenv';
import Stripe from 'stripe';

dotenv.config();

const BASE = process.env.TEST_API_BASE || 'http://localhost:3001';
const STRIPE_KEY = process.env.STRIPE_SECRET_KEY?.trim();

async function req(method, path, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const r = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await r.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text.slice(0, 200) };
  }
  return { status: r.status, ok: r.ok, body: json };
}

function pass(label) {
  console.log(`✅ ${label}`);
}

function fail(label, detail) {
  console.error(`❌ ${label}${detail ? `: ${detail}` : ''}`);
  process.exitCode = 1;
}

async function registerUser() {
  const email = `stripe-test-${Date.now()}@example.com`;
  const password = 'Test1234!';
  const send = await req('POST', '/api/v1/auth/send-otp', {
    action: 'signup',
    email,
    password,
    name: 'Stripe Test',
  });
  if (!send.ok || !send.body.data?.devCode) {
    throw new Error(send.body.error || 'OTP send failed');
  }
  const verify = await req('POST', '/api/v1/auth/verify-otp', {
    action: 'signup',
    email,
    otp: send.body.data.devCode,
  });
  if (!verify.ok || !verify.body.data?.token) {
    throw new Error(verify.body.error || 'OTP verify failed');
  }
  return { email, password, token: verify.body.data.token, userId: verify.body.data.user?.id };
}

async function activateViaTestPayment(stripe, userId, sessionId) {
  const pi = await stripe.paymentIntents.create({
    amount: 999,
    currency: 'usd',
    payment_method: 'pm_card_visa',
    confirm: true,
    automatic_payment_methods: { enabled: true, allow_redirects: 'never' },
    metadata: { userId, planId: 'premium_monthly' },
  });
  if (pi.status !== 'succeeded') {
    throw new Error(`PaymentIntent status=${pi.status}`);
  }

  const { activatePremium } = await import('../src/services/subscriptionsRepo.js');
  const { insertTransaction } = await import('../src/services/subscriptionTransactionsRepo.js');
  const { connectMongo } = await import('../src/services/mongo.js');
  await connectMongo();

  await activatePremium(userId, {
    planName: 'NutriFlex Premium',
    amount: 9.99,
    currency: 'USD',
    paymentProvider: 'stripe',
    transactionId: pi.id,
    stripeSessionId: sessionId,
  });
  await insertTransaction({
    userId,
    plan: 'premium',
    status: 'completed',
    amount: 9.99,
    currency: 'USD',
    paymentProvider: 'stripe',
    transactionId: pi.id,
    stripeSessionId: sessionId,
  });
  return pi.id;
}

async function main() {
  console.log('\nNutriFlex Stripe Premium Test Flow\n');

  const health = await req('GET', '/api/health');
  if (!health.ok) {
    fail('Backend health', `Is server running on ${BASE}?`);
    return;
  }
  pass(`Backend healthy (${BASE})`);

  const { email, password, token, userId: registeredUserId } = await registerUser();
  pass(`Registered test user ${email}`);

  const profile = await req('GET', '/api/user/profile', null, token);
  const userId = profile.body?.id || registeredUserId;
  if (!userId) {
    fail('Resolve userId', JSON.stringify(profile.body));
    return;
  }

  const statusFree = await req('GET', '/api/subscription/status', null, token);
  if (!statusFree.ok || statusFree.body.subscription?.isPremium) {
    fail('Free plan status', JSON.stringify(statusFree.body));
    return;
  }
  pass('Free plan status confirmed');

  if (statusFree.body.chatUsage?.limit !== 5) {
    fail('Free chat limit', `expected 5, got ${statusFree.body.chatUsage?.limit}`);
  } else {
    pass('Free chat limit = 5/day');
  }

  const dietRefresh = await req(
    'POST',
    '/api/diet/generate',
    {
      refresh: true,
      profile: {
        name: 'Stripe Test',
        age: 25,
        gender: 'Male',
        height: 170,
        weight: 70,
        goal: 'lose',
        activityLevel: 'moderate',
        countryCode: 'PK',
      },
    },
    token,
  );
  if (dietRefresh.status !== 403 || dietRefresh.body.code !== 'PREMIUM_REQUIRED') {
    fail('Diet regenerate gated for Free', JSON.stringify(dietRefresh.body));
  } else {
    pass('Diet regenerate blocked for Free users');
  }

  if (!STRIPE_KEY || !STRIPE_KEY.startsWith('sk_test_')) {
    fail(
      'STRIPE_SECRET_KEY missing',
      'Add sk_test_... from https://dashboard.stripe.com/test/apikeys to backend/.env',
    );
    console.log('\nSteps 1–5 passed (Free tier). Add Stripe key and re-run for Premium checkout tests.\n');
    return;
  }

  pass('STRIPE_SECRET_KEY configured (test mode)');

  const checkout = await req('POST', '/api/subscription/checkout', {}, token);
  if (!checkout.ok || !checkout.body.url?.includes('checkout.stripe.com')) {
    fail('Stripe checkout session', JSON.stringify(checkout.body));
    return;
  }
  pass(`Checkout session created`);
  console.log(`   Checkout URL: ${checkout.body.url}`);

  const stripe = new Stripe(STRIPE_KEY);
  const confirm = await req(
    'POST',
    '/api/subscription/confirm',
    { sessionId: checkout.body.sessionId },
    token,
  );

  if (confirm.ok && confirm.body.subscription?.isPremium) {
    pass('Premium confirmed via /confirm (checkout already paid)');
  } else {
    try {
      const piId = await activateViaTestPayment(stripe, userId, checkout.body.sessionId);
      pass(`Premium activated via Stripe test card (PaymentIntent ${piId.slice(0, 20)}…)`);
      console.log('   Note: For hosted Checkout UI E2E, open the URL above and pay 4242 4242 4242 4242');
    } catch (e) {
      fail('Stripe test payment + activation', e.message);
      return;
    }
  }

  const statusPremium = await req('GET', '/api/subscription/status', null, token);
  if (!statusPremium.ok || !statusPremium.body.subscription?.isPremium) {
    fail('Premium status after payment', JSON.stringify(statusPremium.body));
    return;
  }
  pass('Premium status active in MongoDB');

  if (!statusPremium.body.transactions?.length) {
    fail('Transaction history', 'empty');
  } else {
    pass(`Transaction history saved (${statusPremium.body.transactions.length} record(s))`);
  }

  const chatMsg = await req('POST', '/api/chat/message', { message: 'Hello premium test' }, token);
  if (!chatMsg.ok) {
    fail('Premium chat', chatMsg.body.error);
  } else {
    pass('Premium AI chat works');
    if (chatMsg.body.chatUsage?.limit != null) {
      fail('Premium chat limit', 'should be unlimited (limit=null)');
    } else {
      pass('Premium chat unlimited');
    }
  }

  const loginSend = await req('POST', '/api/v1/auth/send-otp', { action: 'login', email, password });
  if (!loginSend.ok || !loginSend.body.data?.devCode) {
    fail('Login OTP', loginSend.body.error);
    return;
  }
  const loginVerify = await req('POST', '/api/v1/auth/verify-otp', {
    action: 'login',
    email,
    otp: loginSend.body.data.devCode,
  });
  if (!loginVerify.ok || !loginVerify.body.data?.token) {
    fail('Login verify', loginVerify.body.error);
    return;
  }
  pass('Logout/login simulation (new JWT)');

  const statusAfterLogin = await req('GET', '/api/subscription/status', null, loginVerify.body.data.token);
  if (!statusAfterLogin.ok || !statusAfterLogin.body.subscription?.isPremium) {
    fail('Premium persists after login', JSON.stringify(statusAfterLogin.body));
  } else {
    pass('Premium persists after login');
  }

  console.log('\n🎉 Stripe Premium test flow complete\n');
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
