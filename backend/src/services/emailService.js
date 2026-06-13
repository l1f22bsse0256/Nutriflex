const FROM_NAME = process.env.NUTRIFLEX_FROM_NAME?.trim() || 'NutriFlex';
const FROM_EMAIL =
  process.env.NUTRIFLEX_FROM_EMAIL?.trim() || 'onboarding@resend.dev';

export function isEmailConfigured() {
  return Boolean(process.env.RESEND_API_KEY?.trim());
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

async function sendViaResend(toEmail, subject, html) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) throw new Error('RESEND_API_KEY not configured');

  const recipient = normalizeRecipient(toEmail);
  const from = `${FROM_NAME} <${FROM_EMAIL}>`;

  console.log('Sending OTP to:', recipient);
  console.log('[NutriFlex] Resend payload →', JSON.stringify({ from, to: [recipient] }));

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from, to: [recipient], subject, html }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const msg = err.message || `Resend error ${res.status}`;
    if (res.status === 403 && msg.includes('testing emails')) {
      const e = new Error(
        `NutriFlex cannot deliver to ${recipient} yet. Verify a domain at resend.com/domains and set NUTRIFLEX_FROM_EMAIL=noreply@yourdomain.com in backend/.env`,
      );
      e.status = 503;
      throw e;
    }
    throw new Error(msg);
  }
}

export async function sendVerificationEmail(toEmail, code, purpose) {
  const recipient = normalizeRecipient(toEmail);
  const { subject, html } = buildContent(code, purpose);

  if (!isEmailConfigured()) {
    console.log('Sending OTP to:', recipient);
    console.log(`[NutriFlex] RESEND_API_KEY missing — dev code for ${recipient}: ${code}`);
    return { sent: false, devCode: code };
  }

  try {
    await sendViaResend(recipient, subject, html);
    console.log(`[NutriFlex] OTP delivered to ${recipient}`);
    return { sent: true };
  } catch (e) {
    console.warn(`[NutriFlex] Email delivery failed for ${recipient}:`, e.message);
    // Resend sandbox only delivers to verified emails — still allow signup with in-app code
    return {
      sent: false,
      devCode: code,
      deliveryNote:
        'Email could not be delivered to this address yet. Use the verification code shown below.',
    };
  }
}
