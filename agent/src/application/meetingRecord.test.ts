import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Summary, Transcript } from '@poc/protocol';
import { MeetingRecord } from './meetingRecord.ts';

const line = (segmentId: string, speakerIdentity = 'u_nam', isFinal = true): Transcript =>
  ({ v: 1, segmentId, speakerIdentity, speakerName: 'Nam', text: 'Chốt sprint này', lang: 'vi', isFinal, spokenAt: 1 });
const summary: Summary = {
  v: 1, generatedAt: 1, upToSegmentId: 'a', keyPoints: [],
  actionItems: [{ assignee: 'Huy', task: 'Viết báo cáo.' }, { assignee: null, task: 'Đặt phòng' }],
};

test('gives latecomers the finished lines, their translations and the summary', () => {
  const record = new MeetingRecord(null);
  record.addLine(line('a'));
  record.addLine(line('draft', 'u_nam', false));
  record.addTranslation({ v: 1, segmentId: 'a', lang: 'en', text: 'Close the sprint' });
  record.addTranslation({ v: 1, segmentId: 'gone', lang: 'en', text: 'x' });
  record.setSummary(summary);

  const history = record.history();

  assert.deepEqual(history.lines.map((l) => l.segmentId), ['a']);
  assert.deepEqual(history.translations.map((t) => t.segmentId), ['a']);
  assert.equal(history.summary?.actionItems.length, 2);
});

test('lets only the assignee answer, and keeps the answer across new summaries', () => {
  const record = new MeetingRecord(null);
  record.setSummary(summary);

  assert.equal(record.respond('Viết báo cáo.', 'Nam', true), null);
  assert.equal(record.respond('Đặt phòng', 'Nam', false), null);
  assert.ok(record.respond('viết báo cáo', 'Võ Gia Huy', false));
  assert.ok(record.respond('Đặt phòng', 'Nam', true));

  const next = record.setSummary({ ...summary, generatedAt: 2 });
  assert.deepEqual(next.actionItems.map((a) => a.response), [{ name: 'Võ Gia Huy', accepted: false }, { name: 'Nam', accepted: true }]);
});

test('explains a line once per language and counts each person once', async () => {
  let calls = 0;
  const record = new MeetingRecord(async () => `giải thích ${++calls}`);
  record.addLine(line('a'));

  assert.equal((await record.explain('a', 'vi', 'u_an'))?.count, 1);
  assert.equal((await record.explain('a', 'vi', 'u_an'))?.isNew, false);
  assert.equal((await record.explain('a', 'vi', 'u_binh'))?.count, 2);
  assert.equal(calls, 1);
  assert.equal(await record.explain('a', 'vi', 'u_nam'), null); // chính người nói
  assert.equal(await record.explain('khong-co', 'vi', 'u_an'), null);
});

test('stops someone who asks too often', async () => {
  const record = new MeetingRecord(async () => 'ok', () => 0);
  record.addLine(line('a'));
  for (let i = 0; i < 10; i++) assert.ok(await record.explain('a', 'vi', 'u_an'));
  assert.equal(await record.explain('a', 'vi', 'u_an'), null);
});
