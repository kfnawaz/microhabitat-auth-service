-- Add refresh token rotation support
ALTER TABLE refresh_tokens ADD COLUMN used_at TEXT;
ALTER TABLE refresh_tokens ADD COLUMN replaced_by TEXT;

-- Create indexes for performance
CREATE INDEX idx_refresh_tokens_used_at ON refresh_tokens(used_at);
CREATE INDEX idx_refresh_tokens_replaced_by ON refresh_tokens(replaced_by);
CREATE INDEX idx_refresh_tokens_user_id_used_at ON refresh_tokens(user_id, used_at);