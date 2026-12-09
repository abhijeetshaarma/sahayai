ALTER TABLE schemes
    ADD COLUMN IF NOT EXISTS last_verified DATE NOT NULL DEFAULT DATE '2026-12-01',
    ADD COLUMN IF NOT EXISTS source_circular TEXT;

-- Fix AB-PMJAY rule so unverified low income without SECC/BPL/Antyodaya does not mark students Eligible
UPDATE scheme_rules
SET rule = '{"any":[{"all":[{"field":"secc_bpl_eligible","op":"eq","value":true},{"field":"annual_income","op":"lte","value":250000}]},{"field":"age","op":"gte","value":70}]}'::jsonb,
    version = version + 1
WHERE scheme_id = (SELECT id FROM schemes WHERE slug = 'ayushman-bharat-pmjay');

-- Fix PM-Vidyalaxmi rule to require course_level or education_level AND notified_institution confirmation
UPDATE scheme_rules
SET rule = '{"all":[{"field":"occupation","op":"eq","value":"student"},{"any":[{"field":"course_level","op":"in","value":["undergraduate","postgraduate","diploma_iti"]},{"field":"education_level","op":"in","value":["higher_secondary","graduate","postgraduate","iti_diploma"]}]},{"field":"notified_institution","op":"eq","value":true},{"field":"annual_income","op":"lte","value":800000}]}'::jsonb,
    version = version + 1
WHERE scheme_id = (SELECT id FROM schemes WHERE slug = 'pm-vidyalaxmi');

-- Fix NSP Post-Matric SC rule so college students can verify via course_level without assuming completed degree
UPDATE scheme_rules
SET rule = '{"all":[{"field":"occupation","op":"eq","value":"student"},{"field":"social_category","op":"eq","value":"SC"},{"field":"annual_income","op":"lte","value":250000},{"any":[{"field":"education_level","op":"in","value":["higher_secondary","graduate","postgraduate","iti_diploma"]},{"field":"course_level","op":"in","value":["higher_secondary","undergraduate","postgraduate","diploma_iti"]}]}]}'::jsonb,
    version = version + 1
WHERE scheme_id = (SELECT id FROM schemes WHERE slug = 'nsp-post-matric-sc');

-- Fix NSP Minority Post-Matric so non-minority students get NEED_INFO until minority status is verified
UPDATE scheme_rules
SET rule = '{"all":[{"field":"occupation","op":"eq","value":"student"},{"field":"annual_income","op":"lte","value":250000},{"field":"minority_community","op":"eq","value":true}]}'::jsonb,
    version = version + 1
WHERE scheme_id = (SELECT id FROM schemes WHERE slug = 'nsp-minority-post-matric');

-- Fix maternity conditional cash schemes so non-pregnant citizens are placed in NEED_INFO instead of falsely Eligible
UPDATE scheme_rules
SET rule = '{"all":[{"field":"gender","op":"eq","value":"female"},{"field":"pregnant_lactating","op":"eq","value":true},{"field":"age","op":"between","value":[19,45]},{"field":"annual_income","op":"lte","value":800000}]}'::jsonb,
    version = version + 1
WHERE scheme_id = (SELECT id FROM schemes WHERE slug = 'pmmvy');

UPDATE scheme_rules
SET rule = '{"all":[{"field":"state","op":"eq","value":"Odisha"},{"field":"gender","op":"eq","value":"female"},{"field":"pregnant_lactating","op":"eq","value":true},{"field":"age","op":"gte","value":19},{"field":"annual_income","op":"lte","value":250000}]}'::jsonb,
    version = version + 1
WHERE scheme_id = (SELECT id FROM schemes WHERE slug = 'mamata-odisha');

UPDATE scheme_rules
SET rule = '{"all":[{"field":"gender","op":"eq","value":"female"},{"field":"pregnant_lactating","op":"eq","value":true},{"field":"age","op":"between","value":[18,45]},{"field":"annual_income","op":"lte","value":200000}]}'::jsonb,
    version = version + 1
WHERE scheme_id = (SELECT id FROM schemes WHERE slug = 'janani-suraksha-yojana');

UPDATE schemes SET source_circular = 'NHA PM-JAY SECC & Vaya Vandana Circular 2024' WHERE slug = 'ayushman-bharat-pmjay';
UPDATE schemes SET source_circular = 'MoE PM-Vidyalaxmi Central Sector Guideline Nov 2024' WHERE slug = 'pm-vidyalaxmi';
UPDATE schemes SET source_circular = 'DoA&FW PM-KISAN Operational Guidelines (Rev. 2025)' WHERE slug = 'pm-kisan';
UPDATE schemes SET source_circular = 'MoHUA PMAY-U 2.0 Operational Guidelines 2024' WHERE slug = 'pmay-urban';
UPDATE schemes SET source_circular = 'MSJE NSP Post-Matric SC Revised Norms 2024-25' WHERE slug = 'nsp-post-matric-sc';
UPDATE schemes SET source_circular = 'WCD Mission Shakti PMMVY 2.0 Guidelines' WHERE slug = 'pmmvy';

CREATE TABLE IF NOT EXISTS scheme_error_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users (id) ON DELETE SET NULL,
    scheme_id UUID REFERENCES schemes (id) ON DELETE SET NULL,
    scheme_slug TEXT NOT NULL,
    reason_code TEXT NOT NULL,
    description TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'OPEN',
    admin_note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_scheme_error_reports_status ON scheme_error_reports (status, created_at DESC);

CREATE TABLE IF NOT EXISTS application_trackers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    scheme_id UUID NOT NULL REFERENCES schemes (id) ON DELETE CASCADE,
    status TEXT NOT NULL CHECK (status IN ('NOT_STARTED', 'APPLIED', 'APPROVED', 'REJECTED')),
    notes TEXT,
    renewal_date DATE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_application_tracker_user_scheme UNIQUE (user_id, scheme_id)
);

CREATE INDEX IF NOT EXISTS idx_application_trackers_user ON application_trackers (user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS household_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    member_name TEXT NOT NULL,
    relation TEXT NOT NULL,
    profile_data JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_household_members_user ON household_members (user_id, created_at ASC);
