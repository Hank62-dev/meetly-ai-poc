// Thử Gemini Live Translate: phát file WAV 16 kHz theo tốc độ thật, đo độ trễ của bản dịch.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { GoogleGenAI, Modality, type LiveServerMessage } from '@google/genai';

const [model, target, ...files] = process.argv.slice(2);
if (!model || !target || !files.length) throw new Error('Dùng: pnpm live <model> <vi|en> <file.wav...>');

// Live Translate chỉ có ở v1beta; SDK 3.12.0 mặc định gọi v1 và nhận 404.
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY, httpOptions: { apiVersion: 'v1beta' } });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const CHUNK = 3200; // 100 ms PCM 16-bit 16 kHz

for (const file of files) {
  const wav = readFileSync(resolve(file));
  if (wav.readUInt32LE(24) !== 16000 || wav.readUInt16LE(22) !== 1) throw new Error(`${file}: cần WAV 16 kHz mono`);
  const pcm = wav.subarray(wav.indexOf('data', 12) + 8);

  // Lúc dứt lời = mẫu cuối còn đủ to.
  const samples = Array.from({ length: pcm.length >> 1 }, (_, i) => Math.abs(pcm.readInt16LE(i * 2)));
  const threshold = samples.reduce((a, b) => Math.max(a, b), 0) * 0.05;
  const speechMs = samples.findLastIndex((x) => x > threshold) / 16;

  let heard = '';
  let translated = '';
  let firstAt = 0;
  let lastAt = 0;
  let problem = '';
  let start = 0;
  try {
    const session = await ai.live.connect({
      model,
      config: {
        responseModalities: [Modality.AUDIO],
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        // echo = true để câu trộn không bị mất phần đã ở ngôn ngữ đích.
        translationConfig: { targetLanguageCode: target, echoTargetLanguage: true },
      },
      callbacks: {
        onmessage: (m: LiveServerMessage) => {
          heard += m.serverContent?.inputTranscription?.text ?? '';
          const out = m.serverContent?.outputTranscription?.text;
          if (!out) return;
          translated += out;
          lastAt = performance.now() - start;
          firstAt ||= lastAt;
        },
        onerror: (e) => (problem = e.message),
        onclose: (e) => {
          if (e.code !== 1000) problem ||= `${e.code} ${e.reason}`;
        },
      },
    });
    start = performance.now();
    const total = Math.ceil(pcm.length / CHUNK) + 80; // thêm 8 s im lặng
    for (let n = 0; n < total && !problem; n++) {
      const chunk = Buffer.alloc(CHUNK);
      pcm.subarray(n * CHUNK, (n + 1) * CHUNK).copy(chunk); // quá cuối file thì là im lặng
      session.sendRealtimeInput({ audio: { data: chunk.toString('base64'), mimeType: 'audio/pcm;rate=16000' } });
      await sleep(start + (n + 1) * 100 - performance.now());
    }
    session.close();
  } catch (e) {
    problem = String(e).slice(0, 200);
  }

  console.log(`\n${model} -> ${target}: ${file}`);
  console.log('  nghe :', heard.trim());
  console.log('  dịch :', translated.trim());
  if (firstAt)
    console.log(`  câu dài ${Math.round(speechMs)} ms | chữ đầu sau ${Math.round(firstAt)} ms từ lúc bắt đầu nói | chữ cuối sau dứt lời ${Math.round(lastAt - speechMs)} ms`);
  if (problem) console.log('  lỗi  :', problem);
}
process.exit(0);
