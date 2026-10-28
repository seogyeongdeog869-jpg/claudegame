#!/usr/bin/env node
/* Bundle the game into ONE self-contained HTML file (inline CSS + JS) — the shareable artifact.
 * Usage: node unbbal/tools/build.js [out=unbbal/dist/unbbal.html]
 * External <link> tags (Google Fonts) are kept (the game falls back to system fonts offline); every local
 * stylesheet / classic script referenced by index.html is inlined in order. Works from file:// as is. */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.resolve(process.argv[2] || path.join(ROOT, 'dist', 'unbbal.html'));

function isLocal(href) { return !/^(https?:|data:)?\/\//i.test(href) && !/^data:/i.test(href); }
function read(rel) {
  const file = path.resolve(ROOT, rel);
  if (!file.startsWith(ROOT + path.sep)) throw new Error('outside root: ' + rel);
  return fs.readFileSync(file, 'utf8');
}

let html = read('index.html');
let inlinedCss = 0, inlinedJs = 0, bytesIn = 0;
const version = (/UB\.VERSION\s*=\s*'([^']+)'/.exec(read('js/boot.js')) || [])[1] || '?';

html = html.replace(/<link\s+rel="stylesheet"\s+href="([^"]+)"\s*\/?>/g, (tag, href) => {
  if (!isLocal(href)) return tag;
  const css = read(href);
  inlinedCss++; bytesIn += css.length;
  return '<style>/* ' + href + ' */\n' + css.replace(/<\/style/gi, '<\\/style') + '\n</style>';
});

html = html.replace(/<script\s+src="([^"]+)"\s*><\/script>/g, (tag, src) => {
  if (!isLocal(src)) return tag;
  const js = read(src);
  inlinedJs++; bytesIn += js.length;
  // keep the HTML parser out of script bodies: "</script" and "<!--" can appear inside strings / regexes
  const code = js.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
  return '<script>/* ' + src + ' */\n' + code + '\n</script>';
});

const leftovers = html.match(/<(script|link)[^>]+(src|href)="(?!https?:|data:)[^"]+"/g);
if (leftovers) throw new Error('local references left un-inlined: ' + leftovers.join(', '));

html = html.replace('<head>', '<head>\n<!-- 운빨존망겜 v' + version + ' — single-file build (' + new Date().toISOString().slice(0, 10) +
  '). Source: index.html + css/ + js/. PeerJS 1.5.5 (MIT) inlined. -->');

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, html);
const kb = (fs.statSync(OUT).size / 1024).toFixed(1);
console.log(`built ${path.relative(process.cwd(), OUT)} — ${kb} KB (v${version}, ${inlinedCss} css, ${inlinedJs} js inlined)`);
