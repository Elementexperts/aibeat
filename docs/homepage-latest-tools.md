# Latest Tools on the homepage

The homepage puts **AI News → Latest Tools → Submit & Spotlight** together. Latest Tools uses only the first appearance of a directory listing on AIBeat, not the tool's launch date, visitor clicks, AIBeat Score, sponsorship, category ranking, or last edit. This replaces the current editorial-picks fallback. The optional click-ranking code remains separate and isn't called on the homepage.

- The four windows are rolling UTC 24 hours, 7 days (default), 30 days, and all recorded dates. The homepage refreshes its server data at its normal hourly interval.
- Only current software tools appear. The time filter reports the total and shows up to six, newest first; same-publication timestamps break ties by slug. Empty short windows are left empty rather than padded with older tools. The directory remains available.
- `data/tool-publication-dates.json` backfills existing listings using the earliest main-line commit containing each slug in the production catalog, not every time the listing was changed. It records dates in UTC. It does not infer dates from filenames or submission emails.
- On new manual catalog entries, set `directoryPublishedAt` to the intended first publication time (UTC ISO format with milliseconds) close to when the listing is published. Do not reset it in edits. The automated submission writer stamps only newly added catalog rows. General content changes do not touch dates.
