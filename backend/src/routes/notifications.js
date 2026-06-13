import { Router } from 'express';
import { authRequired } from '../middleware/auth.js';
import { requireMongo } from '../middleware/requireMongo.js';
import { getPrefs, savePrefs } from '../services/notificationsRepo.js';
import { getTokens, addToken } from '../services/pushTokensRepo.js';
import {
  isFcmConfigured,
  sendCloudPushToUser,
} from '../services/cloudPush.js';

const router = Router();
router.use(requireMongo);

router.get('/prefs', authRequired, async (req, res) => {
  try {
    const prefs = await getPrefs(req.userId);
    res.json({ prefs });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/status', authRequired, async (req, res) => {
  try {
    const tokens = await getTokens(req.userId);
    res.json({
      fcmConfigured: isFcmConfigured(),
      tokensRegistered: tokens.length,
      tokens: tokens.map((t) => ({
        platform: t.platform,
        provider: t.provider,
        updatedAt: t.updatedAt,
      })),
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/register-token', authRequired, async (req, res) => {
  try {
    const { token, platform, provider } = req.body;
    if (!token?.trim()) {
      return res.status(400).json({ error: 'Push token required' });
    }
    const saved = await addToken(req.userId, {
      token: token.trim(),
      platform,
      provider: provider === 'expo' ? 'expo' : 'fcm',
    });
    res.json({
      ok: true,
      count: saved.length,
      fcmConfigured: isFcmConfigured(),
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/test-push', authRequired, async (req, res) => {
  try {
    const result = await sendCloudPushToUser(req.userId, {
      title: 'NutriFlex cloud push',
      body: 'Firebase FCM / Expo push is working from your backend.',
      data: { screen: 'notifications' },
    });
    if (!result.sent) {
      return res.status(400).json({
        error: result.errors[0] || 'Could not send push',
        hint: 'Open Notifications on your phone, allow permission, and register token first.',
        fcmConfigured: isFcmConfigured(),
      });
    }
    res.json({ ok: true, sent: result.sent, fcmConfigured: isFcmConfigured() });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.put('/prefs', authRequired, async (req, res) => {
  try {
    const prefs = await savePrefs(req.userId, req.body);
    const tokens = await getTokens(req.userId);
    if (tokens.length) {
      await sendCloudPushToUser(req.userId, {
        title: 'Reminders updated',
        body: 'NutriFlex cloud reminders are synced with your preferences.',
        data: { screen: 'notifications' },
      }).catch(() => {});
    }
    res.json({ prefs });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
