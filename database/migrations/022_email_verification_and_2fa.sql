-- =============================================================================
-- Migration 022: Email Verification & Two-Factor Authentication (email code)
-- New accounts must confirm their email address before they can sign in, and
-- any user may opt into a one-time sign-in code sent to their inbox after the
-- password step. Existing accounts are grandfathered as verified so nobody is
-- locked out by the new gate.
-- =============================================================================

ALTER TABLE users ADD COLUMN email_verification_token_hash VARCHAR(255) DEFAULT NULL;
ALTER TABLE users ADD COLUMN email_verification_expires_at DATETIME DEFAULT NULL;
ALTER TABLE users ADD COLUMN two_factor_enabled TINYINT(1) NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN two_factor_code_hash VARCHAR(255) DEFAULT NULL;
ALTER TABLE users ADD COLUMN two_factor_expires_at DATETIME DEFAULT NULL;
ALTER TABLE users ADD COLUMN two_factor_attempts INT NOT NULL DEFAULT 0;

-- Grandfather every account that already exists: the verification gate only
-- applies to accounts created after this migration.
UPDATE users SET email_verified = 1 WHERE email_verified = 0;
