import { AudioStream, type AudioFrame, type Track } from '@livekit/rtc-node';
import type { AudioSource } from '../application/ports.ts';

export function openTrackAudio(track: Track): AudioSource<AudioFrame> {
  const reader = new AudioStream(track, { sampleRate: 16000, numChannels: 1 }).getReader();
  let cancelled = false;
  return {
    frames: (async function* () {
      for (;;) {
        const { value, done } = await reader.read();
        if (done || cancelled) return;
        yield value;
      }
    })(),
    cancel: () => {
      if (cancelled) return;
      cancelled = true;
      void reader.cancel().catch(() => {});
    },
  };
}
