import test from 'node:test'
import assert from 'node:assert/strict'
import { selectDoodles, placeDoodles } from '../src/utils/childhoodDoodles.mjs'

const items = ['stars', 'flower', 'daisy', 'pencil'].map(key => ({
  key, license: 'MIT', pngPath: '/static/doodle-icons/v1/' + key + '.png',
}))
test('only known, enabled catalog assets are used', () => {
  assert.deepEqual(selectDoodles({ items, disabledKeys: ['stars'] }).map(i => i.key), ['daisy', 'flower'])
  assert.deepEqual(selectDoodles({}), [])
})
for (const width of [340, 1100]) {
  test('stable, non-overlapping doodles at width ' + width, () => {
    const scenes = Array.from({ length: 8 }, (_, i) => ({
      left: (i % 2) * width / 2, top: Math.floor(i / 2) * 180, width: width * .36, height: 110,
    }))
    const render = () => placeDoodles(scenes, width, 720, selectDoodles({ items }))
    const result = render()
    assert.ok(result.length > 0)
    assert.deepEqual(result, render())
    for (const { x, y, size } of result) {
      const r = size * .62
      assert.ok(Math.min(x, width - x, y, 720 - y) >= r)
      for (const s of scenes) {
        assert.ok(x + r <= s.left || x - r >= s.left + s.width || y + r <= s.top || y - r >= s.top + s.height)
      }
    }
    assert.deepEqual(placeDoodles(scenes, width, 720, []), [])
    assert.deepEqual(placeDoodles([{ left: 0, top: 0, width, height: 720 }], width, 720, items), [])
  })
}
