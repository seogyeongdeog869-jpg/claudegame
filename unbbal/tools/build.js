#!/usr/bin/env node
/* Bundle the game into ONE self-contained HTML file (inline CSS + JS).
 * Usage: node unbbal/tools/build.js [out=unbbal/dist/unbbal.html]
 * External <link> tags (Google Fonts) are kept; local css/js are inlined in order. */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.resolve(process.argv[2] || path.join(ROOT, 'dist', 'unbbal.html'));

function isLocal(href) { return !/^(https?:)?\/\//i.test(href); }
function read(rel) {
  const file = path.resolve(ROOT, rel);
  if (!file.startsWith(ROOT)) throw new Error('outside root: ' + rel);
  return fs.readFileSync(file, 'utf8');
}

let html = read('index.html');
let inlinedCss = 0, inlinedJs = 0;

html = html.replace(/<link\s+rel="stylesheet"\s+href="([^"]+)"\s*\/?>/g, (tag, href) => {
  if (!isLocal(href)) return tag;
  inlinedCss++;
  return '<style>\n' + read(href).replace(/<\/style/gi, '<\\/style') + '\n</style>';
});

html = html.replace(/<script\s+src="([^"]+)"\s*><\/script>/g, (tag, src) => {
  if (!isLocal(src)) return tag;
  inlinedJs++;
  const code = read(src).replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
  return '<script>/* ' + src + ' */\n' + code + '\n</script>';
});

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, html);
const kb = (fs.statSync(OUT).size / 1024).toFixed(1);
console.log(`built ${path.relative(process.cwd(), OUT)} — ${kb} KB (${inlinedCss} css, ${inlinedJs} js inlined)`);
