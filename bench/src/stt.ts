// S1: đo WER và độ trễ câu cuối của từng STT trên các file thu âm, phát theo tốc độ thật.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inference, initializeLogger, stt } from '@livekit/agents';
import * as deepgram from '@livekit/agents-plugin-deepgram';
import * as soniox from '@livekit/agents-plugin-soniox';
import { AudioFrame } from '@livekit/rtc-node';
import { wordErrors } from './wer.ts';

initializeLogger({ pretty: true, level: 'warn' });

const providers: Record<string, () => stt.STT> = {
  'nova-3-vi': () => new deepgram.STT({ model: 'nova-3', language: 'vi' }),
  'nova-3-multi': () => new deepgram.STT({ model: 'nova-3', language: 'multi', endpointing: 100 }),
  soniox: () => new soniox.STT({ languageHints: ['vi', 'en'] }),
  // Soniox qua LiveKit Inference: tính vào credit LiveKit, không cần số dư Soniox.
  'soniox-livekit': () => new inference.STT({ model: 'soniox/stt-rt-v6', language: 'multi' }),
};

const RATE = 16000;
const FRAME = RATE / 50; // 20 ms
const sentences: { id: string; lang: string; text: string }[] = JSON.parse(
  readFileSync(new URL('../sentences.json', import.meta.url), 'utf8'),
);
const root = process.argv[2] ? resolve(process.argv[2]) : fileURLToPath(new URL('../../recordings', import.meta.url));

function readPcm(path: string): Int16Array {
  const buf = readFileSync(path);
  // Chỉ đọc đúng định dạng trang thu âm tạo ra.
  if (buf.readUInt16LE(22) !== 1 || buf.readUInt32LE(24) !== RATE || buf.readUInt16LE(34) !== 16)
    throw new Error(`${path}: cần WAV PCM 16 kHz mono 16-bit`);
  const data = buf.indexOf('data', 12) + 8;
  return new Int16Array(buf.buffer.slice(buf.byteOffset + data, buf.byteOffset + buf.length - ((buf.length - data) % 2)));
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function transcribe(engine: stt.STT, pcm: Int16Array) {
  const stream = engine.stream();
  const finals: string[] = [];
  let finalAt = 0;
  const reading = (async () => {
    for await (const ev of stream) {
      if (ev.type !== stt.SpeechEventType.FINAL_TRANSCRIPT) continue;
      const text = ev.alternatives?.[0]?.text?.trim();
      if (!text) continue;
      finals.push(text);
      finalAt = performance.now();
    }
  })();

  // Khung có tiếng cuối cùng = lúc dứt lời.
  const peak = pcm.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
  let lastVoiced = 0;
  for (let i = 0; i < pcm.length; i++) if (Math.abs(pcm[i]!) > peak * 0.05) lastVoiced = i;

  const total = Math.ceil(pcm.length / FRAME) + 150; // thêm 3 s im lặng
  const start = performance.now();
  let speechEndAt = 0;
  for (let n = 0; n < total; n++) {
    const chunk = new Int16Array(FRAME);
    chunk.set(pcm.subarray(n * FRAME, (n + 1) * FRAME));
    stream.pushFrame(new AudioFrame(chunk, RATE, 1, FRAME));
    if (!speechEndAt && (n + 1) * FRAME > lastVoiced) speechEndAt = performance.now();
    await sleep(start + (n + 1) * 20 - performance.now());
  }
  stream.endInput();
  await Promise.race([reading, sleep(5000)]);
  stream.close();
  return { text: finals.join(' '), latencyMs: finalAt ? Math.round(finalAt - speechEndAt) : null };
}

if (!existsSync(root)) throw new Error(`Chưa có ${root}. Chạy "pnpm record" để thu âm trước.`);
const files = readdirSync(root, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.wav'));
const rows: Record<string, unknown>[] = [];
const totals = new Map<string, { errors: number; words: number; latency: number[]; missed: number }>();

for (const [name, create] of Object.entries(providers)) {
  const engine = create();
  let failure = '';
  engine.on('error', (e) => (failure = String(e.error).slice(0, 200)));
  const mine: [string, Awaited<ReturnType<typeof transcribe>>][] = [];
  for (const file of files) {
    const id = file.split(/[\\/]/).at(-1)!.replace('.wav', '');
    const sentence = sentences.find((s) => s.id === id);
    if (!sentence) continue;
    const result = await transcribe(engine, readPcm(resolve(root, file)));
    if (failure) break;
    mine.push([file, result]);
    console.log(name, file, `${result.latencyMs}ms`, result.text);
  }
  // Lỗi từ phía nhà cung cấp (key, số dư, mạng) không phải là kết quả nhận dạng sai.
  if (failure) {
    console.error(`Bỏ qua ${name}: ${failure}`);
    continue;
  }
  for (const [file, { text, latencyMs }] of mine) {
    const id = file.split(/[\\/]/).at(-1)!.replace('.wav', '');
    const sentence = sentences.find((s) => s.id === id)!;
    const score = wordErrors(sentence.text, text);
    rows.push({ provider: name, file, reference: sentence.text, text, latencyMs, ...score });
    for (const key of [`${name} | ${sentence.lang}`, `${name} | all`]) {
      const t = totals.get(key) ?? { errors: 0, words: 0, latency: [], missed: 0 };
      t.errors += score.errors;
      t.words += score.total;
      if (latencyMs === null) t.missed++;
      else t.latency.push(latencyMs);
      totals.set(key, t);
    }
  }
}

const summary = [...totals].map(([key, t]) => {
  const sorted = t.latency.sort((a, b) => a - b);
  const pct = (p: number) => sorted[Math.max(0, Math.ceil(sorted.length * p) - 1)];
  return { key, wer: `${((100 * t.errors) / t.words).toFixed(1)}%`, p50: pct(0.5), p95: pct(0.95), noResult: t.missed };
});
console.table(summary);
mkdirSync(new URL('../../out/', import.meta.url), { recursive: true });
writeFileSync(new URL('../../out/stt.json', import.meta.url), JSON.stringify({ summary, rows }, null, 2));
process.exit(0);
