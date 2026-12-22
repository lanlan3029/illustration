// The first six stories frame the seventh. Later rows append without moving earlier ones.
const opening = [
  [.28, .155], [.69, .205], [.155, .45], [.845, .55],
  [.31, .785], [.72, .845], [.50, .5],
]
const tilts = [-5, 3, -2, 5, -4, 2, 4]

export function layoutNewYearWave(people, width, viewport, focusId) {
  const mobile = width < 520
  const positions = []
  const focus = people.findIndex(p => String(p.id) === String(focusId))
  const normal = mobile ? .35 : .23
  const add = (index, x, y) => {
    const featured = index === focus
    const size = width * normal * (featured ? 1.4 : 1)
    positions.push({
      id: people[index].id, left: x * width - size / 2, top: y * width - size / 2,
      width: size, height: size, rotate: featured ? 0 : tilts[index % tilts.length],
    })
  }

  const start = mobile ? 0 : Math.min(7, people.length)
  for (let i = 0; i < start; i++) {
    const slot = i === focus ? 6 : i === 6 && focus >= 0 && focus < 7 ? focus : i
    add(i, ...opening[slot])
  }

  const cols = mobile ? 2 : 3
  let y = mobile ? 0 : 1
  for (let i = start, row = 0; i < people.length; i += cols, row++) {
    const count = Math.min(cols, people.length - i)
    const selected = focus >= i && focus < i + count
    const step = (mobile ? .53 : .36) + (selected ? normal * .4 : 0)
    const direction = row % 2 ? -1 : 1
    for (let j = 0; j < count; j++) {
      const index = i + j
      let x = (j + .5) / cols
      if (count === 1) x = .5
      else if (selected && mobile) {
        x = focus === i ? [.30, .79][j] : [.21, .70][j]
      } else if (selected) {
        if (index === focus) x = .5
        else if (j === 1) x = focus === i ? .16 : .84
      }
      const wave = index === focus ? 0 : mobile ? (j ? .06 : -.06) : [-.038, .045, -.014][j]
      add(index, x, y + step / 2 + wave * direction)
    }
    y += step
  }

  // Give the first and last targets enough scroll range to reach the viewport centre.
  const target = positions[focus]
  const center = target ? target.top + target.height / 2 : 0
  const top = Math.max(0, ...positions.map(p => 8 - p.top), target ? viewport / 2 - center : 0)
  let height = 0
  for (const p of positions) {
    p.top += top
    height = Math.max(height, p.top + p.height + 10)
  }
  return { positions, height: Math.ceil(Math.max(height, target ? top + center + viewport / 2 : 0)) }
}
