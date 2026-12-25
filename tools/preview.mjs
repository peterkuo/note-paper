import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { networkInterfaces } from 'node:os';
import { BlockList } from 'node:net';
import { pathToFileURL } from 'node:url';

const types = {
  '.json': 'application/json; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.shortcut': 'application/octet-stream'
};

const port = Number(process.argv[2] || 4173);
const lan = process.argv[3] === '--lan' ? process.argv[4] : null;
const hosts = ['127.0.0.1'];
const clients = new BlockList();
if (lan) {
  // Only opt in on a local private interface, and only serve its own subnet.
  const nic = Object.values(networkInterfaces()).flat()
    .find(n => n.family === 'IPv4' && !n.internal && n.address === lan);
  if (!nic?.cidr || !/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(lan)) {
    throw Error('Expected a private IPv4 address on this computer');
  }
  const network = lan.split('.').map((part,i)=>Number(part) & Number(nic.netmask.split('.')[i])).join('.');
  clients.addSubnet(network, Number(nic.cidr.split('/')[1]));
  hosts.push(lan);
}

const allowed = /^(index\.html|versions\.js|history\/(?:index\.json|v\d{3,}\.html)|offline\.html|LICENSE|download\.js|style\.css|app\.js|version\.js|locales\.js|site\.js|sitemap\.xml|sw\.js|home-names\.js|manifest(?:-[a-z]{2}(?:-[A-Z]{2})?)?\.webmanifest|icons\/(?:app|canvas)-\d+\.png|tools\/note-paper\.shortcut)$/;
export function isAllowedPreviewFile(file) {
  return allowed.test(file);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
for (const host of hosts) {
  const server = createServer(async (req, res) => {
    if (host === lan && (!clients.check(req.socket.remoteAddress) ||
        req.headers.host !== host + ':' + port)) return res.writeHead(403).end();
    if (!['GET','HEAD'].includes(req.method)) return res.writeHead(405).end();
    const path = req.url.split('?')[0];
    const file = path === '/' ? 'index.html' : path.slice(1);
    if (!allowed.test(file)) return res.writeHead(404).end();
    try {
      const data = await readFile(new URL('../' + file, import.meta.url));
      const headers = {
        'Content-Type': types[extname(file)] || 'text/plain; charset=utf-8',
        'Content-Length': data.length,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer'
      };
      // Let the HTML download attribute supply the localized filename.
      if (file === 'tools/note-paper.shortcut') headers['Content-Disposition'] = 'attachment';
      res.writeHead(200, headers);
      res.end(req.method === 'HEAD' ? undefined : data);
    } catch {
      res.writeHead(404).end();
    }
  });
  server.listen(port, host, () => console.log('http://' + host + ':' + server.address().port + '/'));
}
}
