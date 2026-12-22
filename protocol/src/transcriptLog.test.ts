import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseTranscript, type Transcript } from './transcript.ts';
import { upsertTranscript } from './transcriptLog.ts';

const line = (segmentId: string, text: string, extra: Partial<Transcript> = {}): Transcript => ({
  v: 1, segmentId, speakerIdentity: 'u_1', speakerName: 'An', text, lang: 'vi', isFinal: false, spokenAt: 1000, ...extra,
});

test('replaces the draft of a segment with its newer version', () => {
  const log = upsertTranscript(upsertTranscript([], line('a', 'xin')), line('a', 'xin chào', { isFinal: true }));
  assert.deepEqual(log.map((l) => l.text), ['xin chào']);
});

test('keeps the final text when a late draft arrives', () => {
  const log = upsertTranscript([line('a', 'xin chào', { isFinal: true })], line('a', 'xin'));
  assert.equal(log[0]!.text, 'xin chào');
});

test('orders overlapping speakers by when each sentence started', () => {
  let log = upsertTranscript([], line('b', 'sau', { spokenAt: 2000 }));
  log = upsertTranscript(log, line('a', 'trước', { spokenAt: 1000 }));
  assert.deepEqual(log.map((l) => l.segmentId), ['a', 'b']);
});

test('keeps only the newest 200 lines', () => {
  let log: Transcript[] = [];
  for (let i = 0; i < 205; i++) log = upsertTranscript(log, line(`s${i}`, 'x', { spokenAt: i }));
  assert.equal(log.length, 200);
  assert.equal(log[0]!.segmentId, 's5');
});

test('rejects payloads that do not match the protocol', () => {
  assert.equal(parseTranscript('not json'), null);
  assert.equal(parseTranscript(JSON.stringify({ ...line('a', 'x'), v: 2 })), null);
  assert.deepEqual(parseTranscript(JSON.stringify(line('a', 'x'))), line('a', 'x'));
});
