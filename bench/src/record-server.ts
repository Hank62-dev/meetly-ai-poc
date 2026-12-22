// Trang thu âm 30 câu mẫu, lưu WAV 16 kHz mono vào ../recordings/<tên người đọc>/.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';

const root = new URL('../../recordings/', import.meta.url);
const sentences = readFileSync(new URL('../sentences.json', import.meta.url));
const page = readFileSync(new URL('./record.html', import.meta.url));

createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const speaker = url.searchParams.get('speaker') ?? '';
  const id = url.searchParams.get('id') ?? '';
  const safe = /^[a-z0-9-]{1,30}$/;

  if (url.pathname === '/') return res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(page);
  if (url.pathname === '/sentences') return res.writeHead(200, { 'content-type': 'application/json' }).end(sentences);
  if (url.pathname === '/done' && safe.test(speaker)) {
    const dir = new URL(`${speaker}/`, root);
    const done = existsSync(dir) ? readdirSync(dir).map((f) => f.replace('.wav', '')) : [];
    return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(done));
  }
  // Chỉ nhận từ chính trang này: trang web khác không đặt được Content-Type audio/wav mà không qua preflight.
  if (req.method === 'POST' && req.headers['content-type'] === 'audio/wav' && safe.test(speaker) && safe.test(id)) {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on('data', (c: Buffer) => {
      size += c.length;
      if (size > 5_000_000) req.destroy();
      else chunks.push(c);
    });
    req.on('end', () => {
      mkdirSync(new URL(`${speaker}/`, root), { recursive: true });
      writeFileSync(new URL(`${speaker}/${id}.wav`, root), Buffer.concat(chunks));
      res.writeHead(204).end();
    });
    return;
  }
  res.writeHead(404).end();
}).listen(5180, '127.0.0.1', () => console.log('Mở http://localhost:5180'));
