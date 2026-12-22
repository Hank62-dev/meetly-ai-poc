import assert from 'node:assert/strict';
import { test } from 'node:test';
import { wordErrors, words } from './wer.ts';

test('ignores case, punctuation and Unicode composition', () => {
  assert.deepEqual(words('Chào, Mọi NGƯỜI!'), words('chào mọi người'.normalize('NFD')));
});

test('counts substitution, deletion and insertion', () => {
  assert.deepEqual(wordErrors('a b c d', 'a x c d'), { errors: 1, total: 4 });
  assert.deepEqual(wordErrors('a b c d', 'a c d'), { errors: 1, total: 4 });
  assert.deepEqual(wordErrors('a b', 'a b c'), { errors: 1, total: 2 });
  assert.deepEqual(wordErrors('a b', ''), { errors: 2, total: 2 });
});
