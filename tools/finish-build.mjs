// Runs after `ng build` and turns Angular's output into the files that GitHub Pages serves.
//  1. Angular writes every page as <route>/index.html. Pages needs privacy.html and 404.html to be files.
//  2. The privacy and 404 pages have nothing to run, so their scripts are removed and their policy allows none.
//  3. Each page gets its own Content-Security-Policy, with the hashes of the inline scripts it really contains.
import { createHash } from 'node:crypto';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const OUT = join(import.meta.dirname, '../dist/iruobe-ayomide-co/browser');
const WEB3FORMS = 'https://api.web3forms.com';
const SCRIPT = /<script\b([^>]*)>([\s\S]*?)<\/script>/g;

function fail(file, reason) {
  throw new Error(`${file}: ${reason}`);
}

/** Hashes of the inline scripts the browser would run. Data blocks such as JSON-LD are not scripts. */
function inlineScriptHashes(html) {
  return [...html.matchAll(SCRIPT)]
    .filter(([, attributes]) => !/\bsrc=/.test(attributes) && !/\btype="application\/(ld\+)?json"/.test(attributes))
    .map(([, , code]) => `'sha256-${createHash('sha256').update(code).digest('base64')}'`);
}

function policy({ scripts, connect, formAction }) {
  return [
    "default-src 'none'",
    scripts && `script-src ${scripts}`,
    connect && `connect-src ${connect}`,
    "style-src 'self' https://fonts.googleapis.com",
    'font-src https://fonts.gstatic.com',
    "img-src 'self' data:",
    "base-uri 'none'",
    `form-action ${formAction}`,
  ].filter(Boolean).join('; ');
}

function write(file, html, csp) {
  // The policy would silently block these in the browser, so stop the build instead.
  if (/<style\b|<[^>]+\s(style|on\w+)=/.test(html)) fail(file, 'inline styles and event handlers are blocked by the policy');
  if (/<base\b/.test(html)) fail(file, 'a <base> tag is blocked by the policy');

  const charset = '<meta charset="utf-8">';
  if (html.split(charset).length !== 2) fail(file, `expected exactly one ${charset}`);
  writeFileSync(join(OUT, file), html.replace(charset, `${charset}\n  <meta http-equiv="Content-Security-Policy" content="${csp}">`));
}

const home = readFileSync(join(OUT, 'index.html'), 'utf8');
write('index.html', home, policy({
  scripts: ["'self'", ...inlineScriptHashes(home)].join(' '),
  connect: WEB3FORMS,
  formAction: WEB3FORMS,
}));

for (const file of ['privacy.html', '404.html']) {
  const html = readFileSync(join(OUT, file, 'index.html'), 'utf8')
    .replace(SCRIPT, '')
    .replace(/<link rel="modulepreload"[^>]*>/g, '');
  if (/<script\b/.test(html)) fail(file, 'a script was left behind');
  rmSync(join(OUT, file), { recursive: true });
  write(file, html, policy({ formAction: "'none'" }));
}

// An empty shell for pages rendered in the browser. This site has none.
rmSync(join(OUT, 'index.csr.html'), { force: true });
