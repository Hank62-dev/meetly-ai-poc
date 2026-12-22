import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SegmentAssembler } from './segment.ts';

function assembler() {
  let id = 0;
  let time = 0;
  return new SegmentAssembler(() => `s${++id}`, () => (time += 100));
}

test('one sentence keeps its id and start time from first draft to final', () => {
  const a = assembler();
  const draft = a.interim('xin', 'vi');
  const more = a.final('xin chào', 'vi');
  const done = a.end();
  assert.deepEqual(draft, { segmentId: 's1', text: 'xin', lang: 'vi', isFinal: false, spokenAt: 100 });
  assert.equal(more.segmentId, 's1');
  assert.equal(more.isFinal, false);
  assert.deepEqual(done, { segmentId: 's1', text: 'xin chào', lang: 'vi', isFinal: true, spokenAt: 100 });
});

test('joins the finalized pieces and the current draft', () => {
  const a = assembler();
  a.final('hôm nay', 'vi');
  assert.equal(a.interim('mình họp', 'vi').text, 'hôm nay mình họp');
  a.final('mình họp sprint', 'vi');
  assert.equal(a.end()?.text, 'hôm nay mình họp sprint');
});

test('takes the language that covers most of the sentence', () => {
  const a = assembler();
  a.final('okay', 'en');
  a.final('mình sẽ gửi báo cáo chiều nay', 'vi');
  assert.equal(a.end()?.lang, 'vi');
});

test('the next sentence gets a new id', () => {
  const a = assembler();
  a.final('một', 'vi');
  a.end();
  assert.equal(a.interim('hai', 'vi').segmentId, 's2');
});

test('finalizes a draft that never got a final result, so no line stays pending', () => {
  const a = assembler();
  a.interim('dở dang', 'vi');
  assert.equal(a.end()?.isFinal, true);
});

test('has nothing to finalize during silence', () => {
  assert.equal(assembler().end(), null);
});
