import https from 'https';

const FROM_NAME = process.env.NUTRIFLEX_FROM_NAME?.trim() || 'NutriFlex';
const FROM_EMAIL =
  process.env.NUTRIFLEX_FROM_EMAIL?.trim() || 'onboarding@resend.dev';
const RESEND_TIMEOUT_MS = 15000;

export function isEmailConfigured() {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

export function isSandboxSender() {
  return FROM_EMAIL.endsWith('@resend.dev');
}

function buildContent(code, purpose) {
  let subject = 'NutriFlex — Your sign-in verification code';
  let intro = 'Your NutriFlex verification code:';

  if (purpose === 'register' || purpose === 'signup') {
    subject = 'NutriFlex — Verify your email to create your account';
    intro = 'Your NutriFlex verification code:';
  } else if (purpose === 'reset') {
    subject = 'NutriFlex — Password reset code';
    intro = 'Use this code to reset your NutriFlex password:';
  }

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #e8e8e8;border-radius:12px">
      <h2 style="color:#43A047;margin:0 0 8px">NutriFlex</h2>
      <p style="color:#444;margin:0 0 16px">${intro}</p>
      <p style="font-size:32px;font-weight:800;letter-spacing:8px;color:#0288D1;margin:16px 0">${code}</p>
      <p style="color:#444">This code expires in <strong>10 minutes</strong>.</p>
      <p style="color:#888;font-size:13px;margin-top:24px">If you did not request this, ignore this email.</p>
    </div>
  `;

  return { subject, html };
}

function normalizeRecipient(email) {
  return (email || '').toLowerCase().trim();
}

function classifyResendError(status, message) {
  if (status === 401 || status === 403) {
    if (message?.includes('API key') || status === 401) return 'api_key';
    if (message?.includes('testing emails') || message?.includes('verify a domain')) return 'sandbox';
    return 'api_key';
  }
  if (status === 422) return 'validation';
  return 'provider';
}

function sendViaResendHttps(apiKey, from, recipient, subject, html) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify({
      from,
      to: [recipient],
      subject,
      html,
    });

    const req = https.request(
      {
        hostname: 'api.resend.com',
        path: '/emails',
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(payload),
        },
        timeout: RESEND_TIMEOUT_MS,
      },
      (res) => {
        let body = '';
        res.on('data', (chunk) => {
          body += chunk;
        });
        res.on('end', () => {
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve({ ok: true });
            return;
          }
          let message = `Resend error ${res.statusCode}`;
          try {
            const parsed = JSON.parse(body);
            message = parsed.message || message;
          } catch {
            /* ignore */
          }
          const kind = classifyResendError(res.statusCode, message);
          const err = new Error(message);
          err.kind = kind;
          err.status = res.statusCode;
          reject(err);
        });
      },
    );

    req.on('error', (e) => {
      e.kind = 'network';
      reject(e);
    });
    req.on('timeout', () => {
      req.destroy();
      const e = new Error('Resend request timed out');
      e.kind = 'network';
      reject(e);
    });
    req.write(payload);
    req.end();
  });
}

async function sendViaResendFetch(apiKey, from, recipient, subject, html) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), RESEND_TIMEOUT_MS);
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to: [recipient], subject, html }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const message = err.message || `Resend error ${res.status}`;
      const e = new Error(message);
      e.kind = classifyResendError(res.status, message);
      e.status = res.status;
      throw e;
    }
  } finally {
    clearTimeout(timer);
  }
}

async function sendViaResend(toEmail, subject, html) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) throw new Error('RESEND_API_KEY not configured');

  const recipient = normalizeRecipient(toEmail);
  const from = `${FROM_NAME} <${FROM_EMAIL}>`;

  console.log('Sending OTP to:', recipient);
  console.log('[NutriFlex] Resend payload →', JSON.stringify({ from, to: [recipient] }));

  try {
    await sendViaResendFetch(apiKey, from, recipient, subject, html);
  } catch (fetchErr) {
    if (fetchErr.name === 'AbortError') {
      fetchErr.message = 'Resend request timed out';
      fetchErr.kind = 'network';
    }
    console.warn('[NutriFlex] Resend fetch failed, retrying via HTTPS:', fetchErr.message);
    await sendViaResendHttps(apiKey, from, recipient, subject, html);
  }
}

function deliveryNoteForFailure(error) {
  if (error.kind === 'api_key') {
    return 'Email service misconfigured (check RESEND_API_KEY). Use the verification code shown below.';
  }
  if (error.kind === 'sandbox') {
    return 'Resend sandbox cannot deliver to this address yet. Verify a domain or use the code below.';
  }
  if (error.kind === 'network') {
    return 'Email could not be sent (network). Use the verification code shown below.';
  }
  return 'Email could not be delivered. Use the verification code shown below.';
}

export async function sendVerificationEmail(toEmail, code, purpose) {
  const recipient = normalizeRecipient(toEmail);
  const { subject, html } = buildContent(code, purpose);

  if (!isEmailConfigured()) {
    console.log('Sending OTP to:', recipient);
    console.log(`[NutriFlex] RESEND_API_KEY missing — dev code for ${recipient}: ${code}`);
    return {
      sent: false,
      devCode: code,
      deliveryNote: 'Email not configured — enter the verification code shown below.',
      failureKind: 'not_configured',
    };
  }

  try {
    await sendViaResend(recipient, subject, html);
    console.log(`[NutriFlex] OTP delivered to ${recipient}`);
    return { sent: true };
  } catch (e) {
    console.warn(`[NutriFlex] Email delivery failed for ${recipient}:`, e.message, `(kind: ${e.kind || 'unknown'})`);
    return {
      sent: false,
      devCode: code,
      deliveryNote: deliveryNoteForFailure(e),
      failureKind: e.kind || 'provider',
    };
  }
}
