import Stripe from 'stripe';
import { activatePremium, getSubscription } from './subscriptionsRepo.js';
import {
  findTransactionBySessionId,
  insertTransaction,
} from './subscriptionTransactionsRepo.js';
import { findUserById } from './usersRepo.js';

const PREMIUM_DAYS = 30;
const PREMIUM_AMOUNT = 9.99;
const PREMIUM_CURRENCY = 'usd';

let stripeClient = null;

export function isStripeConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY?.trim());
}

function getStripe() {
  if (!isStripeConfigured()) {
    throw new Error('STRIPE_SECRET_KEY is not configured in backend/.env');
  }
  if (!stripeClient) {
    stripeClient = new Stripe(process.env.STRIPE_SECRET_KEY.trim());
  }
  return stripeClient;
}

export function getPremiumPricing() {
  return {
    planId: 'premium_monthly',
    name: 'NutriFlex Premium',
    amount: PREMIUM_AMOUNT,
    currency: PREMIUM_CURRENCY.toUpperCase(),
    interval: 'month',
    days: PREMIUM_DAYS,
  };
}

function defaultReturnBase() {
  const fromEnv =
    process.env.STRIPE_SUCCESS_URL?.trim() ||
    process.env.FRONTEND_URL?.trim() ||
    'http://localhost:8081/subscription';
  return fromEnv.replace(/\?.*$/, '').replace(/\/$/, '');
}

function buildSuccessUrl(base) {
  const normalized = base.replace(/\/$/, '');
  const join = normalized.includes('?') ? '&' : '?';
  return `${normalized}${join}success=true&session_id={CHECKOUT_SESSION_ID}`;
}

function buildCancelUrl(base) {
  const normalized = base.replace(/\/$/, '');
  const join = normalized.includes('?') ? '&' : '?';
  return `${normalized}${join}cancelled=true`;
}

function successUrl() {
  return buildSuccessUrl(defaultReturnBase());
}

function cancelUrl() {
  return buildCancelUrl(defaultReturnBase());
}

/** Allow dev/LAN origins so Stripe returns to the same host the user opened in the browser. */
export function isAllowedReturnUrl(url) {
  if (!url || typeof url !== 'string') return false;
  try {
    const parsed = new URL(url);
    if (!['http:', 'https:'].includes(parsed.protocol)) return false;
    if (!parsed.pathname.includes('subscription')) return false;
    const host = parsed.hostname;
    if (host === 'localhost' || host === '127.0.0.1') return true;
    if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
    if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
    const frontend = process.env.FRONTEND_URL?.trim();
    if (frontend) {
      const allowed = new URL(frontend);
      if (parsed.origin === allowed.origin) return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function createCheckoutSession(userId, userEmail, options = {}) {
  const stripe = getStripe();
  const pricing = getPremiumPricing();

  const success = isAllowedReturnUrl(options.successUrl)
    ? buildSuccessUrl(options.successUrl)
    : successUrl();
  const cancel = isAllowedReturnUrl(options.cancelUrl)
    ? buildCancelUrl(options.cancelUrl)
    : cancelUrl();

  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    client_reference_id: userId,
    customer_email: userEmail || undefined,
    line_items: [
      {
        price_data: {
          currency: PREMIUM_CURRENCY,
          unit_amount: Math.round(PREMIUM_AMOUNT * 100),
          product_data: {
            name: pricing.name,
            description: '30 days of NutriFlex Premium — advanced AI diet, unlimited chat, analytics',
          },
        },
        quantity: 1,
      },
    ],
    metadata: {
      userId,
      planId: pricing.planId,
    },
    success_url: success,
    cancel_url: cancel,
  });

  return { url: session.url, sessionId: session.id };
}

export async function fulfillCheckoutSession(sessionId, expectedUserId = null) {
  const existing = await findTransactionBySessionId(sessionId);
  if (existing) {
    const subscription = await getSubscription(existing.userId);
    return { alreadyProcessed: true, subscription, transaction: existing };
  }

  const stripe = getStripe();
  const session = await stripe.checkout.sessions.retrieve(sessionId);

  if (session.payment_status !== 'paid') {
    const err = new Error('Payment not completed');
    err.status = 402;
    throw err;
  }

  const userId = session.metadata?.userId || session.client_reference_id;
  if (!userId) {
    throw new Error('Checkout session missing user reference');
  }
  if (expectedUserId && expectedUserId !== userId) {
    const err = new Error('Checkout session does not belong to this account');
    err.status = 403;
    throw err;
  }

  const purchaseDate = new Date().toISOString();
  const pricing = getPremiumPricing();
  const transactionId =
    typeof session.payment_intent === 'string'
      ? session.payment_intent
      : session.id;

  const subscription = await activatePremium(userId, {
    planName: pricing.name,
    amount: PREMIUM_AMOUNT,
    currency: pricing.currency,
    paymentProvider: 'stripe',
    transactionId,
    stripeSessionId: session.id,
    purchaseDate,
    days: PREMIUM_DAYS,
  });

  const transaction = await insertTransaction({
    userId,
    plan: 'premium',
    status: 'completed',
    amount: PREMIUM_AMOUNT,
    currency: pricing.currency,
    paymentProvider: 'stripe',
    transactionId,
    stripeSessionId: session.id,
    purchaseDate,
  });

  return { alreadyProcessed: false, subscription, transaction };
}

export async function handleStripeWebhook(rawBody, signature) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!secret) {
    throw new Error('STRIPE_WEBHOOK_SECRET not configured');
  }

  const stripe = getStripe();
  const event = stripe.webhooks.constructEvent(rawBody, signature, secret);

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    await fulfillCheckoutSession(session.id);
  }

  return event.type;
}
