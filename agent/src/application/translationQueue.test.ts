import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { TargetLanguage, Translation } from '@poc/protocol';
import { TranslationQueue, type Translator } from './translationQueue.ts';

const tick = () => new Promise((r) => setTimeout(r, 20));

function setup(options: {
  listeners?: Record<string, TargetLanguage>;
  primary?: Translator;
  fallback?: Translator;
  maxCallsPerMinute?: number;
  maxAgeMs?: number;
} = {}) {
  const calls: { model: string; texts: string[]; target: TargetLanguage }[] = [];
  const sent: { to: string[]; translation: Translation }[] = [];
  const listeners = options.listeners ?? { u1: 'en' };
  let now = 0;
  const echo = (model: string, inner?: Translator): Translator => async (texts, target) => {
    calls.push({ model, texts, target });
    return inner ? inner(texts, target) : texts.map((t) => `${target}:${t}`);
  };
  const queue = new TranslationQueue({
    primary: echo('primary', options.primary),
    fallback: echo('fallback', options.fallback),
    listeners: (lang) => Object.keys(listeners).filter((id) => listeners[id] === lang),
    publish: async (translation, to) => void sent.push({ translation, to }),
    maxCallsPerMinute: options.maxCallsPerMinute,
    maxAgeMs: options.maxAgeMs,
    now: () => now,
  });
  return { queue, calls, sent, advance: (ms: number) => { now += ms; queue.pump(); } };
}

const line = (segmentId: string, text = 'chào mọi người', lang = 'vi') => ({ segmentId, text, lang });

test('calls no model when nobody asked for a translation', async () => {
  const { queue, calls } = setup({ listeners: {} });
  queue.submit(line('a'));
  await tick();
  assert.equal(calls.length, 0);
});

test('translates once per sentence however many people want that language', async () => {
  const { queue, calls, sent } = setup({ listeners: { u1: 'en', u2: 'en', u3: 'en' } });
  queue.submit(line('a'));
  await tick();
  assert.equal(calls.length, 1);
  assert.deepEqual(sent, [{
    to: ['u1', 'u2', 'u3'],
    translation: { v: 1, segmentId: 'a', lang: 'en', text: 'en:chào mọi người' },
  }]);
});

test('sends each viewer only their own language', async () => {
  const { queue, sent } = setup({ listeners: { u1: 'en', u2: 'vi' } });
  queue.submit(line('a', 'Okay mình gửi report', 'en'));
  await tick();
  assert.deepEqual(sent.map((s) => [s.translation.lang, s.to]).sort(), [['en', ['u1']], ['vi', ['u2']]]);
});

test('batches the sentences that waited for a rate limit slot', async () => {
  const { queue, calls, sent, advance } = setup({ maxCallsPerMinute: 1, maxAgeMs: 120_000 });
  queue.submit(line('a'));
  queue.submit(line('b', 'câu thứ hai'));
  queue.submit(line('c', 'câu thứ ba'));
  await tick();
  assert.equal(calls.length, 1);
  advance(60_001);
  await tick();
  assert.deepEqual(calls[1]!.texts, ['câu thứ hai', 'câu thứ ba']);
  assert.equal(sent.length, 3);
});

test('retries the main model once, then uses the fallback', async () => {
  const { queue, calls, sent } = setup({ primary: async () => { throw new Error('503'); } });
  queue.submit(line('a'));
  await tick();
  assert.deepEqual(calls.map((c) => c.model), ['primary', 'primary', 'fallback']);
  assert.equal(sent[0]!.translation.text, 'en:chào mọi người');
});

test('counts retries against the per-minute limit', async () => {
  let failures = 2;
  const { queue, calls, advance } = setup({
    maxCallsPerMinute: 3,
    maxAgeMs: 120_000,
    primary: async (texts) => { if (failures-- > 0) throw new Error('503'); return texts; },
  });
  queue.submit(line('a'));
  await tick();
  assert.equal(calls.length, 3);
  queue.submit(line('b', 'câu thứ hai'));
  await tick();
  assert.equal(calls.length, 3);
  advance(60_001);
  await tick();
  assert.equal(calls.length, 4);
});

test('tells the viewer when every model fails', async () => {
  const fail: Translator = async () => { throw new Error('429'); };
  const { queue, sent } = setup({ primary: fail, fallback: fail });
  queue.submit(line('a'));
  await tick();
  assert.equal(sent[0]!.translation.text, null);
});

test('treats a reply with missing sentences as a failure', async () => {
  const { queue, sent } = setup({ primary: async () => [], fallback: async () => [] });
  queue.submit(line('a'));
  await tick();
  assert.equal(sent[0]!.translation.text, null);
});

test('drops sentences that waited too long instead of sending them late', async () => {
  const { queue, calls, sent, advance } = setup({ maxCallsPerMinute: 1, maxAgeMs: 20_000 });
  queue.submit(line('a'));
  queue.submit(line('b', 'câu thứ hai'));
  await tick();
  advance(60_001);
  await tick();
  assert.equal(calls.length, 1);
  assert.deepEqual(sent.at(-1)!.translation, { v: 1, segmentId: 'b', lang: 'en', text: null });
});
