# Homepage trending rankings

The homepage shows verified organic click rankings, not editorial AIBeat Scores or paid boosts. It uses UTC 24h, 7d and 30d windows ending at the last **covered** UTC hour, and All Time begins at the start of usable tracking coverage. The end is exclusive. The interface shows the data cutoff so a rolling window with delayed source data is not represented as live-to-the-minute.

## Review safely

- Vercel Preview deployments and the local dev server render synthetic examples with an explicit “Preview only” label. Different periods have different top tools. No GA4 credentials or changes to site tracking are needed for review.
- Production uses no fixtures. Without a valid, recent snapshot it shows labeled editorial picks instead of rankings or inactive controls. Periods lacking full coverage or qualifying clicks show a separate low-data state. The dashboard should not claim lifetime coverage if only newer data is available.
- Rankings use existing `tool_outbound_click` events from detail pages (event parameter `tool_slug`). Each organic click counts once as recorded; this is not a measure of unique users or completed visits. At least three clicks are required per tool; ties break alphabetically by slug. Website and service listings are excluded.

## Connect after approval

1. Confirm GA4 BigQuery export and event coverage for the correct AIBeat web stream; this PR does not enable BigQuery, create credentials, change consent, or add any tracking. Check at least a recent event and its `tool_slug` and `placement_id` parameters. If export is new, use the first continuous date with usable tracking, not the launch date. [Google’s export schema](https://support.google.com/analytics/answer/7029846) describes daily and intraday data and late arrivals.
2. Each hour, produce **only** three hourly aggregate columns: `hour` in ISO UTC with milliseconds, `slug`, and `clicks`. Use the finalized export for dates with completed daily tables, and optionally add intraday tables only for dates without a completed daily table. Verify coverage before setting the cutoff. Do not count the same date from both sources. Keep raw events private, and omit `placement_id` events before aggregation. When the upstream feed is delayed, keep the last verified cutoff rather than inventing counts.
3. Export newline-delimited JSON (one activity row per slug/hour) and convert it to a snapshot:
   ```sh
   npm run --silent trending:snapshot -- hourly-clicks.ndjson 2026-11-01T00:00:00.000Z 2026-12-05T22:00:00.000Z > trending.json
   ```
4. Serve the resulting small JSON at a trusted HTTPS URL and set `AIBEAT_TRENDING_SNAPSHOT_URL` in Vercel Production only. It contains ranked public slugs and coverage timestamps, not counts or user data. The homepage caches it for one hour; invalid, future or more-than-48-hour-stale snapshots are rejected. Do not host the aggregate input file publicly. For scale, maintain hourly totals incrementally and recompute any dates BigQuery revises instead of scanning the full GA4 export hourly.

### Example aggregation for finalized dates

Replace project, dataset and parameters locally. This query is for **daily** GA4 tables only; intraday ingestion needs the no-overlap rule above.

```sql
WITH organic_clicks AS (
  SELECT
    TIMESTAMP_TRUNC(TIMESTAMP_MICROS(event_timestamp), HOUR, 'UTC') AS hour_utc,
    (SELECT value.string_value FROM UNNEST(event_params)
     WHERE key = 'tool_slug' LIMIT 1) AS slug
  FROM `project.analytics_123456789.events_*`
  WHERE _TABLE_SUFFIX BETWEEN @first_property_day AND @last_property_day
    AND stream_id = @aibeat_stream
    AND event_name = 'tool_outbound_click'
    AND NOT EXISTS (
      SELECT 1 FROM UNNEST(event_params)
      WHERE key = 'placement_id' AND COALESCE(value.string_value, '') != ''
    )
)
SELECT FORMAT_TIMESTAMP('%Y-%m-%dT%H:00:00.000Z', hour_utc, 'UTC') AS hour,
       slug, COUNT(*) AS clicks
FROM organic_clicks
WHERE REGEXP_CONTAINS(slug, r'^[a-z0-9]+(-[a-z0-9]+)*$')
GROUP BY hour, slug;
```
