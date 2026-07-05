// Build a fully self-contained single-file AETHER-WING.html.
// Inlines Three.js + all game modules (via an import-map of data: URLs) and
// the WAV soundtrack (base64). The result runs by double-click (file://).
import { readFileSync, writeFileSync, readdirSync } from 'fs';
import { join, posix } from 'path';

const ROOT = process.cwd();
const b64js = (src) => 'data:text/javascript;base64,' + Buffer.from(src, 'utf8').toString('base64');

// Rewrite an import specifier to a bare key resolved by the import map.
function rewrite(src, mapSpec) {
  return src.replace(/((?:import|export)[^'"]*?\bfrom\s*)(['"])([^'"]+)\2/g,
    (m, pre, q, spec) => `${pre}${q}${mapSpec(spec)}${q}`);
}

const imports = {}; // import-map entries

// --- three core (leaf) ---
imports['three'] = b64js(readFileSync(join(ROOT, 'vendor/three.module.js'), 'utf8'));

// --- vendor/jsm addons ---
function walk(dir, rel = '') {
  for (const name of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
    const r = rel ? posix.join(rel, name.name) : name.name;
    if (name.isDirectory()) walk(join(dir, name.name), r);
    else if (name.name.endsWith('.js')) {
      const src = readFileSync(join(ROOT, dir, name.name), 'utf8');
      const out = rewrite(src, (spec) => {
        if (spec === 'three') return 'three';
        if (spec.startsWith('.')) return 'jsm/' + posix.normalize(posix.join(posix.dirname(r), spec));
        return spec;
      });
      imports['jsm/' + r] = b64js(out);
    }
  }
}
walk('vendor/jsm');

// --- app modules (js/*.js) ---
for (const name of readdirSync(join(ROOT, 'js'))) {
  if (!name.endsWith('.js')) continue;
  let src = readFileSync(join(ROOT, 'js', name), 'utf8');
  // point audio at the inlined data URLs
  src = src.replace(/'\.\/assets\/audio\/theme_main\.wav'/g, 'globalThis.__AETHER_AUDIO.main')
           .replace(/'\.\/assets\/audio\/theme_combat\.wav'/g, 'globalThis.__AETHER_AUDIO.combat');
  const out = rewrite(src, (spec) => {
    if (spec === 'three') return 'three';
    if (spec.startsWith('./')) return 'app/' + spec.slice(2);
    if (spec.startsWith('../vendor/jsm/')) return 'jsm/' + spec.slice('../vendor/jsm/'.length);
    return spec;
  });
  imports['app/' + name] = b64js(out);
}

// --- audio (base64 data URLs) — prefer compact MP3, fall back to WAV ---
import { existsSync } from 'fs';
function audioURL(base) {
  const mp3 = join(ROOT, `assets/audio/${base}.mp3`);
  if (existsSync(mp3)) return 'data:audio/mpeg;base64,' + readFileSync(mp3).toString('base64');
  return 'data:audio/wav;base64,' + readFileSync(join(ROOT, `assets/audio/${base}.wav`)).toString('base64');
}
const audioMain = audioURL('theme_main');
const audioCombat = audioURL('theme_combat');

// --- assemble HTML ---
let html = readFileSync(join(ROOT, 'index.html'), 'utf8');
const importMap = JSON.stringify({ imports }, null, 0);
const inject =
  `<script>globalThis.__AETHER_AUDIO={main:${JSON.stringify(audioMain)},combat:${JSON.stringify(audioCombat)}};</script>\n` +
  `<script type="importmap">${importMap}</script>\n` +
  `<script type="module">import 'app/main.js';</script>`;

// replace the dev import-map + module script block
html = html.replace(
  /<script type="importmap">[\s\S]*?<\/script>\s*<script type="module" src="\.\/js\/main\.js"><\/script>/,
  inject);

const outFile = join(ROOT, 'AETHER-WING.html');
writeFileSync(outFile, html);
const mb = (Buffer.byteLength(html) / 1048576).toFixed(1);
console.log(`wrote AETHER-WING.html  (${mb} MiB, ${Object.keys(imports).length} modules inlined)`);
