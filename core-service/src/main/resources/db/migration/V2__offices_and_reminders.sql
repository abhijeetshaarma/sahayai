CREATE TABLE office_locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    office_type TEXT NOT NULL,
    state TEXT NOT NULL,
    district TEXT NOT NULL,
    address TEXT NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    phone TEXT,
    hours TEXT,
    scheme_categories JSONB NOT NULL DEFAULT '[]',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_office_name_district_type UNIQUE (name, district, office_type)
);

CREATE INDEX idx_offices_state_district ON office_locations (state, district);
CREATE INDEX idx_offices_type ON office_locations (office_type);

CREATE TABLE deadline_reminders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    scheme_id UUID NOT NULL REFERENCES schemes (id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    remind_before_days INT NOT NULL DEFAULT 7,
    remind_at TIMESTAMPTZ NOT NULL,
    status TEXT NOT NULL DEFAULT 'PENDING',
    last_error TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_reminders_due ON deadline_reminders (status, remind_at);
CREATE INDEX idx_reminders_user ON deadline_reminders (user_id, created_at DESC);
