// Build factory.html: inline CSS + assets + all JS modules into one file.
// Run: node tools/gen-assets.mjs && node tools/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');

const css = read('src/style.css');
const body = read('src/body.html');
const assets = read('build/assets.js');

const jsDir = path.join(ROOT, 'src/js');
const modules = fs.readdirSync(jsDir).filter(f => f.endsWith('.js')).sort();
let game = '';
for (const m of modules) {
  game += `\n// ==== ${m} ====\n` + read('src/js/' + m);
}

const html = `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Factory Frontier — 공장 건설 게임</title>
<style>
${css}
</style>
</head>
<body>
${body}
<script>
${assets}
</script>
<script>
${game}
</script>
</body>
</html>
`;
fs.writeFileSync(path.join(ROOT, 'factory.html'), html);
console.log(`factory.html: ${(html.length / 1024 / 1024).toFixed(2)} MB (${modules.length} modules)`);
