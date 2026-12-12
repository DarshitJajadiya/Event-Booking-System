-- 004: refresh tokens for long-lived login sessions.
-- Only a SHA-256 hash of each token is stored, so a database leak cannot be
-- used to log in. Tokens are rotated on every refresh: the used one gets
-- revoked_at set and a new row is inserted.

CREATE TABLE refresh_tokens (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id    INTEGER     NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  token_hash CHAR(64)    NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT refresh_tokens_token_hash_unique UNIQUE (token_hash)
);

-- Revoking every session of a user looks tokens up by user.
CREATE INDEX refresh_tokens_user_id_idx ON refresh_tokens (user_id);
