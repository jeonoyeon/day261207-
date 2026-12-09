import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const port = Number(process.env.FIND_BOARD_PORT || 8000);
const types = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
  json: 'application/json; charset=utf-8',
  md: 'text/plain; charset=utf-8',
  svg: 'image/svg+xml',
  png: 'image/png'
};

const allowedFiles = new Set([
  'index.html', 'about.html', 'guestbook.html', 'styles.css', 'app.js',
  'home.js', 'theme.js', 'course.css', 'load-config.js', 'weather.js', 'config.json',
  'config.example.json', 'README.md'
]);

const server = createServer(async (request, response) => {
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }

  try {
    const host = new URL('http://' + request.headers.host).hostname;
    if (!['localhost', '127.0.0.1'].includes(host)) {
      response.writeHead(403).end();
      return;
    }
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const file = pathname === '/' ? 'index.html' : pathname.slice(1);
    if (!allowedFiles.has(file) && !/^(images|screenshots)\/[\w.-]+\.(svg|png)$/.test(file)) {
      response.writeHead(404).end();
      return;
    }

    const data = await readFile(new URL('./' + file, import.meta.url));
    response.writeHead(200, {
      'Content-Type': types[file.split('.').pop()],
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff'
    }).end(request.method === 'HEAD' ? undefined : data);
  } catch (error) {
    const status = error.code === 'ENOENT' ? 404 : error instanceof URIError ? 400 : 500;
    response.writeHead(status).end();
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log('아차차 local: http://localhost:' + port + '/');
});
