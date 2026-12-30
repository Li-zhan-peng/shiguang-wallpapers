// 零依赖静态服务器：直接托管 dist，并把 /api/* 反向代理到本机后端 8080。
// 用法（需先启动后端）：node scripts/serve-dist.mjs [端口，默认 4173]
// 可选环境变量：PORT、LUMIWALL_BACKEND（默认 http://127.0.0.1:8080）
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, '..', 'dist');
const port = Number(process.env.PORT || process.argv[2] || 4173);
const backend = new URL(process.env.LUMIWALL_BACKEND || 'http://127.0.0.1:8080');
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.map': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
};

if (!fs.existsSync(path.join(distDir, 'index.html'))) {
  console.error('找不到 dist/index.html，请先在前端目录执行 npm run build。');
  process.exit(1);
}

const server = http.createServer((req, res) => {
  let url;
  try { url = new URL(req.url, `http://127.0.0.1:${port}`); }
  catch { res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Bad request'); }

  // 同源代理：/api/... 原样转发给后端（后端 context-path 也是 /api）。
  if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
    const proxyReq = http.request({
      hostname: backend.hostname,
      port: backend.port || (backend.protocol === 'https:' ? 443 : 80),
      method: req.method,
      path: req.url,
      headers: { ...req.headers, host: backend.host },
    }, (proxyRes) => {
      res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
      proxyRes.pipe(res);
    });
    proxyReq.on('error', (err) => {
      if (!res.headersSent) res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ code: 502, message: '后端未启动或无法连接: ' + err.message, data: null }));
    });
    req.pipe(proxyReq);
    return;
  }

  let rel;
  try { rel = decodeURIComponent(url.pathname); }
  catch { res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Bad request'); }
  const requested = rel === '/' ? '/index.html' : rel;
  let filePath = path.resolve(distDir, '.' + requested);
  if (filePath !== distDir && !filePath.startsWith(distDir + path.sep)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Forbidden');
  }
  fs.stat(filePath, (err, st) => {
    if (err || !st.isFile()) {
      // 前端 history 路由（/wallpapers/46、/admin/dashboard 等）回退到 index.html。
      if (path.extname(rel) === '') return sendFile(path.join(distDir, 'index.html'));
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not found');
    }
    sendFile(filePath);
  });
  function sendFile(fp) {
    const ext = path.extname(fp).toLowerCase();
    res.writeHead(200, {
      'Content-Type': mime[ext] || 'application/octet-stream',
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600',
    });
    fs.createReadStream(fp).pipe(res);
  }
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') console.error(`端口 ${port} 被占用，可换一个：node scripts/serve-dist.mjs 4174`);
  else console.error(err.message);
  process.exit(1);
});
server.listen(port, '127.0.0.1', () => {
  console.log(`lumiwall 前端已启动: http://127.0.0.1:${port}`);
  console.log(`接口代理: /api/* -> ${backend.origin}/api/*`);
  console.log('按 Ctrl+C 停止');
});
