import { signToken } from '../middleware/auth.js';
import {
  createUser,
  findUserByEmail,
  publicUser,
  updateUser,
} from '../services/usersRepo.js';
import {
  comparePassword,
  hashPassword,
  isValidEmail,
  isValidOtp,
  issueOtp,
  normalizeEmail,
  normalizePurpose,
  OTP_TTL_MS,
  verifyOtp,
} from '../services/otpService.js';
import { isEmailConfigured } from '../services/emailService.js';

function ok(res, status, message, data = {}) {
  return res.status(status).json({ success: true, message, data });
}

function fail(res, status, error) {
  return res.status(status).json({ success: false, error });
}

function handleError(res, e, label) {
  console.error(label, e);
  const status = e.status || 500;
  return fail(res, status, e.message || 'Something went wrong');
}

function validateCredentials(password) {
  if (!password || password.length < 6) {
    return 'Password must be at least 6 characters';
  }
  return null;
}

/** Simple register — no OTP. Email is saved in MongoDB; sign-in uses verification code. */
export async function registerDirect(req, res) {
  try {
    const { name, email, password } = req.body;
    if (!name?.trim() || !email?.trim() || !password) {
      return fail(res, 400, 'name, email, and password are required');
    }
    if (!isValidEmail(email)) return fail(res, 400, 'Enter a valid email address');

    const credErr = validateCredentials(password);
    if (credErr) return fail(res, 400, credErr);

    const normalized = normalizeEmail(email);
    if (await findUserByEmail(normalized)) {
      return fail(res, 409, 'This email is already registered. Sign in instead.');
    }

    const user = await createUser({
      name: name.trim(),
      email: normalized,
      passwordHash: await hashPassword(password),
    });
    const token = signToken(user.id);

    return res.status(201).json({
      token,
      user: publicUser(user),
      message: 'Account created — welcome to NutriFlex',
    });
  } catch (e) {
    return handleError(res, e, 'registerDirect');
  }
}

export async function sendOtp(req, res) {
  try {
    const { action, email, password, name } = req.body;
    const purpose = normalizePurpose(action);

    if (!purpose) return fail(res, 400, 'action must be "signup" or "login"');
    if (!email?.trim() || !password) {
      return fail(res, 400, 'email and password are required');
    }
    if (!isValidEmail(email)) return fail(res, 400, 'Enter a valid email address');

    const credErr = validateCredentials(password);
    if (credErr) return fail(res, 400, credErr);

    const normalized = normalizeEmail(email);
    console.log('[sendOtp] recipient from request body:', normalized);

    if (purpose === 'signup') {
      if (!name?.trim()) return fail(res, 400, 'name is required for signup');
      if (await findUserByEmail(normalized)) {
        return fail(res, 409, 'This email is already registered. Sign in instead.');
      }

      const passwordHash = await hashPassword(password);
      const result = await issueOtp({
        email: normalized,
        purpose,
        passwordHash,
        name: name.trim(),
      });

      return ok(res, 200, result.emailSent
        ? `NutriFlex verification code sent to ${normalized}`
        : result.deliveryNote || `Verification code ready — enter the 6-digit code below`, {
        email: normalized,
        action: 'signup',
        expiresIn: result.expiresIn,
        emailConfigured: isEmailConfigured(),
        ...(result.code && !result.emailSent ? { devCode: result.code } : {}),
        ...(result.deliveryNote ? { deliveryNote: result.deliveryNote } : {}),
      });
    }

    const user = await findUserByEmail(normalized);
    if (!user || !(await comparePassword(password, user.passwordHash))) {
      return fail(res, 401, 'Invalid email or password');
    }

    const result = await issueOtp({ email: normalized, purpose: 'login' });

    return ok(res, 200, result.emailSent
      ? `NutriFlex sign-in code sent to ${normalized}`
      : result.deliveryNote || `Verification code ready — enter the 6-digit code below`, {
      email: normalized,
      action: 'login',
      expiresIn: result.expiresIn,
      emailConfigured: isEmailConfigured(),
      ...(result.code && !result.emailSent ? { devCode: result.code } : {}),
      ...(result.deliveryNote ? { deliveryNote: result.deliveryNote } : {}),
    });
  } catch (e) {
    return handleError(res, e, 'sendOtp');
  }
}

export async function verifyOtpHandler(req, res) {
  try {
    const { action, email, otp } = req.body;
    const purpose = normalizePurpose(action);

    if (!purpose) return fail(res, 400, 'action must be "signup" or "login"');
    if (!email || !otp) return fail(res, 400, 'email and otp are required');
    if (!isValidEmail(email)) return fail(res, 400, 'Enter a valid email address');
    if (!isValidOtp(otp)) return fail(res, 400, 'OTP must be a 6-digit code');

    const normalized = normalizeEmail(email);
    const check = await verifyOtp({ email: normalized, purpose, code: otp });
    if (!check.ok) return fail(res, 400, check.error);

    if (purpose === 'signup') {
      if (await findUserByEmail(normalized)) {
        return fail(res, 409, 'Account already exists. Sign in instead.');
      }

      const user = await createUser({
        name: check.name,
        email: normalized,
        passwordHash: check.passwordHash,
      });

      const token = signToken(user.id);
      return ok(res, 201, 'Email verified — welcome to NutriFlex', {
        token,
        user: publicUser(user),
        action: 'signup',
      });
    }

    const user = await findUserByEmail(normalized);
    if (!user) return fail(res, 404, 'Account not found');

    const token = signToken(user.id);
    return ok(res, 200, 'Signed in successfully', {
      token,
      user: publicUser(user),
      action: 'login',
    });
  } catch (e) {
    return handleError(res, e, 'verifyOtp');
  }
}

export async function resendOtp(req, res) {
  try {
    const { action, email, password, name } = req.body;
    const purpose = normalizePurpose(action);

    if (!purpose) return fail(res, 400, 'action must be "signup" or "login"');
    if (!email?.trim() || !password) {
      return fail(res, 400, 'email and password are required');
    }
    if (!isValidEmail(email)) return fail(res, 400, 'Enter a valid email address');

    const credErr = validateCredentials(password);
    if (credErr) return fail(res, 400, credErr);

    const normalized = normalizeEmail(email);
    console.log('[resendOtp] recipient from request body:', normalized);

    if (purpose === 'signup') {
      if (!name?.trim()) return fail(res, 400, 'name is required for signup');
      if (await findUserByEmail(normalized)) {
        return fail(res, 409, 'This email is already registered. Sign in instead.');
      }

      const passwordHash = await hashPassword(password);
      const result = await issueOtp({
        email: normalized,
        purpose,
        passwordHash,
        name: name.trim(),
      });

      return ok(res, 200, result.emailSent
        ? `New NutriFlex code sent to ${normalized}`
        : result.deliveryNote || `New verification code ready — enter it below`, {
        email: normalized,
        action: 'signup',
        expiresIn: result.expiresIn,
        resent: true,
        emailConfigured: isEmailConfigured(),
        ...(result.code && !result.emailSent ? { devCode: result.code } : {}),
        ...(result.deliveryNote ? { deliveryNote: result.deliveryNote } : {}),
      });
    }

    const user = await findUserByEmail(normalized);
    if (!user || !(await comparePassword(password, user.passwordHash))) {
      return fail(res, 401, 'Invalid email or password');
    }

    const result = await issueOtp({ email: normalized, purpose: 'login' });

    return ok(res, 200, result.emailSent
      ? `New NutriFlex code sent to ${normalized}`
      : result.deliveryNote || `New verification code ready — enter it below`, {
      email: normalized,
      action: 'login',
      expiresIn: result.expiresIn,
      resent: true,
      emailConfigured: isEmailConfigured(),
      ...(result.code && !result.emailSent ? { devCode: result.code } : {}),
      ...(result.deliveryNote ? { deliveryNote: result.deliveryNote } : {}),
    });
  } catch (e) {
    return handleError(res, e, 'resendOtp');
  }
}

const RESET_SENT_MSG =
  'If this email is registered, a NutriFlex password reset code has been sent.';

export async function forgotPassword(req, res) {
  try {
    const { email } = req.body;
    if (!email?.trim()) return fail(res, 400, 'email is required');
    if (!isValidEmail(email)) return fail(res, 400, 'Enter a valid email address');

    const normalized = normalizeEmail(email);
    const user = await findUserByEmail(normalized);

    if (user) {
      const result = await issueOtp({ email: normalized, purpose: 'reset' });
      return ok(res, 200, result.emailSent
        ? RESET_SENT_MSG
        : `Email not configured — dev code: ${result.code}`, {
        email: normalized,
        action: 'reset',
        expiresIn: result.expiresIn,
        emailConfigured: isEmailConfigured(),
        ...(result.code && !result.emailSent ? { devCode: result.code } : {}),
      });
    }

    return ok(res, 200, RESET_SENT_MSG, {
      email: normalized,
      action: 'reset',
      expiresIn: Math.floor(OTP_TTL_MS / 1000),
      emailConfigured: isEmailConfigured(),
    });
  } catch (e) {
    return handleError(res, e, 'forgotPassword');
  }
}

export async function resetPasswordHandler(req, res) {
  try {
    const { email, otp, newPassword } = req.body;
    if (!email?.trim() || !otp || !newPassword) {
      return fail(res, 400, 'email, otp, and newPassword are required');
    }
    if (!isValidEmail(email)) return fail(res, 400, 'Enter a valid email address');
    if (!isValidOtp(otp)) return fail(res, 400, 'OTP must be a 6-digit code');

    const credErr = validateCredentials(newPassword);
    if (credErr) return fail(res, 400, credErr);

    const normalized = normalizeEmail(email);
    const check = await verifyOtp({ email: normalized, purpose: 'reset', code: otp });
    if (!check.ok) return fail(res, 400, check.error);

    const user = await findUserByEmail(normalized);
    if (!user) return fail(res, 404, 'Account not found');

    await updateUser(user.id, { passwordHash: await hashPassword(newPassword) });
    const token = signToken(user.id);
    return ok(res, 200, 'Password reset successfully — you are now signed in', {
      token,
      user: publicUser(user),
      action: 'reset',
    });
  } catch (e) {
    return handleError(res, e, 'resetPassword');
  }
}

export async function resendResetOtp(req, res) {
  try {
    const { email } = req.body;
    if (!email?.trim()) return fail(res, 400, 'email is required');
    if (!isValidEmail(email)) return fail(res, 400, 'Enter a valid email address');

    const normalized = normalizeEmail(email);
    const user = await findUserByEmail(normalized);

    if (user) {
      const result = await issueOtp({ email: normalized, purpose: 'reset' });
      return ok(res, 200, result.emailSent
        ? `New NutriFlex reset code sent to ${normalized}`
        : `Email not configured — dev code: ${result.code}`, {
        email: normalized,
        action: 'reset',
        expiresIn: result.expiresIn,
        resent: true,
        emailConfigured: isEmailConfigured(),
        ...(result.code && !result.emailSent ? { devCode: result.code } : {}),
      });
    }

    return ok(res, 200, RESET_SENT_MSG, {
      email: normalized,
      action: 'reset',
      expiresIn: Math.floor(OTP_TTL_MS / 1000),
      resent: true,
      emailConfigured: isEmailConfigured(),
    });
  } catch (e) {
    return handleError(res, e, 'resendResetOtp');
  }
}

export { OTP_TTL_MS };
