const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const db = require('../config/database');
const env = require('../config/environment');
const userModel = require('../models/user.model');
const mailService = require('./mail.service');
const { recordAudit } = require('./audit.service');
const { AppError } = require('../middleware/errorHandler');
const { requireStrongPassword } = require('../validators/schemas');

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes
const DUMMY_BCRYPT_HASH = bcrypt.hashSync('SmsTimingShield#2026!Constant', 10);

function isCurrentlyLocked(lockedUntilStr) {
  if (!lockedUntilStr) return false;
  const iso = String(lockedUntilStr).includes('T')
    ? String(lockedUntilStr)
    : `${String(lockedUntilStr).replace(' ', 'T')}Z`;
  const ts = new Date(iso).getTime();
  return Number.isFinite(ts) && ts > Date.now();
}

async function loginWithPassword({ identifier, password, ipAddress = '' }) {
  const cleanIdent = String(identifier || '').trim();
  const userRow = await userModel.findByEmailOrUsername(cleanIdent);
  if (!userRow || !userRow.password_hash) {
    const joinReq = await db.get(
      `SELECT id, status, password_hash
       FROM student_registration_requests
       WHERE LOWER(email) = ?
       ORDER BY id DESC LIMIT 1`,
      [cleanIdent.toLowerCase()]
    );

    if (joinReq && joinReq.password_hash) {
      const reqMatch = await bcrypt.compare(String(password || ''), joinReq.password_hash);
      if (reqMatch && joinReq.status === 'pending') {
        throw new AppError(
          403,
          'Your student join proposal is awaiting Superadmin approval. You can sign in once it is accepted.'
        );
      }
      if (reqMatch && joinReq.status === 'rejected') {
        throw new AppError(
          403,
          'Your student join proposal was not approved by the Superadmin.'
        );
      }
    } else {
      // Perform constant-work dummy bcrypt comparison to eliminate username enumeration timing side-channels
      await bcrypt.compare(String(password || ''), DUMMY_BCRYPT_HASH);
    }

    await recordAudit({
      action: 'LOGIN_FAILED',
      targetType: 'identifier',
      targetId: '[REDACTED]',
      ipAddress,
    });
    throw new AppError(401, 'Invalid email/username or password.');
  }

  // Enforce per-account brute-force lockout before password verification
  if (isCurrentlyLocked(userRow.locked_until)) {
    await recordAudit({
      actorUserId: userRow.id,
      actorRole: userRow.role || '',
      action: 'LOGIN_BLOCKED_ACCOUNT_LOCKED',
      targetType: 'user',
      targetId: String(userRow.id),
      ipAddress,
    });
    throw new AppError(
      423,
      'This account is temporarily locked after repeated failed sign-in attempts. Please wait 15 minutes or contact School Administration.'
    );
  }

  const validPassword = await bcrypt.compare(String(password || ''), userRow.password_hash);
  if (!validPassword) {
    const prevAttempts = isCurrentlyLocked(userRow.locked_until)
      ? 0
      : Number(userRow.failed_login_attempts || 0);
    const nextAttempts = prevAttempts + 1;

    if (nextAttempts >= MAX_FAILED_ATTEMPTS) {
      const lockUntilIso = new Date(Date.now() + LOCKOUT_DURATION_MS)
        .toISOString()
        .slice(0, 19)
        .replace('T', ' ');
      await db.run(
        `UPDATE users
         SET failed_login_attempts = ?, locked_until = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [nextAttempts, lockUntilIso, userRow.id]
      );
      await recordAudit({
        actorUserId: userRow.id,
        actorRole: userRow.role || '',
        action: 'ACCOUNT_LOCKED_BRUTE_FORCE',
        targetType: 'user',
        targetId: String(userRow.id),
        ipAddress,
        metadata: { attempts: nextAttempts, lockedUntil: lockUntilIso },
      });
      throw new AppError(
        423,
        'Account locked for 15 minutes after 5 consecutive failed sign-in attempts.'
      );
    }

    await db.run(
      `UPDATE users SET failed_login_attempts = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [nextAttempts, userRow.id]
    );
    await recordAudit({
      actorUserId: userRow.id,
      actorRole: userRow.role || '',
      action: 'LOGIN_FAILED_WRONG_PASSWORD',
      targetType: 'user',
      targetId: String(userRow.id),
      ipAddress,
      metadata: { attempts: nextAttempts },
    });
    throw new AppError(401, 'Invalid email/username or password.');
  }

  if (userRow.status !== 'active') {
    await recordAudit({
      actorUserId: userRow.id,
      actorRole: userRow.role || '',
      action: 'LOGIN_REJECTED_INACTIVE',
      targetType: 'user',
      targetId: String(userRow.id),
      ipAddress,
    });
    throw new AppError(
      403,
      'Your account is currently inactive or suspended. Please contact School Administration.'
    );
  }

  if (!userRow.role) {
    throw new AppError(403, 'Your account does not have an assigned dashboard role yet.');
  }

  // New accounts must confirm their email address before they can sign in.
  // Existing accounts were grandfathered as verified by migration 022, and
  // Google/admin-created accounts are verified at creation, so this gate only
  // ever affects freshly approved self-registrations.
  if (!userRow.email_verified) {
    await recordAudit({
      actorUserId: userRow.id,
      actorRole: userRow.role || '',
      action: 'LOGIN_REJECTED_UNVERIFIED',
      targetType: 'user',
      targetId: String(userRow.id),
      ipAddress,
    });
    const err = new AppError(
      403,
      'Please verify your email address before signing in. Check your inbox for the verification link, or request a new one.'
    );
    err.code = 'EMAIL_NOT_VERIFIED';
    throw err;
  }

  await db.run(
    `UPDATE users
     SET failed_login_attempts = 0,
         locked_until = NULL,
         last_login_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [userRow.id]
  );

  const safeUser = userModel.toSafeSessionUser(userRow);
  await recordAudit({
    actorUserId: userRow.id,
    actorRole: userRow.role,
    action: 'LOGIN_SUCCESS',
    targetType: 'user',
    targetId: String(userRow.id),
    ipAddress,
  });

  return {
    user: safeUser,
    redirectTo: userModel.dashboardPathForRole(safeUser.role),
  };
}

async function requestPasswordReset({ email, ipAddress = '' }) {
  const userRow = await userModel.findByEmail(email);
  // Perform constant-time dummy hash even when user is absent to prevent account enumeration
  if (!userRow || userRow.status !== 'active') {
    await bcrypt.hash('dummy-reset-shield', 10);
    return { issued: false };
  }

  const rawCode = crypto.randomBytes(5).toString('hex').toUpperCase();
  const codeHash = await bcrypt.hash(rawCode, 10);
  const expiresIso = new Date(Date.now() + 15 * 60 * 1000)
    .toISOString()
    .slice(0, 19)
    .replace('T', ' ');

  await db.run(
    `UPDATE users
     SET password_reset_token_hash = ?,
         password_reset_expires_at = ?,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [codeHash, expiresIso, userRow.id]
  );

  await recordAudit({
    actorUserId: userRow.id,
    actorRole: userRow.role || '',
    action: 'PASSWORD_RESET_REQUESTED',
    targetType: 'user',
    targetId: String(userRow.id),
    ipAddress,
  });

  // Email the one-time code to the account owner (best-effort: a mail outage
  // must never break the reset flow, and the response never reveals the code).
  await mailService.sendPasswordResetEmail({
    to: userRow.email,
    name: userRow.full_name,
    code: rawCode,
  });

  return { issued: true, resetCodeInternal: rawCode };
}

async function confirmPasswordReset({ email, resetCode, newPassword, ipAddress = '' }) {
  const strongPassword = requireStrongPassword(newPassword, 'New password');

  const userRow = await userModel.findByEmail(email);
  if (!userRow || !userRow.password_reset_token_hash || !userRow.password_reset_expires_at) {
    await bcrypt.compare('DUMMY', DUMMY_BCRYPT_HASH);
    throw new AppError(400, 'Invalid or expired reset code.');
  }

  const expiresMs = new Date(
    String(userRow.password_reset_expires_at).replace(' ', 'T') + 'Z'
  ).getTime();
  if (Number.isNaN(expiresMs) || expiresMs < Date.now()) {
    throw new AppError(400, 'Reset code has expired. Please request a new one.');
  }

  const matches = await bcrypt.compare(
    String(resetCode || '').trim().toUpperCase(),
    userRow.password_reset_token_hash
  );
  if (!matches) {
    throw new AppError(400, 'Invalid or expired reset code.');
  }

  const newHash = await bcrypt.hash(strongPassword, 12);
  await db.withTransaction(async (tx) => {
    await tx.run(
      `UPDATE users
       SET password_hash = ?,
           password_reset_token_hash = NULL,
           password_reset_expires_at = NULL,
           failed_login_attempts = 0,
           locked_until = NULL,
           password_changed_at = CURRENT_TIMESTAMP,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [newHash, userRow.id]
    );
    // Revoke all existing active sessions for this user upon password reset
    await tx.run('DELETE FROM user_sessions WHERE user_id = ?', [userRow.id]);

    await recordAudit(
      {
        actorUserId: userRow.id,
        actorRole: userRow.role || '',
        action: 'PASSWORD_RESET_COMPLETED',
        targetType: 'user',
        targetId: String(userRow.id),
        ipAddress,
      },
      tx
    );
  });
}

// ---------------------------------------------------------------------------
// Email verification
// ---------------------------------------------------------------------------
const VERIFY_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

function hashToken(raw) {
  return crypto.createHash('sha256').update(String(raw)).digest('hex');
}

function tokenExpiryIso(ttlMs) {
  return new Date(Date.now() + ttlMs).toISOString().slice(0, 19).replace('T', ' ');
}

function isExpired(expiresAt) {
  if (!expiresAt) return true;
  const ts = new Date(String(expiresAt).replace(' ', 'T') + 'Z').getTime();
  return Number.isNaN(ts) || ts < Date.now();
}

// Issues a fresh verification token for a user and emails the link. Safe to
// call repeatedly: any previous token is replaced.
async function issueEmailVerification(userId, { ipAddress = '' } = {}) {
  const userRow = await userModel.findById(userId);
  if (!userRow || userRow.email_verified) return { issued: false };

  const rawToken = crypto.randomBytes(32).toString('hex');
  await db.run(
    `UPDATE users
     SET email_verification_token_hash = ?,
         email_verification_expires_at = ?,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [hashToken(rawToken), tokenExpiryIso(VERIFY_TTL_MS), userId]
  );

  const verifyUrl = `${String(env.appBaseUrl || '').replace(/\/+$/, '')}/auth/verify-email?token=${rawToken}`;
  await mailService.sendVerificationEmail({
    to: userRow.email,
    name: userRow.full_name,
    verifyUrl,
  });

  await recordAudit({
    actorUserId: userId,
    actorRole: userRow.role || '',
    action: 'EMAIL_VERIFICATION_SENT',
    targetType: 'user',
    targetId: String(userId),
    ipAddress,
  });
  // The raw token is returned for internal/test use only; HTTP layers must
  // never expose it (mirrors the password-reset `resetCodeInternal` pattern).
  return { issued: true, verificationTokenInternal: rawToken };
}

async function verifyEmailByToken(rawToken) {
  const token = String(rawToken || '').trim();
  if (!token) throw new AppError(400, 'A verification token is required.');
  const row = await db.get(
    'SELECT id, email_verified, email_verification_token_hash, email_verification_expires_at FROM users WHERE email_verification_token_hash = ? LIMIT 1',
    [hashToken(token)]
  );
  if (!row) throw new AppError(400, 'This verification link is invalid or has already been used.');
  if (row.email_verified) {
    return { verified: true, alreadyVerified: true };
  }
  if (isExpired(row.email_verification_expires_at)) {
    throw new AppError(400, 'This verification link has expired. Please request a new one.');
  }
  await db.run(
    `UPDATE users
     SET email_verified = 1,
         email_verification_token_hash = NULL,
         email_verification_expires_at = NULL,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [row.id]
  );
  await recordAudit({
    actorUserId: row.id,
    action: 'EMAIL_VERIFIED',
    targetType: 'user',
    targetId: String(row.id),
  });
  return { verified: true };
}

// Re-issues the verification email for an unverified account. Always returns
// the same shape so it cannot be used to probe which emails have accounts.
async function resendEmailVerification(email, { ipAddress = '' } = {}) {
  const userRow = await userModel.findByEmail(email);
  if (userRow && !userRow.email_verified && userRow.status === 'active') {
    await issueEmailVerification(userRow.id, { ipAddress });
  }
  return { sent: true };
}

// ---------------------------------------------------------------------------
// Two-factor authentication (one-time code emailed after the password step)
// ---------------------------------------------------------------------------
const TWO_FACTOR_TTL_MS = 10 * 60 * 1000; // 10 minutes
const TWO_FACTOR_MAX_ATTEMPTS = 5;

function generateTwoFactorCode() {
  return String(crypto.randomInt(0, 1000000)).padStart(6, '0');
}

async function storeTwoFactorCode(userId, code) {
  await db.run(
    `UPDATE users
     SET two_factor_code_hash = ?,
         two_factor_expires_at = ?,
         two_factor_attempts = 0,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [hashToken(code), tokenExpiryIso(TWO_FACTOR_TTL_MS), userId]
  );
}

async function clearTwoFactorCode(userId) {
  await db.run(
    `UPDATE users
     SET two_factor_code_hash = NULL,
         two_factor_expires_at = NULL,
         two_factor_attempts = 0,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [userId]
  );
}

// Called after a successful password login when the user has 2FA enabled.
// Emails a fresh code and returns the user so the controller can hold the
// session at the challenge step instead of completing sign-in.
async function beginTwoFactorChallenge(userRow, { ipAddress = '' } = {}) {
  const code = generateTwoFactorCode();
  await storeTwoFactorCode(userRow.id, code);
  await mailService.sendTwoFactorEmail({
    to: userRow.email,
    name: userRow.full_name,
    code,
  });
  await recordAudit({
    actorUserId: userRow.id,
    actorRole: userRow.role || '',
    action: 'TWO_FACTOR_CHALLENGE_SENT',
    targetType: 'user',
    targetId: String(userRow.id),
    ipAddress,
  });
  return { userId: userRow.id };
}

async function verifyTwoFactorCode(userId, rawCode, { ipAddress = '' } = {}) {
  const userRow = await userModel.findById(userId);
  if (!userRow || !userRow.two_factor_code_hash) {
    throw new AppError(400, 'No sign-in code is pending. Please sign in again.');
  }
  if (isExpired(userRow.two_factor_expires_at)) {
    await clearTwoFactorCode(userId);
    throw new AppError(400, 'This sign-in code has expired. Please sign in again to get a new one.');
  }
  const attempts = Number(userRow.two_factor_attempts || 0);
  if (attempts >= TWO_FACTOR_MAX_ATTEMPTS) {
    await clearTwoFactorCode(userId);
    throw new AppError(429, 'Too many incorrect codes. Please sign in again to get a new one.');
  }
  const candidate = hashToken(String(rawCode || '').trim());
  const expected = String(userRow.two_factor_code_hash);
  const matches =
    candidate.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(candidate), Buffer.from(expected));
  if (!matches) {
    await db.run('UPDATE users SET two_factor_attempts = ? WHERE id = ?', [attempts + 1, userId]);
    await recordAudit({
      actorUserId: userId,
      actorRole: userRow.role || '',
      action: 'TWO_FACTOR_FAILED',
      targetType: 'user',
      targetId: String(userId),
      ipAddress,
      metadata: { attempts: attempts + 1 },
    });
    throw new AppError(401, 'Incorrect sign-in code. Please try again.');
  }
  await clearTwoFactorCode(userId);
  await recordAudit({
    actorUserId: userId,
    actorRole: userRow.role || '',
    action: 'TWO_FACTOR_VERIFIED',
    targetType: 'user',
    targetId: String(userId),
    ipAddress,
  });
  return { user: userModel.toSafeSessionUser(userRow) };
}

// Starts 2FA enrollment: emails a confirmation code that must be entered
// before the feature switches on.
async function setupTwoFactor(userId, { ipAddress = '' } = {}) {
  const userRow = await userModel.findById(userId);
  if (!userRow) throw new AppError(404, 'Account not found.');
  if (userRow.two_factor_enabled) {
    return { alreadyEnabled: true };
  }
  const code = generateTwoFactorCode();
  await storeTwoFactorCode(userId, code);
  await mailService.sendTwoFactorEmail({
    to: userRow.email,
    name: userRow.full_name,
    code,
  });
  await recordAudit({
    actorUserId: userId,
    actorRole: userRow.role || '',
    action: 'TWO_FACTOR_SETUP_STARTED',
    targetType: 'user',
    targetId: String(userId),
    ipAddress,
  });
  return { setupPending: true };
}

async function confirmTwoFactorSetup(userId, rawCode, { ipAddress = '' } = {}) {
  const userRow = await userModel.findById(userId);
  if (!userRow) throw new AppError(404, 'Account not found.');
  if (userRow.two_factor_enabled) return { enabled: true };
  if (!userRow.two_factor_code_hash) {
    throw new AppError(400, 'No setup code is pending. Please start setup again.');
  }
  if (isExpired(userRow.two_factor_expires_at)) {
    await clearTwoFactorCode(userId);
    throw new AppError(400, 'This setup code has expired. Please start setup again.');
  }
  const candidate = hashToken(String(rawCode || '').trim());
  const expected = String(userRow.two_factor_code_hash);
  const matches =
    candidate.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(candidate), Buffer.from(expected));
  if (!matches) throw new AppError(401, 'Incorrect setup code. Please try again.');
  await db.run(
    `UPDATE users
     SET two_factor_enabled = 1,
         two_factor_code_hash = NULL,
         two_factor_expires_at = NULL,
         two_factor_attempts = 0,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [userId]
  );
  await recordAudit({
    actorUserId: userId,
    actorRole: userRow.role || '',
    action: 'TWO_FACTOR_ENABLED',
    targetType: 'user',
    targetId: String(userId),
    ipAddress,
  });
  return { enabled: true };
}

async function disableTwoFactor(userId, currentPassword, { ipAddress = '' } = {}) {
  const userRow = await userModel.findById(userId);
  if (!userRow) throw new AppError(404, 'Account not found.');
  if (!userRow.two_factor_enabled) return { disabled: true };
  const ok = await bcrypt.compare(String(currentPassword || ''), userRow.password_hash || '');
  if (!ok) throw new AppError(401, 'Your current password is incorrect.');
  await db.run(
    `UPDATE users
     SET two_factor_enabled = 0,
         two_factor_code_hash = NULL,
         two_factor_expires_at = NULL,
         two_factor_attempts = 0,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [userId]
  );
  await recordAudit({
    actorUserId: userId,
    actorRole: userRow.role || '',
    action: 'TWO_FACTOR_DISABLED',
    targetType: 'user',
    targetId: String(userId),
    ipAddress,
  });
  return { disabled: true };
}

async function changeOwnPassword({ userId, currentPassword, newPassword, currentSessionId = null, ipAddress = '' }) {
  const strongPassword = requireStrongPassword(newPassword, 'New password');
  const userRow = await userModel.findById(userId);
  if (!userRow) throw new AppError(404, 'User not found.');

  if (userRow.password_hash) {
    const ok = await bcrypt.compare(String(currentPassword || ''), userRow.password_hash);
    if (!ok) throw new AppError(400, 'Current password is incorrect.');
  }

  if (String(currentPassword || '') === strongPassword) {
    throw new AppError(400, 'New password must be different from your current password.');
  }

  const newHash = await bcrypt.hash(strongPassword, 12);
  await db.withTransaction(async (tx) => {
    await tx.run(
      `UPDATE users
       SET password_hash = ?,
           auth_provider = CASE WHEN google_subject_id IS NOT NULL THEN 'both' ELSE 'local' END,
           password_changed_at = CURRENT_TIMESTAMP,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [newHash, userId]
    );

    // Revoke all other sessions for this user across other devices/browsers
    if (currentSessionId) {
      await tx.run('DELETE FROM user_sessions WHERE user_id = ? AND session_id <> ?', [
        userId,
        currentSessionId,
      ]);
    } else {
      await tx.run('DELETE FROM user_sessions WHERE user_id = ?', [userId]);
    }

    await recordAudit(
      {
        actorUserId: userRow.id,
        actorRole: userRow.role || '',
        action: 'PASSWORD_CHANGED',
        targetType: 'user',
        targetId: String(userRow.id),
        ipAddress,
      },
      tx
    );
  });
}

const CURRENT_TERMS_VERSION = '2026.1';
const SUPPORTED_THEMES = new Set([
  'light',
  'dark',
  'ocean',
  'midnight',
  'plum',
  'forest',
  'sandstone',
  'slate',
  'system',
]);
const SUPPORTED_LANGUAGES = new Set(['en', 'fr', 'es', 'pt', 'tw', 'ar']);

function isTruthyTermsAcceptance(val) {
  return val === true || val === 1 || val === '1' || val === 'true' || val === 'on';
}

async function submitStudentJoinRequest({
  firstName,
  lastName,
  email,
  phone = '',
  gender = '',
  dateOfBirth = '',
  requestedClassId = null,
  guardianName = '',
  guardianPhone = '',
  password,
  acceptTerms = false,
  ipAddress = '',
}) {
  if (!isTruthyTermsAcceptance(acceptTerms)) {
    throw new AppError(400, 'You must read and accept the Terms and Conditions to create an account.');
  }
  const cleanEmail = String(email || '').trim().toLowerCase();
  const strongPassword = requireStrongPassword(password, 'Password');

  const existingUser = await db.get('SELECT id FROM users WHERE LOWER(email) = ?', [cleanEmail]);
  if (existingUser) {
    throw new AppError(409, 'An account with this email address already exists. Please sign in instead.');
  }

  const existingPending = await db.get(
    `SELECT id FROM student_registration_requests
     WHERE LOWER(email) = ? AND status = 'pending'`,
    [cleanEmail]
  );
  if (existingPending) {
    throw new AppError(409, 'A student join proposal for this email is already pending Superadmin review.');
  }

  if (requestedClassId) {
    const cls = await db.get("SELECT id FROM classes WHERE id = ? AND status = 'active'", [
      requestedClassId,
    ]);
    if (!cls) throw new AppError(400, 'Selected class is not valid.');
  }

  const passwordHash = await bcrypt.hash(strongPassword, 10);
  const ins = await db.run(
    `INSERT INTO student_registration_requests
     (first_name, last_name, email, phone, gender, date_of_birth, requested_class_id, guardian_name, guardian_phone, password_hash, terms_accepted, terms_accepted_at, terms_version, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, CURRENT_TIMESTAMP, ?, 'pending')`,
    [
      firstName,
      lastName,
      cleanEmail,
      phone,
      gender,
      dateOfBirth,
      requestedClassId || null,
      guardianName,
      guardianPhone,
      passwordHash,
      CURRENT_TERMS_VERSION,
    ]
  );

  await recordAudit({
    action: 'STUDENT_JOIN_REQUEST_SUBMITTED',
    targetType: 'student_registration_request',
    targetId: String(ins.insertId),
    ipAddress,
    metadata: { email: cleanEmail, requestedClassId: requestedClassId || null },
  });

  return { id: ins.insertId, status: 'pending' };
}

async function submitGoogleStudentJoinRequest({
  googleSubjectId,
  email,
  displayName = '',
  requestedClassId = null,
  gender = '',
  guardianPhone = '',
  ipAddress = '',
}) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!googleSubjectId || !cleanEmail) {
    throw new AppError(400, 'Verified Google email and subject identifier are required.');
  }

  const existingPending = await db.get(
    `SELECT id FROM student_registration_requests
     WHERE (LOWER(email) = ? OR google_subject_id = ?) AND status = 'pending'`,
    [cleanEmail, googleSubjectId]
  );
  if (existingPending) {
    await db.run(
      `UPDATE student_registration_requests
       SET google_subject_id = COALESCE(google_subject_id, ?)
       WHERE id = ?`,
      [googleSubjectId, existingPending.id]
    );
    return { id: existingPending.id, status: 'pending', alreadyPending: true };
  }

  const parts = String(displayName || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const localPrefix = cleanEmail.split('@')[0] || 'Student';
  const firstName = (parts[0] || localPrefix).slice(0, 80);
  const lastName = (parts.slice(1).join(' ') || 'Applicant').slice(0, 80);

  let validClassId = null;
  if (requestedClassId) {
    const cls = await db.get("SELECT id FROM classes WHERE id = ? AND status = 'active'", [
      requestedClassId,
    ]);
    if (cls) validClassId = cls.id;
  }

  const ins = await db.run(
    `INSERT INTO student_registration_requests
     (first_name, last_name, email, phone, gender, date_of_birth, requested_class_id, guardian_name, guardian_phone, password_hash, google_subject_id, auth_provider, terms_accepted, terms_accepted_at, terms_version, status)
     VALUES (?, ?, ?, '', ?, '', ?, '', ?, '', ?, 'google', 1, CURRENT_TIMESTAMP, ?, 'pending')`,
    [
      firstName,
      lastName,
      cleanEmail,
      gender || '',
      validClassId,
      guardianPhone || '',
      googleSubjectId,
      CURRENT_TERMS_VERSION,
    ]
  );

  await recordAudit({
    action: 'STUDENT_GOOGLE_JOIN_REQUEST_SUBMITTED',
    targetType: 'student_registration_request',
    targetId: String(ins.insertId),
    ipAddress,
    metadata: { email: cleanEmail, requestedClassId: validClassId },
  });

  return { id: ins.insertId, status: 'pending', alreadyPending: false };
}

async function acceptUserTerms({ userId, role = '', ipAddress = '' }) {
  const existing = await userModel.findById(userId);
  if (!existing) throw new AppError(404, 'Account not found.');

  await db.run(
    `UPDATE users
     SET terms_accepted_at = COALESCE(terms_accepted_at, CURRENT_TIMESTAMP),
         terms_version = ?
     WHERE id = ?`,
    [CURRENT_TERMS_VERSION, userId]
  );

  await recordAudit({
    actorUserId: userId,
    actorRole: role || existing.role || '',
    action: 'TERMS_ACCEPTED',
    targetType: 'user',
    targetId: String(userId),
    ipAddress,
    metadata: { version: CURRENT_TERMS_VERSION },
  });

  const updated = await userModel.findById(userId);
  return userModel.toSafeSessionUser(updated);
}

async function updateUserPreferences({ userId, theme, language }) {
  const existing = await userModel.findById(userId);
  if (!existing) throw new AppError(404, 'Account not found.');

  const nextTheme =
    theme !== undefined
      ? String(theme || '').trim().toLowerCase()
      : existing.theme_preference || 'light';
  const nextLanguage =
    language !== undefined
      ? String(language || '').trim().toLowerCase()
      : existing.language_preference || 'en';

  if (!SUPPORTED_THEMES.has(nextTheme)) {
    throw new AppError(400, 'Unsupported theme preference.');
  }
  if (!SUPPORTED_LANGUAGES.has(nextLanguage)) {
    throw new AppError(400, 'Unsupported language preference.');
  }

  await db.run(
    'UPDATE users SET theme_preference = ?, language_preference = ? WHERE id = ?',
    [nextTheme, nextLanguage, userId]
  );

  const updated = await userModel.findById(userId);
  return userModel.toSafeSessionUser(updated);
}

module.exports = {
  MAX_FAILED_ATTEMPTS,
  LOCKOUT_DURATION_MS,
  CURRENT_TERMS_VERSION,
  isCurrentlyLocked,
  loginWithPassword,
  submitStudentJoinRequest,
  submitGoogleStudentJoinRequest,
  acceptUserTerms,
  updateUserPreferences,
  requestPasswordReset,
  confirmPasswordReset,
  changeOwnPassword,
  issueEmailVerification,
  verifyEmailByToken,
  resendEmailVerification,
  beginTwoFactorChallenge,
  verifyTwoFactorCode,
  setupTwoFactor,
  confirmTwoFactorSetup,
  disableTwoFactor,
};
