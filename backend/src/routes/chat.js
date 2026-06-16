import { Router } from 'express';
import { authRequired } from '../middleware/auth.js';
import { requireMongo } from '../middleware/requireMongo.js';
import { findUserById } from '../services/usersRepo.js';
import { getChatMessages, saveChatMessages } from '../services/chatRepo.js';
import { chatReply } from '../services/openaiService.js';
import { buildChatContext } from '../services/chatContextService.js';
import { assertChatAllowed } from '../services/premiumService.js';
import { incrementChatUsage, getChatUsageToday } from '../services/chatDailyUsageRepo.js';
import { getSubscription, isPremiumActive } from '../services/subscriptionsRepo.js';
import { FREE_CHAT_DAILY_LIMIT } from '../services/premiumService.js';

const router = Router();
router.use(requireMongo);

router.post('/message', authRequired, async (req, res) => {
  try {
    const { message } = req.body;
    if (!message?.trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }

    let chatMeta;
    try {
      chatMeta = await assertChatAllowed(req.userId);
    } catch (e) {
      return res.status(e.status || 403).json({
        error: e.message,
        code: e.code,
        limit: e.limit,
        used: e.used,
      });
    }

    const user = await findUserById(req.userId);
    const context = buildChatContext(user);
    const history = await getChatMessages(req.userId);
    const { reply, source } = await chatReply(req.userId, message.trim(), context, history);
    const now = new Date().toISOString();
    const updated = [
      ...history,
      { role: 'user', content: message.trim(), date: now },
      { role: 'assistant', content: reply, date: now },
    ].slice(-20);
    await saveChatMessages(req.userId, updated);

    if (!chatMeta.isPremium) {
      await incrementChatUsage(req.userId);
    }

    const subscription = await getSubscription(req.userId);
    const chatUsed = await getChatUsageToday(req.userId);

    res.json({
      reply,
      source,
      premium: isPremiumActive(subscription),
      chatUsage: {
        used: chatUsed,
        limit: isPremiumActive(subscription) ? null : FREE_CHAT_DAILY_LIMIT,
      },
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/history', authRequired, async (req, res) => {
  try {
    const messages = await getChatMessages(req.userId);
    const subscription = await getSubscription(req.userId);
    const chatUsed = await getChatUsageToday(req.userId);
    res.json({
      messages,
      premium: isPremiumActive(subscription),
      chatUsage: {
        used: chatUsed,
        limit: isPremiumActive(subscription) ? null : FREE_CHAT_DAILY_LIMIT,
      },
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
