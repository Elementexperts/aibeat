import { randomBytes } from 'node:crypto'
import { trackingHeaders } from './founder-tracking'

export function trackerPage(demo = false) {
  const nonce = randomBytes(18).toString('base64')
  const html = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow,noarchive"><meta name="referrer" content="no-referrer">
<title>Submission status | AIBeat</title>
<style nonce="${nonce}">
:root{color-scheme:dark;font:16px/1.6 system-ui,sans-serif;background:#0b1120;color:#ecf3ff}
*{box-sizing:border-box}body{margin:0}main{max-width:52rem;margin:auto;padding:clamp(1.1rem,6vw,4.25rem)}
.brand,.badge{color:#8de5f7;font-size:.8rem;font-weight:750;letter-spacing:.12em;text-transform:uppercase}
h1{line-height:1.12;font-size:clamp(2rem,7vw,3.1rem);margin:.5rem 0 .7rem}h2{line-height:1.2;margin:0 0 .5rem;overflow-wrap:anywhere}
p{margin:.5rem 0;color:#c3cfe1}.card{margin-top:1.4rem;padding:clamp(1rem,4vw,1.7rem);border:1px solid #34435c;background:#131e31;border-radius:1.1rem}
.steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));list-style:none;padding:0;gap:.45rem;margin:1.15rem 0}
.steps li{border-top:3px solid #455777;padding-top:.5rem;font-size:.8rem;color:#c3cfe1}
.steps li[aria-current]{border-color:#8de5f7;color:#ecf3ff;font-weight:750}
a{color:#8de5f7;text-underline-offset:.2em}.callout{padding:1rem;margin-top:1rem;border-left:3px solid #8de5f7;background:#0e1728;overflow-wrap:anywhere;white-space:pre-line}
button{font:inherit;font-size:.85rem;color:#ecf3ff;background:#17243a;border:1px solid #657999;border-radius:.65rem;min-height:44px;padding:.45rem .65rem}
button[aria-pressed="true"]{border-color:#8de5f7;color:#8de5f7}button:focus-visible,a:focus-visible{outline:2px solid #8de5f7;outline-offset:3px}
.cases{display:flex;flex-wrap:wrap;gap:.5rem;margin-top:.75rem}[hidden]{display:none!important}
small{display:block;color:#b8c6da;margin-top:1rem}
</style>
</head><body><main>
<p class="brand">AIBeat · Founder pilot</p><h1>Submission status</h1>
<p>${demo ? 'Preview with sample data only. Pick a status to see what a founder would see.' : 'Check the status of your tool and what to do next.'}</p>
${demo ? '<div class="cases" role="group" aria-label="Sample statuses"><button data-stage="received" type="button">Received</button><button data-stage="in_review" type="button">In review</button><button data-stage="needs_changes" type="button">Needs changes</button><button data-stage="live" type="button">Live</button><button data-stage="closed" type="button">Closed</button></div>' : ''}
<p role="status" id="message">${demo ? '' : 'Checking your private link…'}</p>
<noscript><p>JavaScript is required to open this private link without sending it in the URL.</p></noscript>
<section class="card" id="card" aria-labelledby="product" hidden>
<h2 id="product"></h2><p id="stage" class="badge"></p>
<ol class="steps" id="steps" aria-label="Submission stages"><li data-step="received">Received</li><li data-step="in_review">In review</li><li data-step="live">Live</li></ol>
<div class="callout"><strong>What to do next</strong><p id="next"></p><p id="note" hidden></p><a id="action" hidden></a></div>
<small id="updated"></small>
</section>
<small>${demo ? 'This preview does not access submissions or send messages.' : 'Keep your original link private. AIBeat will never ask for a password or payment on this page.'}</small>
</main>
<script nonce="${nonce}">
(() => {
  const demo = ${demo ? 'true' : 'false'};
  const byId = (id) => document.getElementById(id);
  const statusCopy = {
    received: ['Received', 'Nothing to do now. AIBeat has your submission and will review it.'],
    in_review: ['In review', 'You’re all set for now. Check this link for the next update.'],
    needs_changes: ['Needs changes', 'Reply to your submission email with the requested changes.'],
    live: ['Live', 'Your tool is published. Open its directory page to check it or share it.'],
    closed: ['Closed', 'This submission is no longer under review. Reply to your submission email if you have questions.']
  };
  const show = (item) => {
    byId('product').textContent = item.name;
    byId('stage').textContent = statusCopy[item.stage][0];
    byId('next').textContent = statusCopy[item.stage][1];
    byId('note').textContent = item.note || '';
    byId('note').hidden = !item.note;
    const action = byId('action');
    action.hidden = !(item.stage === 'live' && /^\\/tools\\/[a-z0-9-]+$/.test(item.listing || ''));
    if (action.hidden) action.removeAttribute('href');
    else { action.href = item.listing; action.textContent = demo ? 'Open example listing' : 'Open directory listing'; }
    byId('steps').hidden = item.stage === 'closed';
    for (const step of document.querySelectorAll('[data-step]')) {
      if (step.dataset.step === (item.stage === 'needs_changes' ? 'in_review' : item.stage)) step.setAttribute('aria-current', 'step');
      else step.removeAttribute('aria-current');
    }
    byId('updated').textContent = 'Last updated ' + new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(item.updatedAt)) + ' (UTC)';
    byId('card').hidden = false;
    byId('message').textContent = 'Status: ' + statusCopy[item.stage][0] + '.';
  };
  const invalid = () => { byId('message').textContent = 'This tracking link is missing, invalid or expired. Open the original link from AIBeat, or reply to your submission email to request a new one.'; };
  const unavailable = () => { byId('message').textContent = 'We couldn’t check your submission right now. Please try your original link again later.'; };
  if (demo) {
    const sample = (stage) => {
      for (const button of document.querySelectorAll('[data-stage]')) button.setAttribute('aria-pressed', String(button.dataset.stage === stage));
      show({ stage, name: 'Sample tool', updatedAt: '2026-12-12T00:00:00Z',
        note: stage === 'needs_changes' ? 'Please send a working product homepage URL.' : null,
        listing: stage === 'live' ? '/tools/chatgpt' : null });
    };
    for (const button of document.querySelectorAll('[data-stage]')) button.addEventListener('click', () => sample(button.dataset.stage));
    sample('received');
    return;
  }
  let active;
  function loadStatus() {
    if (active) active.abort();
    byId('card').hidden = true;
    const token = location.hash.slice(1);
    if (location.hash) history.replaceState(null, '', location.pathname);
    if (!/^[A-Za-z0-9_-]{43}$/.test(token)) { invalid(); return; }
    const pending = new AbortController();
    active = pending;
    byId('message').textContent = 'Checking your private link…';
    fetch(location.pathname, { method: 'POST', credentials: 'omit', cache: 'no-store', redirect: 'error',
      signal: pending.signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }) })
      .then(async (res) => {
        if (pending.signal.aborted) return;
        if (res.status === 404) { invalid(); return; }
        if (!res.ok) { unavailable(); return; }
        const item = await res.json();
        if (!pending.signal.aborted) show(item);
      })
      .catch(() => { if (!pending.signal.aborted) unavailable(); });
  }
  window.addEventListener('hashchange', loadStatus);
  window.addEventListener('pagehide', () => {
    if (active) active.abort();
    byId('card').hidden = true;
  });
  window.addEventListener('pageshow', event => { if (event.persisted) loadStatus(); });
  loadStatus();
})();
</script></body></html>`
  return new Response(html, {
    headers: {
      ...trackingHeaders,
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'`,
    },
  })
}
