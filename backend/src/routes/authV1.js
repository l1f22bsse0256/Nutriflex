import { Router } from 'express';
import { requireMongo } from '../middleware/requireMongo.js';
import {
  sendOtp,
  verifyOtpHandler,
  resendOtp,
  forgotPassword,
  resetPasswordHandler,
  resendResetOtp,
} from '../controllers/authOtpController.js';

const router = Router();

router.use(requireMongo);

router.post('/send-otp', sendOtp);
router.post('/verify-otp', verifyOtpHandler);
router.post('/resend-otp', resendOtp);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPasswordHandler);
router.post('/resend-reset', resendResetOtp);

export default router;
