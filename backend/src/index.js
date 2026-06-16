import { validateEnv } from './config/envValidation.js';
import express from 'express';
import cors from 'cors';
import healthRoutes from './routes/health.js';
import workoutRoutes from './routes/workout.js';
import authRoutes from './routes/auth.js';
import authV1Routes from './routes/authV1.js';
import userRoutes from './routes/user.js';
import progressRoutes from './routes/progress.js';
import dietRoutes from './routes/diet.js';
import planRoutes from './routes/plan.js';
import chatRoutes from './routes/chat.js';
import notificationRoutes from './routes/notifications.js';
import subscriptionRoutes from './routes/subscription.js';
import { loadDataset } from './services/datasetLoader.js';
import { initMlWorker, isWorkoutModelAvailable } from './services/mlWorker.js';
import { openaiConfigured, aiDietConfigured, getDietProviderLabel } from './services/openaiService.js';
import { isFcmConfigured } from './services/cloudPush.js';
import { startPushScheduler } from './services/pushScheduler.js';
import { connectMongo, isMongoConfigured, isMongoConnected } from './services/mongo.js';
import { isEmailConfigured } from './services/emailService.js';
import { handleStripeWebhook } from './services/stripeService.js';

validateEnv();

const app = express();
const DEFAULT_PORT = Number(process.env.PORT) || 3001;

app.use(cors({ origin: true }));

app.post('/api/subscription/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  try {
    const signature = req.headers['stripe-signature'];
    if (!signature) return res.status(400).send('Missing stripe-signature');
    const eventType = await handleStripeWebhook(req.body, signature);
    res.json({ received: true, type: eventType });
  } catch (e) {
    console.error('Stripe webhook error:', e.message);
    res.status(400).send(`Webhook Error: ${e.message}`);
  }
});

app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

app.get('/', (_req, res) => {
  res.json({
    name: 'NutriFlex API',
    version: '2.0.0',
    endpoints: {
      auth:
        'POST /api/v1/auth/send-otp | verify-otp | resend-otp | forgot-password | reset-password (legacy: /api/auth/*)',
      user: 'GET|PUT /api/user/profile | GET|PUT /api/user/daily-state',
      health: 'POST /api/health/calculate',
      workout: 'POST /api/workout/recommend',
      progress: 'GET /api/progress/history | summary, POST /api/progress/entry',
      diet: 'POST /api/diet/generate',
      plan: 'POST /api/plan/assemble',
      chat: 'POST /api/chat/message',
      notifications:
        'GET|PUT /api/notifications/prefs | POST register-token | test-push | GET status',
      subscription: 'GET /api/subscription/plans | status | features, POST /checkout | /confirm | Stripe webhook',
    },
  });
});

app.get('/api/health', (_req, res) =>
  res.json({
    status: 'ok',
    version: '2.0.0',
    api: 'full',
    openai: openaiConfigured(),
    mongoConfigured: isMongoConfigured(),
    mongoConnected: isMongoConnected(),
    emailDelivery: isEmailConfigured(),
    dataStore: isMongoConnected() ? 'mongodb' : 'unavailable',
    collections: isMongoConnected()
      ? ['users', 'progress', 'chats', 'notifications', 'push_tokens', 'subscriptions', 'subscription_transactions', 'verification_codes', 'chat_daily_usage']
      : [],
  }),
);

app.use('/api/v1/auth', authV1Routes);
app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);
app.use('/api/health', healthRoutes);
app.use('/api/workout', workoutRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/diet', dietRoutes);
app.use('/api/plan', planRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/subscription', subscriptionRoutes);

app.use((err, _req, res, next) => {
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request payload too large. Try again or contact support.' });
  }
  next(err);
});

const dietProvider = getDietProviderLabel();
console.log(`Diet AI provider: ${dietProvider} (AI_DIET_PROVIDER=${process.env.AI_DIET_PROVIDER || 'auto'})`);

if (dietProvider === 'groq') {
  console.log('Groq AI: active — OpenAI will NOT be called for diet (no 429 quota errors)');
} else if (dietProvider === 'openai') {
  if (openaiConfigured()) console.log('OpenAI: active for diet (ChatGPT)');
  else console.warn('OpenAI: key missing');
} else {
  console.warn('No AI diet key — add GROQ_API_KEY (gsk_...) or fix OPENAI billing');
}

if (openaiConfigured() && dietProvider === 'groq') {
  console.log('OpenAI key present but skipped for diet (using Groq). Chat may still use OpenAI unless quota fails.');
}
if (!aiDietConfigured()) {
  console.warn('AI diet unavailable — set GROQ_API_KEY or OPENAI_API_KEY in backend/.env');
}

if (isFcmConfigured()) {
  console.log('Firebase FCM: service account found');
} else {
  console.warn(
    'Firebase FCM: not configured — add firebase/service-account.json (see firebase/FCM_SETUP.md)',
  );
}

try {
  const data = loadDataset();
  console.log(`Dataset loaded: ${data.length} records`);
} catch (e) {
  console.warn('WARNING:', e.message);
  console.warn('Run: cd backend && npm install && npm run import-data');
}

function startServer(port) {
  const server = app.listen(port, '0.0.0.0', () => {
    console.log(`NutriFlex API running at http://localhost:${port}`);
    if (port !== DEFAULT_PORT) {
      console.log(`(Port ${DEFAULT_PORT} was busy — update src/services/api.ts if needed)`);
    }
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`\nPort ${port} is already in use. Stop old NutriFlex backend instances:`);
      console.error('  netstat -ano | findstr :3001');
      console.error('  taskkill /PID <pid> /F');
      console.error('Then run: npm start\n');
      process.exit(1);
    } else {
      console.error(err);
      process.exit(1);
    }
  });
}

(async () => {
  if (isMongoConfigured()) {
    try {
      await connectMongo();
      if (isFcmConfigured()) {
        startPushScheduler();
      }
    } catch (e) {
      console.error('MongoDB connection failed:', e.message);
      process.exit(1);
    }
  } else {
    console.warn('MONGODB_URI missing — auth will return 503 until configured');
  }

  if (isWorkoutModelAvailable()) {
    try {
      await initMlWorker();
    } catch (e) {
      console.error('Fatal: ML inference worker failed to start:', e.message);
      process.exit(1);
    }
  } else {
    console.warn('Workout ML model missing — POST /api/workout/recommend will fail until: cd backend && npm run train-ml');
  }

  const mail = isEmailConfigured();
  const fromEmail = process.env.NUTRIFLEX_FROM_EMAIL?.trim() || 'onboarding@resend.dev';
  if (mail) {
    console.log('NutriFlex email: configured (verification codes sent to user inboxes)');
    if (fromEmail.endsWith('@resend.dev')) {
      console.warn(
        'Resend sandbox (onboarding@resend.dev): OTP only delivers to your Resend account email until you verify a domain — see docs/OTP_AUTH.md',
      );
    }
  } else {
    console.warn('NutriFlex email not set — add RESEND_API_KEY (see docs/EMAIL_SETUP.md)');
  }
  startServer(DEFAULT_PORT);
})();
