import { Router } from 'express';
import { authRequired } from '../middleware/auth.js';
import { requireMongo } from '../middleware/requireMongo.js';
import { findUserById, updateUser } from '../services/usersRepo.js';
import { comparePassword, hashPassword, isValidEmail } from '../services/otpService.js';
import {
  sendOtp,
  verifyOtpHandler,
  forgotPassword,
  resetPasswordHandler,
  resendResetOtp,
} from '../controllers/authOtpController.js';

const router = Router();

async function runController(handler, body) {
  let captured = { code: 500, body: { success: false, error: 'Unknown error' } };
  const fakeRes = {
    status(code) {
      return {
        json(b) {
          captured = { code, body: b };
        },
      };
    },
  };
  await handler({ body }, fakeRes);
  return captured;
}

router.use(requireMongo);

router.post('/register', async (req, res) => {
  const { code, body } = await runController(sendOtp, { ...req.body, action: 'signup' });
  if (!body.success) return res.status(code).json({ error: body.error });
  return res.json({
    requiresVerification: true,
    message: body.message,
    email: body.data.email,
    emailConfigured: body.data.emailConfigured,
    ...(body.data.devCode ? { devCode: body.data.devCode } : {}),
    ...(body.data.deliveryNote ? { deliveryNote: body.data.deliveryNote } : {}),
  });
});

router.post('/register/verify', async (req, res) => {
  const { code, body } = await runController(verifyOtpHandler, {
    ...req.body,
    action: 'signup',
    otp: req.body.code,
  });
  if (!body.success) return res.status(code).json({ error: body.error });
  return res.status(201).json({
    token: body.data.token,
    user: body.data.user,
    message: body.message,
    ...(body.data.devCode ? { devCode: body.data.devCode } : {}),
  });
});

router.post('/login', async (req, res) => {
  const { code, body } = await runController(sendOtp, { ...req.body, action: 'login' });
  if (!body.success) return res.status(code).json({ error: body.error });
  return res.json({
    requiresVerification: true,
    message: body.message,
    email: body.data.email,
    emailConfigured: body.data.emailConfigured,
    ...(body.data.devCode ? { devCode: body.data.devCode } : {}),
    ...(body.data.deliveryNote ? { deliveryNote: body.data.deliveryNote } : {}),
  });
});

router.post('/login/verify', async (req, res) => {
  const { code, body } = await runController(verifyOtpHandler, {
    ...req.body,
    action: 'login',
    otp: req.body.code,
  });
  if (!body.success) return res.status(code).json({ error: body.error });
  return res.json({
    token: body.data.token,
    user: body.data.user,
    message: body.message,
  });
});

router.post('/logout', (_req, res) => {
  res.json({ message: 'Logged out. Clear token on client.' });
});

router.post('/forgot-password', async (req, res) => {
  const { code, body } = await runController(forgotPassword, req.body);
  if (!body.success) return res.status(code).json({ error: body.error });
  return res.json({
    message: body.message,
    email: body.data.email,
    expiresIn: body.data.expiresIn,
    emailConfigured: body.data.emailConfigured,
    ...(body.data.devCode ? { devCode: body.data.devCode } : {}),
  });
});

router.post('/reset-password', async (req, res) => {
  const { code, body } = await runController(resetPasswordHandler, req.body);
  if (!body.success) return res.status(code).json({ error: body.error });
  return res.json({
    message: body.message,
    token: body.data.token,
    user: body.data.user,
  });
});

router.post('/resend-reset', async (req, res) => {
  const { code, body } = await runController(resendResetOtp, req.body);
  if (!body.success) return res.status(code).json({ error: body.error });
  return res.json({
    message: body.message,
    email: body.data.email,
    expiresIn: body.data.expiresIn,
    resent: true,
    ...(body.data.devCode ? { devCode: body.data.devCode } : {}),
  });
});

router.post('/change-password', authRequired, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current and new password required' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters' });
    }

    const user = await findUserById(req.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (!(await comparePassword(currentPassword, user.passwordHash))) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    await updateUser(user.id, { passwordHash: await hashPassword(newPassword) });
    res.json({ message: 'Password updated successfully' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
