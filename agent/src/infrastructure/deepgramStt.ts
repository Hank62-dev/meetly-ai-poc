import { stt } from '@livekit/agents';
import * as deepgram from '@livekit/agents-plugin-deepgram';
import type { AudioFrame } from '@livekit/rtc-node';
import type { SttEvent, SttStream } from '../application/ports.ts';

export function openDeepgramStream(log: (message: string, error?: unknown) => void): SttStream<AudioFrame> {
  // Mỗi phiên một instance để sự kiện lỗi trỏ đúng luồng.
  const engine = new deepgram.STT({
    model: 'nova-3',
    language: 'multi',
    languageHint: ['vi', 'en'],
    endpointing: 100, // Deepgram khuyên dùng 100 ms cho chế độ multi
    utteranceEndMs: 1000, // vẫn chốt câu khi tiếng ồn làm endpointing không kích hoạt
  });
  const stream = engine.stream();
  engine.on('error', (e) => {
    log('Deepgram báo lỗi', e.error);
    if (!e.recoverable) stream.close();
  });

  return {
    push: (frame) => stream.pushFrame(frame),
    end: () => stream.endInput(),
    close: () => {
      stream.close();
      void engine.close();
    },
    events: toEvents(stream),
  };
}

async function* toEvents(stream: stt.SpeechStream): AsyncIterable<SttEvent> {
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
    if (type && data && text) yield { type, text, lang: data.language };
  }
}
