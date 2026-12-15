-- CareThread DEV RESET - DESTRUCTIVE, deletes ALL data in every table
-- Development only. Never run this against a production database.
-- After running this file, re-run schema.sql, initial.sql and seed.sql
-- in that order (or run npm run db:reset, which does all four steps).
-- Note there are no semicolons inside comments in this file because
-- scripts/db-run.mjs splits statements on semicolon-newline.

DROP TABLE IF EXISTS approval_requests CASCADE;

DROP TABLE IF EXISTS tests CASCADE;

DROP TABLE IF EXISTS allergies CASCADE;

DROP TABLE IF EXISTS medicines CASCADE;

DROP TABLE IF EXISTS visits CASCADE;

DROP TABLE IF EXISTS consents CASCADE;

DROP TABLE IF EXISTS patients CASCADE;

DROP TABLE IF EXISTS doctors CASCADE;

DROP TABLE IF EXISTS hospitals CASCADE;
