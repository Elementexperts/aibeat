# Free listing verification

Before rollout, check that the server-only SUPABASE_SERVICE_ROLE_KEY belongs to the public submission project configured by NEXT_PUBLIC_SUPABASE_URL. Never place the key in browser configuration. The role needs SELECT on public_form_submissions and execution of record_public_form_submission. Pause free intake and submission automation while applying 202612280001_verified_free_listings.sql and releasing the app and worker together. Resume after checking both free methods and all three paid plans in staging. Old clients need to refresh.

An official AIBeat badge image inside an approved AIBeat link must appear in public HTTPS HTML on the product host or a subdomain. The server checks again on submission. Verification records a point-in-time backlink check, not ownership or endorsement. The public badge appears only after editorial completion and a catalog match by host and path, ignoring query parameters. Allow for cache delay. Missing evidence leaves the badge hidden. Historical free submissions without evidence remain available for manual review. No backfill or delisting occurs.

For rollback pause free intake and automation before reverting the app. Keep the database guard and evidence intact until a compatible server is restored. Paid submissions still require the usual payment review.

Run tests/verified-backlinks.sql only in an empty disposable PostgreSQL cluster. It creates mock roles and an auth schema. Run node --import tsx --test tests/verified-backlinks.test.ts for offline app checks.
