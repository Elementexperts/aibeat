import { randomBytes } from 'node:crypto'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// Sample copy only. This page has no submission lookup, form, or API calls.
const statuses = [
  { id: 'received', label: 'Received', next: 'Your submission is in the queue. No action needed.' },
  { id: 'review', label: 'In review', next: 'AIBeat is reviewing your tool. Check back here for an update.' },
  { id: 'changes', label: 'Needs changes', next: 'Reply to your submission email with a working homepage URL.' },
  { id: 'live', label: 'Live', next: 'Your listing is published. Open it to check the details or share it.' },
  { id: 'closed', label: 'Closed', next: 'This submission is no longer under review. Reply to your submission email if you have questions.' },
] as const

export function GET() {
  const headers = {
    'Cache-Control': 'no-store',
    'X-Robots-Tag': 'noindex, nofollow, noarchive',
    'X-Content-Type-Options': 'nosniff',
  }
  if (process.env.AIBEAT_DISABLE_TRACKER_DEMO === '1') {
    return new Response('Not found', { status: 404, headers })
  }

  const nonce = randomBytes(18).toString('base64')
  const controls = statuses.map(({ id, label }, index) =>
    `<input type="radio" name="sample-status" id="${id}" aria-controls="panel-${id}"${index === 0 ? ' checked' : ''}><label for="${id}">${label}</label>`).join('')
  const panels = statuses.map(({ id, label, next }) =>
    `<section class="panel" id="panel-${id}" aria-labelledby="title-${id}">
      <p class="kicker">${label}</p>
      <h2 id="title-${id}">Sample tool</h2>
      <div class="next"><strong>What to do next</strong><p>${next}</p>${id === 'live' ? '<a href="/tools/chatgpt">Open example listing</a>' : ''}</div>
    </section>`).join('')
  const selected = statuses.map(({ id }) => `#${id}:checked ~ .panels #panel-${id}`).join(',')

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow,noarchive">
<title>Founder submission tracker demo | AIBeat</title>
<style nonce="${nonce}">
  :root{color-scheme:dark;font:16px/1.6 system-ui,sans-serif;background:#0b1120;color:#ecf3ff}
  *{box-sizing:border-box}body{margin:0}main{max-width:52rem;margin:auto;padding:clamp(1.1rem,6vw,4.25rem)}
  .kicker{color:#92e4f4;font-size:.8rem;font-weight:750;letter-spacing:.1em;text-transform:uppercase}
  h1{line-height:1.1;font-size:clamp(2rem,7vw,3.1rem);margin:.5rem 0 .7rem}
  h2{font-size:1.45rem;line-height:1.2;margin:.2rem 0 .9rem}p{margin:.5rem 0;color:#c3cfe1}
  fieldset{min-width:0;border:0;padding:0;margin:1.35rem 0 0;display:flex;flex-wrap:wrap;gap:.5rem}
  legend{padding:0;margin-bottom:.5rem;font-size:.88rem;color:#d5dfed}
  input{position:absolute;width:1px;height:1px;clip-path:inset(50%);overflow:hidden;white-space:nowrap}
  label{display:flex;align-items:center;min-height:44px;padding:.48rem .75rem;border:1px solid #657999;border-radius:.7rem;background:#17243a;font-size:.9rem;cursor:pointer}
  input:checked + label{border-color:#92e4f4;background:#18334b;color:#b9f5ff;font-weight:700}
  input:focus-visible + label,a:focus-visible{outline:2px solid #92e4f4;outline-offset:3px}
  .panels{flex-basis:100%;min-width:0;margin-top:.7rem}
  .panel{display:none;padding:clamp(1rem,4vw,1.7rem);border:1px solid #34435c;border-radius:1rem;background:#131e31}
  ${selected}{display:block}
  .next{padding:1rem;border-left:3px solid #92e4f4;background:#0e1728}
  a{color:#92e4f4;text-underline-offset:.2em}small{display:block;margin-top:1rem;color:#b8c6da}
</style></head>
<body><main>
<p class="kicker">AIBeat · Sample demo</p>
<h1>Submission status</h1>
<p>Pick a sample status to see what a founder would see. This does not show or change any real submissions.</p>
<fieldset><legend>Try a sample status</legend>${controls}<div class="panels">${panels}</div></fieldset>
<small>No sign-in, emails, or database access. <a href="/">Back to AIBeat</a></small>
</main></body></html>`
  return new Response(html, { headers: {
    ...headers,
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Security-Policy': `default-src 'none'; style-src 'nonce-${nonce}'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'`,
  } })
}
