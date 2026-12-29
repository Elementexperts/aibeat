const fs = require('node:fs');
const path = require('node:path');
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const statuses = {
  RECEIVED: ['Submission received', '#234e79', '#edf4fc'],
  PUBLISHED: ['Your tool is live', '#145732', '#eaf8ef'],
  CLARIFICATION: ['A few details to clarify', '#734600', '#fff6e5'],
  DEFERRED: ['Submission review update', '#485467', '#f0f3f7'],
  NOT_ACCEPTED: ['Submission review outcome', '#485467', '#f0f3f7'],
  DUPLICATE: ['Your existing AIBeat listing', '#234e79', '#edf4fc'],
  UPDATED: ['Your listing has been updated', '#234e79', '#edf4fc'],
};
function render(input) {
  const x = {...input};
  if (!statuses[x.status]) throw Error('Choose a documented status.');
  if (!x.toolName || !Array.isArray(x.paragraphs) || !x.paragraphs.length || x.paragraphs.some(p => typeof p !== 'string' || !p.trim())) throw Error('Tool name and message paragraphs are required.');
  const mode = x.mode || 'BRANDED';
  if (!['BRANDED', 'FOLLOW_UP'].includes(mode)) throw Error('Unknown mode.');
  const published = ['PUBLISHED', 'UPDATED', 'DUPLICATE'].includes(x.status);
  if (x.preview !== true && published && (!x.listingVerified || !x.listingUrl)) throw Error('Verify the live listing before generating this status.');
  if (x.listingUrl) {
    const u = new URL(x.listingUrl);
    if (u.protocol !== 'https:' || u.username || u.password || !['www.aibeat.dev', 'aibeat.dev'].includes(u.hostname) || !/^\/tools\/[a-z0-9-]+\/?$/.test(u.pathname) || u.search || u.hash) throw Error('Use a canonical HTTPS AIBeat tool URL.');
  }
  if (x.logoUrl) {
    const u = new URL(x.logoUrl);
    if (u.protocol !== 'https:' || u.username || u.password || u.hostname !== 'www.aibeat.dev' || !/^\/(?:tool-logos|automated-logos)\/[a-z0-9-]+\.(png|webp|jpg)$/.test(u.pathname) || u.search || u.hash) throw Error('Use a verified AIBeat-hosted raster logo.');
    if (!x.logoVerified) throw Error('Verify the logo before using it.');
  }
  if (x.enhancedPlacement && !['PUBLISHED', 'UPDATED'].includes(x.status)) throw Error('Do not promote paid placement in unresolved review messages.');
  const [title, ink, tint] = statuses[x.status];
  const preview = x.preview === true;
  const subject = `${preview ? '[PREVIEW — FICTIONAL] ' : ''}${x.toolName}: ${title}`;
  const greeting = `Hi ${x.recipientName || 'there'},`;
  const paragraphs = [...x.paragraphs];
  if (x.enhancedPlacement) paragraphs.push('If you would like to update the listing, add supporting visuals or discuss enhanced or featured placement, reply here. We can explain the scope and pricing before you decide. No paid upgrade has been activated.');
  const questions = x.questions || [];
  if (!Array.isArray(questions) || questions.some(q => typeof q !== 'string')) throw Error('Questions must be text.');
  // Preview links never masquerade as real published pages.
  const url = preview ? 'https://aibeat.example/tools/example-tool' : x.listingUrl;
  const showLink = published && Boolean(url);
  const plain = [preview ? 'FICTIONAL PREVIEW — no publication claim or real listing link.\n' : '', greeting, ...paragraphs, ...questions.map((q,i) => `${i+1}. ${q}`), showLink ? `View ${x.status === 'UPDATED' ? 'updated ' : ''}listing${preview ? ' (sample URL)' : ''}: ${url}` : '', 'Best,\nNomoz\nAIBeat', 'Reply to this email for submission support.\nhello@aibeat.dev'].filter(Boolean).join('\n\n');
  const body = `<p style="margin:0 0 16px">${escape(greeting)}</p>${paragraphs.map(p=>`<p style="margin:0 0 16px">${escape(p)}</p>`).join('')}${questions.length ? `<ol style="padding-left:22px;margin:0 0 20px">${questions.map(q=>`<li style="margin-bottom:10px">${escape(q)}</li>`).join('')}</ol>` : ''}`;
  const action = showLink ? `<table role="presentation" cellspacing="0" cellpadding="0"><tr><td bgcolor="#5033ad" style="border-radius:6px;mso-padding-alt:14px 20px"><a href="${escape(url)}" style="display:inline-block;padding:14px 20px;color:#ffffff;font-weight:bold;text-decoration:none">${preview ? 'View sample listing' : 'View your listing'} &rarr;</a></td></tr></table><p style="font-size:12px;line-height:18px;margin:10px 0 22px;word-break:break-all"><a href="${escape(url)}" style="color:#5033ad">${escape(url)}</a>${preview ? '<br>Placeholder only — no listing has been published.' : ''}</p>` : '<p style="margin:0 0 22px;color:#485467">Please reply directly to this email.</p>';
  const signature = '<p style="margin:0">Best,<br><strong>Nomoz</strong><br>AIBeat</p>';
  let html;
  if (mode === 'FOLLOW_UP') html = `<div style="font:15px/1.6 Arial,sans-serif;color:#20283b">${preview ? '<p><strong>FICTIONAL PREVIEW</strong></p>' : ''}${body}${showLink ? `<p><a href="${escape(url)}">${escape(url)}</a></p>` : ''}${signature}</div>`;
  else html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(subject)}</title><style>@media only screen and (max-width:480px){.email-pad{padding:20px 16px!important}.email-title{font-size:23px!important}}</style></head><body style="margin:0;padding:0;background:#eef1f7;color:#20283b;font:16px/1.6 Arial,Helvetica,sans-serif"><div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all">${escape(preview ? 'Fictional AIBeat email preview.' : `${title} — ${x.toolName}.`)}</div><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:24px 10px"><!--[if mso]><table role="presentation" width="580"><tr><td><![endif]--><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background:#ffffff;border:1px solid #dce2ed;border-radius:12px;overflow:hidden"><tr><td bgcolor="#15192c" class="email-pad" style="padding:24px;color:#ffffff"><div style="font-size:26px;font-weight:bold">AI<span style="color:#bdabff">Beat</span></div><div style="font-size:11px;letter-spacing:1.5px;color:#d3caef;margin-top:6px">${preview ? 'FICTIONAL EMAIL PREVIEW' : 'TOOL SUBMISSIONS'}</div></td></tr><tr><td class="email-pad" style="padding:24px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td bgcolor="${tint}" style="padding:16px;border-left:3px solid ${ink};color:${ink}"><div style="font-size:11px;font-weight:bold;letter-spacing:1px">${preview ? 'SAMPLE STATUS: ' : ''}${escape(x.status.replaceAll('_',' '))}</div><h1 class="email-title" style="font-size:26px;line-height:1.25;margin:6px 0 0">${escape(title)}</h1></td></tr></table><table role="presentation" cellspacing="0" cellpadding="0" style="margin:20px 0"><tr>${x.logoUrl ? `<td style="padding-right:12px"><img src="${escape(x.logoUrl)}" width="44" height="44" alt="${escape(x.toolName)} logo" style="display:block;border:0"></td>` : ''}<td style="font-weight:bold;font-size:17px">${escape(x.toolName)}</td></tr></table>${body}${action}${signature}</td></tr><tr><td bgcolor="#f8f9fc" class="email-pad" style="padding:16px 24px;border-top:1px solid #e4e8f1;font-size:12px;line-height:19px;color:#505d73">Reply to this email for submission support.<br><a href="https://www.aibeat.dev" style="color:#5033ad">AIBeat</a> &nbsp;&middot;&nbsp; <a href="mailto:hello@aibeat.dev" style="color:#5033ad">hello@aibeat.dev</a>${preview ? '<br>Fictional sample for design review only.' : ''}</td></tr></table><!--[if mso]></td></tr></table><![endif]--></td></tr></table></body></html>`;
  return {subject, html, text: plain};
}
module.exports = {render};
if (require.main === module) {
  const [inputFile, outputPrefix] = process.argv.slice(2);
  if (!inputFile || !outputPrefix) throw Error('Usage: node render.cjs input.json output-prefix');
  const result = render(JSON.parse(fs.readFileSync(inputFile, 'utf8').replace(/^\uFEFF/,'')));
  fs.mkdirSync(path.dirname(outputPrefix), {recursive:true});
  fs.writeFileSync(`${outputPrefix}.html`,result.html);
  fs.writeFileSync(`${outputPrefix}.txt`,`Subject: ${result.subject}\n\n${result.text}`);
  console.log('Saved HTML and plain-text files. No email was sent.');
}
