const env = require('../config/environment');
const logger = require('../utils/logger');

// ---------------------------------------------------------------------------
// Transactional email via the Resend HTTP API (no extra dependency, so it
// works cleanly on serverless). When RESEND_API_KEY is not configured the
// mailer degrades gracefully: it logs the message instead of sending and
// reports `delivered: false`, so auth flows never break because email is
// unavailable. Callers must treat email as best-effort.
// ---------------------------------------------------------------------------

const RESEND_API_URL = 'https://api.resend.com/emails';

// Small in-memory ring buffer of the most recent messages the mailer was
// asked to deliver (sent or logged). Lets integration tests read emailed
// codes without a real mailbox; capped so it never grows in production.
const outbox = [];
function recordOutbox(entry) {
  outbox.push(entry);
  if (outbox.length > 10) outbox.shift();
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isConfigured() {
  return Boolean(env.mail && env.mail.isConfigured);
}

async function sendMail({ to, subject, html, text }) {
  const recipient = String(to || '').trim();
  if (!recipient) return { delivered: false, reason: 'no_recipient' };

  recordOutbox({ to: recipient, subject, text: text || '', at: new Date().toISOString() });

  if (!isConfigured()) {
    logger.info('Email not configured (RESEND_API_KEY missing); message logged instead of sent', {
      to: recipient,
      subject,
    });
    return { delivered: false, reason: 'not_configured' };
  }

  try {
    const res = await fetch(RESEND_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.mail.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.mail.from,
        to: recipient,
        subject,
        html,
        text: text || subject,
      }),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      logger.error('Email delivery failed', {
        to: recipient,
        status: res.status,
        detail: detail.slice(0, 300),
      });
      return { delivered: false, reason: 'provider_error' };
    }
    return { delivered: true };
  } catch (err) {
    logger.error('Email delivery threw', { to: recipient, error: err && err.message });
    return { delivered: false, reason: 'network_error' };
  }
}

function layout({ title, intro, bodyHtml, footer }) {
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(title)}</title></head>
<body style="margin:0;padding:0;background:#f6f1e7;font-family:Arial,Helvetica,sans-serif;color:#3a2c1c;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f1e7;padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="520" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #e5d9bd;border-radius:12px;overflow:hidden;">
        <tr><td style="background:#5b3a1e;padding:18px 24px;">
          <div style="color:#f3e5c0;font-size:15px;font-weight:bold;letter-spacing:0.4px;">School Management System</div>
        </td></tr>
        <tr><td style="padding:24px;">
          <h1 style="margin:0 0 10px;font-size:20px;color:#5b3a1e;">${escapeHtml(title)}</h1>
          <p style="margin:0 0 16px;font-size:14px;line-height:1.55;">${intro}</p>
          ${bodyHtml}
        </td></tr>
        <tr><td style="padding:0 24px 24px;">
          <p style="margin:0;font-size:12px;line-height:1.5;color:#8a7a5c;">${footer}</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
}

function codeBlock(code) {
  return `<div style="margin:8px 0 18px;padding:16px;background:#fbf7ec;border:1px dashed #c9a227;border-radius:10px;text-align:center;">
    <div style="font-size:26px;font-weight:bold;letter-spacing:4px;color:#5b3a1e;">${escapeHtml(code)}</div>
  </div>`;
}

async function sendPasswordResetEmail({ to, name, code }) {
  const firstName = escapeHtml(String(name || '').split(' ')[0] || 'there');
  return sendMail({
    to,
    subject: 'Your School Management System password reset code',
    html: layout({
      title: 'Reset your password',
      intro: `Hello ${firstName}, use the reset code below to set a new password for your school account. The code expires in 15 minutes.`,
      bodyHtml: codeBlock(code),
      footer: 'If you did not request this code, you can safely ignore this email. Your password will not change.',
    }),
    text: `Hello ${firstName},\n\nYour School Management System password reset code is: ${code}\n\nIt expires in 15 minutes. If you did not request this code, ignore this email.`,
  });
}

async function sendVerificationEmail({ to, name, verifyUrl }) {
  const firstName = escapeHtml(String(name || '').split(' ')[0] || 'there');
  return sendMail({
    to,
    subject: 'Verify your School Management System account',
    html: layout({
      title: 'Verify your email address',
      intro: `Hello ${firstName}, welcome to the School Management System. Please confirm your email address to activate your account. The link expires in 24 hours.`,
      bodyHtml: `<div style="margin:8px 0 18px;">
        <a href="${escapeHtml(verifyUrl)}" style="display:inline-block;padding:12px 26px;background:#5b3a1e;color:#f3e5c0;text-decoration:none;border-radius:8px;font-size:14px;font-weight:bold;">Verify my account</a>
      </div>
      <p style="margin:0;font-size:12px;color:#8a7a5c;word-break:break-all;">If the button does not work, copy this link: ${escapeHtml(verifyUrl)}</p>`,
      footer: 'If you did not create this account, you can safely ignore this email.',
    }),
    text: `Hello ${firstName},\n\nVerify your School Management System account by opening this link (expires in 24 hours):\n${verifyUrl}\n\nIf you did not create this account, ignore this email.`,
  });
}

async function sendTwoFactorEmail({ to, name, code }) {
  const firstName = escapeHtml(String(name || '').split(' ')[0] || 'there');
  return sendMail({
    to,
    subject: 'Your School Management System sign-in code',
    html: layout({
      title: 'Your sign-in code',
      intro: `Hello ${firstName}, use this sign-in code to finish signing in. It expires in 10 minutes.`,
      bodyHtml: codeBlock(code),
      footer: 'If you did not try to sign in, change your password immediately and contact School Administration.',
    }),
    text: `Hello ${firstName},\n\nYour School Management System sign-in code is: ${code}\n\nIt expires in 10 minutes. If you did not try to sign in, change your password immediately.`,
  });
}

module.exports = {
  isConfigured,
  sendMail,
  sendPasswordResetEmail,
  sendVerificationEmail,
  sendTwoFactorEmail,
  outbox,
};
