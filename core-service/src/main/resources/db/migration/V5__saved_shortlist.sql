CREATE TABLE saved_shortlists (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    scheme_id UUID NOT NULL REFERENCES schemes (id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_saved_shortlist_user_scheme UNIQUE (user_id, scheme_id)
);

CREATE INDEX idx_saved_shortlists_user ON saved_shortlists (user_id, created_at DESC);
