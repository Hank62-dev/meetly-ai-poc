import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createDebounce } from './debounce.ts'
import { detect, type Hand, type Point } from './rules.ts'

// Mặt rộng 100, cao 120, góc trên trái (100, 100); miệng quanh y = 190.
const face = { x: 100, y: 100, width: 100, height: 120 }

/** Bàn tay gom quanh một điểm, sửa vài điểm mốc khi cần. */
function hand(x: number, y: number, over: Record<number, Partial<Point>> = {}, gesture = 'None'): Hand {
  return { gesture, points: Array.from({ length: 21 }, (_, i) => ({ x, y, z: 0, ...over[i] })) }
}
const run = (hands: Hand[], jawOpen = 0) => detect({ face, jawOpen, hands })

test('nothing without a face or a gesture', () => {
  assert.equal(detect({ face: null, jawOpen: 1, hands: [] }), null)
  assert.equal(run([]), null)
})

test('open mouth is surprise unless a hand is near the face', () => {
  assert.equal(run([], 0.8), 'shocked')
  assert.equal(run([hand(230, 160)], 0.8), null)
})

test('a hand over the mouth', () => {
  assert.equal(run([hand(150, 190)], 0.8), 'mouth')
})

test('two hands on both sides of the head', () => {
  assert.equal(run([hand(80, 130), hand(220, 130)]), 'head')
  assert.equal(run([hand(80, 300), hand(220, 300)]), null)
})

test('a heart wins over other rules', () => {
  const left = hand(120, 300, { 4: { x: 148, y: 320 }, 8: { x: 148, y: 280 } })
  const right = hand(180, 300, { 4: { x: 152, y: 320 }, 8: { x: 152, y: 280 } })
  assert.equal(run([left, right], 0.9), 'heart')
})

test('an open palm beside the face is a wave', () => {
  assert.equal(run([hand(320, 200, {}, 'Open_Palm')]), 'wave')
})

test('pointing into the camera', () => {
  const pointing = hand(320, 300, {
    9: { y: 250 }, 5: { y: 260, z: 0 }, 6: { y: 262, z: -10 }, 8: { y: 265, z: -40 },
    12: { y: 280 }, 10: { y: 265 }, 16: { y: 280 }, 14: { y: 265 }, 20: { y: 280 }, 18: { y: 265 },
  })
  assert.equal(run([pointing]), 'point')
})

test('a disabled gesture falls through to the next one', () => {
  assert.equal(detect({ face, jawOpen: 0.9, hands: [] }, new Set()), null)
})

test('turns on after 200 ms and off after 400 ms of silence', () => {
  const update = createDebounce<string>()
  assert.equal(update('a', 0), null)
  assert.equal(update('a', 199), null)
  assert.equal(update('a', 200), 'a')
  assert.equal(update(null, 500), 'a')
  assert.equal(update('a', 550), 'a')
  assert.equal(update(null, 900), 'a')
  assert.equal(update(null, 950), null)
})
