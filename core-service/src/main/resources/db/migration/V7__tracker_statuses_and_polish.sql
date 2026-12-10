ALTER TABLE application_trackers
    DROP CONSTRAINT IF EXISTS application_trackers_status_check;

ALTER TABLE application_trackers
    ADD CONSTRAINT application_trackers_status_check
        CHECK (status IN ('NOT_STARTED', 'SAVED', 'PREPARING_DOCS', 'APPLIED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED'));
