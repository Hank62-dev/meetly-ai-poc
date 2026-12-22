import { inference, stt } from '@livekit/agents';
import * as deepgram from '@livekit/agents-plugin-deepgram';
import type { AudioFrame } from '@livekit/rtc-node';
import type { SttEvent, SttStream } from '../application/ports.ts';

export type SttProvider = 'deepgram' | 'soniox';

export function sttProvider(value = 'deepgram'): SttProvider {
  if (value === 'deepgram' || value === 'soniox') return value;
  throw new Error(`STT_PROVIDER phải là deepgram hoặc soniox, đang là "${value}"`);
}

function createEngine(provider: SttProvider): stt.STT {
  // Soniox đi qua LiveKit Inference: dùng key LiveKit, tính vào credit của project.
  if (provider === 'soniox') {
    return new inference.STT({
      model: 'soniox/stt-rt-v6',
      language: 'multi',
      modelOptions: { language_hints: ['vi', 'en'] },
    });
  }
  return new deepgram.STT({
    model: 'nova-3',
    language: 'multi',
    languageHint: ['vi', 'en'],
    endpointing: 100, // Deepgram khuyên dùng 100 ms cho chế độ multi
    utteranceEndMs: 1000, // vẫn chốt câu khi tiếng ồn làm endpointing không kích hoạt
  });
}

export function openSttStream(
  provider: SttProvider,
  log: (message: string, error?: unknown) => void,
): SttStream<AudioFrame> {
  // Mỗi phiên một instance để sự kiện lỗi trỏ đúng luồng.
  const engine = createEngine(provider);
  const stream = engine.stream();
  engine.on('error', (e) => {
    log(`STT ${provider} báo lỗi`, e.error);
    if (!e.recoverable) stream.close();
  });

  // Mốc thời gian của STT tính từ frame đầu tiên; âm thanh đến liên tục nên đổi ra giờ thật được.
  let startedAt: number | undefined;

  return {
    push: (frame) => {
      startedAt ??= Date.now();
      stream.pushFrame(frame);
    },
    end: () => stream.endInput(),
    close: () => {
      stream.close();
      void engine.close();
    },
    events: toEvents(stream, () => startedAt),
  };
}

async function* toEvents(stream: stt.SpeechStream, startedAt: () => number | undefined): AsyncIterable<SttEvent> {
  for await (const event of stream) {
    if (event.type === stt.SpeechEventType.END_OF_SPEECH) {
      yield { type: 'end' };
      continue;
    }
    const type =
      event.type === stt.SpeechEventType.INTERIM_TRANSCRIPT ? 'interim'
      : event.type === stt.SpeechEventType.FINAL_TRANSCRIPT ? 'final'
      : null;
    const data = event.alternatives?.[0];
    const text = data?.text.trim();
    if (!type || !data || !text) continue;
    const start = startedAt();
    const endedAt = start !== undefined && data.endTime > 0 ? start + data.endTime * 1000 : undefined;
    yield { type, text, lang: data.language, endedAt };
  }
}
