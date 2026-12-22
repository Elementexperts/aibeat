# Founder submission tracking pilot

This is a separate, read-only founder view. It does not turn on sign-up, grant ownership, replace existing submission workflows, change editorial records, or send mail.

## Review without founder data

Visit `/track/demo` on the Vercel preview or local development server. The sample shows each status, including Needs changes and Live. It makes no database calls and is not available in production.

## Invite a pilot founder (after staging sign-off)

1. Apply the tracking-table migration to a **separate staging database** first. Add a test tool submission there using the normal submission process with mail disabled, or seed a fixture there. Confirm anonymous and authenticated roles cannot read the tracking table. The service-role credential must be server-only; never use a public environment value for it.
2. Set `AIBEAT_FOUNDER_TRACKING_ENABLED=1` only in the approved pilot deployment. Set `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to that environment's project. Until that flag is enabled, even valid URLs return Not Found. Leave production off until approved.
3. From a trusted terminal (not GitHub Actions or a shared log), set `AIBEAT_FOUNDER_TRACKING_ADMIN_WRITE=1` and the matching Supabase environment. Issue one link per saved submission:
   ```
   node --import tsx scripts/manage-founder-tracking.ts issue --submission UUID --name 'Tool name' --origin https://approved-pilot.example.com
   ```
   The printed link is a private bearer secret for that submission. Verify the intended submitter's email in the original submission before preparing an invitation. Do not post the link publicly or add it to a tracker or analytics. Send nothing automatically.
4. Update status manually when the editorial decision changes:
   ```
   node --import tsx scripts/manage-founder-tracking.ts update --submission UUID --stage in_review
   node --import tsx scripts/manage-founder-tracking.ts update --submission UUID --stage needs_changes --note 'Please send a working homepage URL.'
   node --import tsx scripts/manage-founder-tracking.ts update --submission UUID --stage live --listing EXAMPLE_SLUG
   ```
   The dashboard does **not** infer publication from a completed internal task or checkout. The displayed listing must also be in the serving deployment's public catalog. Provide only notes meant for that founder; never paste internal notes, contact info, or payment details. Use `closed` if review ends without a listing. A simple status update replaces the previous founder-facing note.
5. Links expire after 30 days. Revoke using `revoke --submission UUID`; run `issue` again after revoking to create a fresh link. The token is random and only its hash is stored. The URL fragment is cleared immediately and the server receives the token only in a POST body. Keep request bodies out of logs or telemetry. The tracker has no third-party scripts, cookies, or shared cache.
6. For rollback, remove the enable flag and redeploy the pilot; to revoke individually or change recipients, delete the tracker row and issue a new link. Existing form records are unaffected.

Monitor how often founders ask for a status update during the invited pilot. Assess whether it reduces that work before adding account sign-in or ranking features.
