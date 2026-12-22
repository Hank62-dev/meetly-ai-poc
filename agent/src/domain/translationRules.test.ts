import assert from 'node:assert/strict';
import { test } from 'node:test';
import { needsTranslation } from './translationRules.ts';

test('translates a sentence spoken in the other language', () => {
  assert.equal(needsTranslation('Chiều nay mình họp', 'vi', 'en'), true);
  assert.equal(needsTranslation('Let us start the meeting', 'en', 'vi'), true);
});

test('skips a sentence already in the target language', () => {
  assert.equal(needsTranslation('Chiều nay mình họp', 'vi', 'vi'), false);
  assert.equal(needsTranslation('Let us start the meeting', 'en', 'en'), false);
});

test('still translates a mixed sentence whatever language it was labelled', () => {
  assert.equal(needsTranslation('Okay mình sẽ gửi report', 'en', 'en'), true);
  assert.equal(needsTranslation('Please review the pull request before standup', 'vi', 'vi'), true);
});

test('skips one-word utterances', () => {
  assert.equal(needsTranslation('Excel.', 'vi', 'en'), false);
  assert.equal(needsTranslation('  ', 'en', 'vi'), false);
});
