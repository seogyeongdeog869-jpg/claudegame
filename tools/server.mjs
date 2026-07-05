import http from 'http';
import { readFile } from 'fs/promises';
import { extname, join, normalize } from 'path';
const root = process.cwd();
const types = { '.html':'text/html', '.js':'text/javascript', '.wav':'audio/wav', '.json':'application/json', '.css':'text/css' };
const srv = http.createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p === '/') p = '/index.html';
    const fp = join(root, normalize(p).replace(/^(\.\.[/\\])+/, ''));
    const data = await readFile(fp);
    res.writeHead(200, { 'Content-Type': types[extname(fp)] || 'application/octet-stream' });
    res.end(data);
  } catch (e) { res.writeHead(404); res.end('404'); }
});
srv.listen(8099, () => console.log('serving on 8099'));
