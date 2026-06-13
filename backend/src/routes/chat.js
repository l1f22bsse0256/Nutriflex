import { Router } from 'express';
import { authRequired } from '../middleware/auth.js';
import { requireMongo } from '../middleware/requireMongo.js';
import { findUserById } from '../services/usersRepo.js';
import { getChatMessages, saveChatMessages } from '../services/chatRepo.js';
import { chatReply } from '../services/openaiService.js';
import { buildChatContext } from '../services/chatContextService.js';

const router = Router();
router.use(requireMongo);

router.post('/message', authRequired, async (req, res) => {
  try {
    const { message } = req.body;
    if (!message?.trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }
    const user = await findUserById(req.userId);
    const context = buildChatContext(user);
    const history = await getChatMessages(req.userId);
    const { reply, source } = await chatReply(req.userId, message.trim(), context, history);
    const updated = [
      ...history,
      { role: 'user', content: message.trim() },
      { role: 'assistant', content: reply },
    ].slice(-20);
    await saveChatMessages(req.userId, updated);
    res.json({ reply, source });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/history', authRequired, async (req, res) => {
  try {
    const messages = await getChatMessages(req.userId);
    res.json({ messages });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
