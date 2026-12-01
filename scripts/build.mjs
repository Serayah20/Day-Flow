// Builds the deployable site into dist/.
//
//   SUPABASE_URL=https://xxxx.supabase.co SUPABASE_ANON_KEY=eyJ... npm run build
//
// - injects the Supabase URL + anon (public) key into index.html
// - refuses to build with a service_role / secret key, so it can never reach the browser
// - precompiles the JSX (no in-browser Babel in production)
// - bundles React, ReactDOM and supabase-js next to the page (no CDN needed, works offline)
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Babel = require('@babel/standalone');

const fail = msg => { console.error(`\n✖ DayFlow build: ${msg}\n`); process.exit(1); };
const env = k => (process.env[k] || '').trim().replace(/^["']|["']$/g, '');

const url = env('SUPABASE_URL').replace(/\/+$/, '');
const key = env('SUPABASE_ANON_KEY');
const localOnly = env('DAYFLOW_LOCAL_ONLY') === '1';

if (!url || !key) {
  if (!localOnly) fail('SUPABASE_URL and SUPABASE_ANON_KEY must be set (Vercel → Project → Settings → Environment Variables).\n  To build without accounts on purpose, set DAYFLOW_LOCAL_ONLY=1.');
  console.warn('⚠ Building in local-only mode (no accounts / sync).');
} else {
  if (!/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(url) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(url)) fail('SUPABASE_URL should look like https://your-project.supabase.co');
  if (/^sb_secret_/.test(key)) fail('SUPABASE_ANON_KEY is a SECRET key. Use the anon / publishable key — never a secret key in the browser.');
  const parts = key.split('.');
  if (parts.length === 3) {
    let role = null;
    try { role = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')).role; } catch (e) {}
    if (role && role !== 'anon') fail(`SUPABASE_ANON_KEY has role "${role}". Use the anon public key — the service_role key must never be shipped to the browser.`);
  } else if (!/^sb_publishable_/.test(key)) {
    console.warn('⚠ SUPABASE_ANON_KEY does not look like an anon JWT or sb_publishable_ key — double-check it.');
  }
}

let html = readFileSync('index.html', 'utf8');
const swap = (from, to) => {
  if (!html.includes(from)) fail(`could not find ${from} in index.html`);
  html = html.replace(from, () => to);
};

swap('"%%SUPABASE_URL%%"', JSON.stringify(url));
swap('"%%SUPABASE_ANON_KEY%%"', JSON.stringify(key));

// vendor scripts (same versions as the CDN tags used when opening index.html directly)
mkdirSync('dist/vendor', { recursive: true });
const vendor = [
  ['https://unpkg.com/react@18.3.1/umd/react.production.min.js', 'react/umd/react.production.min.js', 'react.production.min.js'],
  ['https://unpkg.com/react-dom@18.3.1/umd/react-dom.production.min.js', 'react-dom/umd/react-dom.production.min.js', 'react-dom.production.min.js'],
  ['https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js', '@supabase/supabase-js/dist/umd/supabase.js', 'supabase.js'],
];
for (const [cdn, mod, name] of vendor) {
  copyFileSync(`node_modules/${mod}`, `dist/vendor/${name}`);
  swap(`src="${cdn}" crossorigin`, `src="vendor/${name}"`);
}
swap('<script src="https://unpkg.com/@babel/standalone@7.24.7/babel.min.js" crossorigin></script>\n', '');

// precompile the JSX
const m = html.match(/<script type="text\/babel" data-presets="react">([\s\S]*?)<\/script>/);
if (!m) fail('could not find the app script');
let code;
try { code = Babel.transform(m[1], { presets: ['react'], sourceType: 'script', compact: false }).code; }
catch (e) { fail(`JSX compile error: ${e.message}`); }
html = html.replace(m[0], () => `<script>\n${code.replace(/<\/script/gi, '<\\/script')}\n</script>`);

writeFileSync('dist/index.html', html);
for (const f of ['sw.js', 'manifest.json', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png']) copyFileSync(f, `dist/${f}`);
try { rmSync('dist/.gitkeep'); } catch (e) {}
console.log(`✓ DayFlow built → dist/  (${localOnly && !key ? 'local-only' : 'accounts + sync: ' + url})`);
