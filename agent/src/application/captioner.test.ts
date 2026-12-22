import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Transcript } from '@poc/protocol';
import { Captioner } from './captioner.ts';
import type { AudioSource, SttEvent, SttStream } from './ports.ts';

/** Hàng đợi bất đồng bộ tối giản cho audio và sự kiện STT giả. */
class Channel<T> implements AsyncIterable<T> {
  private items: T[] = [];
  private wake: (() => void) | undefined;
  private closed = false;
  push(item: T) { this.items.push(item); this.wake?.(); }
  close() { this.closed = true; this.wake?.(); }
  async *[Symbol.asyncIterator]() {
    for (;;) {
      while (this.items.length) yield this.items.shift()!;
      if (this.closed) return;
      await new Promise<void>((r) => (this.wake = r));
    }
  }
}

class FakeStt implements SttStream<string> {
  events = new Channel<SttEvent>();
  frames: string[] = [];
  closed = false;
  push(frame: string) { this.frames.push(frame); }
  end() { this.events.close(); }
  close() { this.closed = true; this.events.close(); }
}

const microphone = () => {
  const frames = new Channel<string>();
  return { frames, cancel: () => frames.close() } satisfies AudioSource<string>;
};

function setup() {
  const streams: FakeStt[] = [];
  const published: Transcript[] = [];
  const health: boolean[] = [];
  let id = 0;
  const captioner = new Captioner<string>({
    openStt: () => { const s = new FakeStt(); streams.push(s); return s; },
    publish: async (t) => void published.push(t),
    reportHealth: (ok) => health.push(ok),
    newId: () => `s${++id}`,
    retryDelayMs: 1,
  });
  return { captioner, streams, published, health };
}

const tick = () => new Promise((r) => setTimeout(r, 30));
const an = { identity: 'u_an', name: 'An' };
const binh = { identity: 'u_binh', name: 'Bình' };

test('labels overlapping speech with the right speaker', async () => {
  const { captioner, streams, published } = setup();
  captioner.start('t1', an, microphone);
  captioner.start('t2', binh, microphone);
  await tick();
  streams[1]!.events.push({ type: 'interim', text: 'hello', lang: 'en' });
  streams[0]!.events.push({ type: 'final', text: 'xin chào', lang: 'vi' });
  streams[0]!.events.push({ type: 'end' });
  await tick();

  assert.deepEqual(
    published.map((p) => [p.speakerName, p.text, p.isFinal]),
    [['Bình', 'hello', false], ['An', 'xin chào', false], ['An', 'xin chào', true]],
  );
  await captioner.stopAll();
});

test('forwards audio and leaves no STT stream open after the speaker stops', async () => {
  const { captioner, streams, published } = setup();
  const mic = microphone();
  captioner.start('t1', an, () => mic);
  await tick();
  mic.frames.push('frame');
  await tick();
  streams[0]!.events.push({ type: 'interim', text: 'dở dang', lang: 'vi' });
  await captioner.stop('t1');

  assert.deepEqual(streams[0]!.frames, ['frame']);
  assert.equal(streams[0]!.closed, true);
  assert.equal(published.at(-1)!.isFinal, true);
  assert.equal(streams.length, 1);
});

test('starting the same microphone twice opens one stream', async () => {
  const { captioner, streams } = setup();
  captioner.start('t1', an, microphone);
  captioner.start('t1', an, microphone);
  await tick();
  assert.equal(streams.length, 1);
  await captioner.stopAll();
});

test('reopens a stream that dies, and reports after giving up', async () => {
  const { captioner, streams, health } = setup();
  captioner.start('t1', an, microphone);
  for (let i = 0; i < 4; i++) {
    await tick();
    streams[i]!.events.close(); // STT tự đóng khi mic vẫn bật
  }
  await tick();

  assert.equal(streams.length, 4);
  assert.ok(streams.every((s) => s.closed));
  assert.equal(health.at(-1), false);
  await captioner.stopAll();
});
