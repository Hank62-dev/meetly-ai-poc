import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Summary } from '@poc/protocol';
import type { SummaryDraft } from '../domain/summaryRules.ts';
import { SummaryKeeper, type Summarizer, type SummaryInput } from './summaryKeeper.ts';

const draft = (point: string, assignee: string | null = null): SummaryDraft => ({
  keyPoints: [point],
  actionItems: assignee ? [{ assignee, task: 'gửi báo cáo' }] : [],
});

function setup(options: { summarize?: Summarizer } = {}) {
  const calls: { kind: 'live' | 'final'; input: SummaryInput }[] = [];
  const sent: Summary[] = [];
  let now = 1_000_000;
  const record = (kind: 'live' | 'final'): Summarizer => async (input) => {
    calls.push({ kind, input });
    return options.summarize ? options.summarize(input) : draft(`bản ${calls.length}`);
  };
  const keeper = new SummaryKeeper({
    live: record('live'),
    final: record('final'),
    publish: async (summary) => void sent.push(summary),
    now: () => now,
  });
  let id = 0;
  const say = (count = 1, text = 'chốt phần báo cáo', speakerName = 'An') => {
    for (let i = 0; i < count; i++) keeper.add({ segmentId: `s${++id}`, speakerName, text });
  };
  return { keeper, calls, sent, say, advance: (ms: number) => { now += ms; } };
}

test('calls no model while the room is silent', async () => {
  const { keeper, calls } = setup();
  await keeper.periodic();
  assert.equal(await keeper.request(), 'empty');
  assert.equal(await keeper.finish(), null);
  assert.equal(calls.length, 0);
});

test('waits for enough new sentences before summarizing on its own', async () => {
  const { keeper, calls, say } = setup();
  say(7);
  await keeper.periodic();
  assert.equal(calls.length, 0);
  say(1);
  await keeper.periodic();
  assert.equal(calls.length, 1);
});

test('builds on the previous summary with only the new sentences', async () => {
  const { keeper, calls, sent, say, advance } = setup();
  say(2);
  await keeper.request();
  say(1, 'câu mới');
  advance(60_000);
  await keeper.request();
  assert.deepEqual(calls[1]!.input.previous?.keyPoints, ['bản 1']);
  assert.deepEqual(calls[1]!.input.lines.map((l) => l.text), ['câu mới']);
  assert.equal(sent[1]!.upToSegmentId, 's3');
});

test('resends the last summary instead of spending a call when pressed again', async () => {
  const { keeper, calls, sent, say } = setup();
  say(1);
  await keeper.request();
  assert.equal(await keeper.request(), 'ok'); // chưa có câu mới
  say(1);
  await keeper.request(); // vừa tóm tắt xong
  assert.equal(calls.length, 1);
  assert.equal(sent.length, 3);
});

test('takes in the last sentences when the assistant is about to leave', async () => {
  const { keeper, calls, say } = setup();
  say(1);
  await keeper.request();
  say(1, 'câu chốt');
  assert.equal(await keeper.request(true), 'ok');
  assert.deepEqual(calls[1]!.input.lines.map((l) => l.text), ['câu chốt']);
});

test('matches an assignee as a whole word', async () => {
  const { keeper, sent, say } = setup({ summarize: async () => draft('ý', 'An') });
  say(1, 'quan trọng là toàn bộ gian hàng', 'Bình');
  await keeper.request();
  assert.equal(sent[0]!.actionItems[0]!.assignee, null);
});

test('never runs two summaries at once', async () => {
  let release = () => {};
  const { keeper, calls, say } = setup({
    summarize: () => new Promise((r) => { release = () => r(draft('xong')); }),
  });
  say(8);
  const first = keeper.request();
  const second = keeper.periodic();
  release();
  await Promise.all([first, second]);
  assert.equal(calls.length, 1);
});

test('keeps the sentences for next time when the model fails', async () => {
  let fail = true;
  const { keeper, calls, say } = setup({
    summarize: async () => { if (fail) throw new Error('503'); return draft('ổn'); },
  });
  say(2);
  assert.equal(await keeper.request(), 'error');
  fail = false;
  assert.equal(await keeper.request(), 'ok');
  assert.equal(calls[1]!.input.lines.length, 2);
});

test('drops an assignee nobody mentioned', async () => {
  const { keeper, sent, say, advance } = setup({
    summarize: async (input) => draft('ý', input.previous ? 'Alex' : 'Minh'),
  });
  say(1, 'Alex gửi báo cáo nhé');
  await keeper.request();
  say(1);
  advance(60_000);
  await keeper.request();
  assert.equal(sent[0]!.actionItems[0]!.assignee, null);
  assert.equal(sent[1]!.actionItems[0]!.assignee, 'Alex');
});

test('uses the final model when the room closes, and only if something is new', async () => {
  const { keeper, calls, say } = setup();
  say(1);
  await keeper.request();
  assert.equal((await keeper.finish())?.keyPoints[0], 'bản 1');
  say(1);
  assert.equal((await keeper.finish())?.keyPoints[0], 'bản 2');
  assert.deepEqual(calls.map((c) => c.kind), ['live', 'final']);
});
