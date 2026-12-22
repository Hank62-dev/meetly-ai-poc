import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MeetingMetrics } from './meetingMetrics.ts';

function setup() {
  let now = 10_000;
  const metrics = new MeetingMetrics(() => now);
  return { metrics, at: (ms: number) => { now = ms; } };
}

test('measures each step from the moment the speaker stopped', () => {
  const { metrics, at } = setup();
  at(20_000);
  metrics.captionSent('a', 19_200);
  at(20_100);
  metrics.shown('a', 'caption');
  at(21_500);
  metrics.translationSent('a', true);
  at(21_600);
  metrics.shown('a', 'translation');

  const { latencyMs } = metrics.report();
  assert.equal(latencyMs.caption.p50, 800);
  assert.equal(latencyMs.captionShown.p50, 900);
  assert.equal(latencyMs.translation.p50, 2300);
  assert.equal(latencyMs.translationShown.p50, 2400);
});

test('reports p50 and p95 over the sentences', () => {
  const { metrics, at } = setup();
  for (let i = 1; i <= 20; i++) {
    at(100_000 + i * 100);
    metrics.captionSent(`s${i}`, 100_000);
  }
  assert.deepEqual(metrics.report().latencyMs.caption, { count: 20, p50: 1000, p95: 1900, max: 2000 });
});

test('ignores sentences without a known end and unknown acknowledgements', () => {
  const { metrics } = setup();
  metrics.captionSent('a', undefined);
  metrics.shown('lạ', 'caption');
  metrics.translationSent('a', false);
  const report = metrics.report();
  assert.equal(report.sentences, 1);
  assert.equal(report.failedTranslations, 1);
  assert.deepEqual(report.latencyMs.caption, { count: 0, p50: null, p95: null, max: null });
});

test('adds up model calls, tokens, audio and agent time', () => {
  const { metrics, at } = setup();
  metrics.modelCall({ purpose: 'translate', model: 'lite', ok: true, inputTokens: 100, outputTokens: 20 });
  metrics.modelCall({ purpose: 'translate', model: 'lite', ok: false });
  metrics.modelCall({ purpose: 'summary', model: 'flash', ok: true, inputTokens: 500, outputTokens: 80 });
  metrics.sttAudio(90);
  metrics.sttAudio(30);
  at(10_000 + 5 * 60_000);

  const report = metrics.report();
  assert.equal(report.agentMinutes, 5);
  assert.equal(report.sttMinutes, 2);
  assert.deepEqual(report.modelCalls, [
    { purpose: 'translate', model: 'lite', calls: 2, failed: 1, inputTokens: 100, outputTokens: 20 },
    { purpose: 'summary', model: 'flash', calls: 1, failed: 0, inputTokens: 500, outputTokens: 80 },
  ]);
});
