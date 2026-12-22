import test from 'node:test'
import assert from 'node:assert/strict'
import { layoutNewYearWave } from '../src/utils/newYearWave.mjs'

const people = Array.from({ length: 500 }, (_, i) => ({ id: 'scene-' + i }))
for (const width of [320, 480, 520, 860, 1152]) {
  test('Wave layout and scrolling at ' + width, () => {
    const viewport = 720
    for (const [count, index] of [[7, 6], [8, 7], [9, 8], [500, 0], [500, 250], [500, 499]]) {
      const id = people[index].id
      const list = people.slice(0, count)
      const layout = layoutNewYearWave(list, width, viewport, id)
      const { positions, height } = layout
      assert.deepEqual(layoutNewYearWave(list, width, viewport, id), layout)
      assert.equal(positions.length, count)
      const target = positions[index]
      const scroll = target.top + target.height / 2 - viewport / 2
      assert.ok(scroll >= -0.001 && scroll + viewport <= height + 0.001)
      assert.ok(Math.abs(target.width / positions[index ? 0 : 1].width - 1.4) < .001)
      assert.equal(target.rotate, 0)
      for (const [i, a] of positions.entries()) {
        assert.ok(a.left >= 0 && a.left + a.width <= width && a.top >= 0 && a.top + a.height <= height)
        for (const b of positions.slice(i + 1, i + 10)) {
          assert.ok(a.left + a.width <= b.left || b.left + b.width <= a.left ||
            a.top + a.height <= b.top || b.top + b.height <= a.top, a.id + ' overlaps ' + b.id)
        }
      }
    }
  })
}
test('New arrivals preserve previous full rows, missing highlights use the default layout', () => {
  const first = layoutNewYearWave(people.slice(0, 100), 900, 720, 'missing')
  assert.deepEqual(first.positions, layoutNewYearWave(people, 900, 720, '').positions.slice(0, 100))
})

test('Phone wall fits eight pictures without an inner scroll area or empty tail', () => {
  for (const width of [300, 355, 390, 520]) {
    for (const count of [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 500]) {
      const list = people.slice(0, count)
      for (const id of ['', list[0].id, list[count - 1].id]) {
        const { positions, height } = layoutNewYearWave(list, width, 720, id, true)
        assert.equal(positions.length, count)
        if (count === 8) assert.ok(height < width * 1.25)
        assert.equal(Math.ceil(Math.max(...positions.map(p => p.top + p.height))) + 12, height)
        for (const [i, a] of positions.entries()) {
          assert.ok(a.left >= 0 && a.left + a.width <= width && a.top >= 0)
          for (const b of positions.slice(i + 1, i + 16)) {
            assert.ok(a.left + a.width <= b.left || b.left + b.width <= a.left ||
              a.top + a.height <= b.top || b.top + b.height <= a.top, a.id + ' overlaps ' + b.id)
          }
        }
      }
    }
  }
})
