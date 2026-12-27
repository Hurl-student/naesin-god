// 내 컴퓨터나 일반 Node 서버에서 돌릴 때 쓴다: npm start
import http from 'node:http'; import fs from 'node:fs/promises'; import path from 'node:path'; import { Readable } from 'node:stream'; import { fileURLToPath } from 'node:url';
import { GET, POST } from './api/ai.js';
const root = path.dirname(fileURLToPath(import.meta.url)), T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.glb': 'model/gltf-binary' };
http.createServer(async (q, r) => {
  const u = new URL(q.url, 'http://x');
  if (u.pathname === '/api/ai') {
    const stop = new AbortController(); r.on('close', () => stop.abort());
    const req = new Request('http://' + q.headers.host + q.url, { method: q.method, headers: { ...q.headers, 'x-real-ip': q.socket.remoteAddress }, signal: stop.signal, ...(q.method === 'POST' ? { body: Readable.toWeb(q), duplex: 'half' } : {}) });
    const a = q.method === 'POST' ? await POST(req) : GET(); r.writeHead(a.status, Object.fromEntries(a.headers)); return Readable.fromWeb(a.body).on('error', () => {}).pipe(r);
  }
  const f = path.join(root, u.pathname === '/' ? 'index.html' : decodeURIComponent(u.pathname)), rel = path.relative(root, f);
  if (!T[path.extname(f)] || rel.startsWith('..') || /^(node_modules|api)\b|[\\/]\./.test(rel)) { r.writeHead(404); return r.end(); }
  try { const d = await fs.readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] }); r.end(d); } catch { r.writeHead(404); r.end(); }
}).listen(process.env.PORT || 3000, () => console.log('http://localhost:' + (process.env.PORT || 3000)));
