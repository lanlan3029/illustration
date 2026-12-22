// The first six stories frame the seventh. Later rows append without moving earlier ones.
const opening = [
  [.28, .155], [.69, .205], [.155, .45], [.845, .55],
  [.31, .785], [.72, .845], [.50, .5],
]
const tilts = [-5, 3, -2, 5, -4, 2, 4]

// Phone pages scroll as a single document. Keep each cluster independent so a
// newly featured picture only exchanges places with a neighbour in its cluster.
function phoneClusters(people, width, focusId) {
  const positions = []
  const slots = [
    [.17, .17], [.5, .215], [.83, .16],
    [.17, .99], [.5, 1.04], [.83, 1.01],
    [.24, .565], [.705, .605],
  ]
  for (let start = 0; start < people.length; start += 8) {
    const group = people.slice(start, start + 8)
    const focus = group.findIndex(p => String(p.id) === String(focusId))
    const mirror = start % 16 !== 0
    const centerSlot = group.length === 8 ? 7 : 6
    for (let i = 0; i < group.length; i++) {
      const featured = i === focus
      let slot = i
      if (featured) slot = centerSlot
      else if (i === centerSlot && focus >= 0) slot = focus
      let [x, y] = slots[slot]
      if (group.length === 7 && slot === 6) { x = .5; y = .61 }
      let ratio = .30
      if (group.length <= 6) {
        // A partial last group fills from the top without a missing middle row.
        const row = Math.floor(i / 3)
        const n = Math.min(3, group.length - row * 3)
        const inRow = focus >= row * 3 && focus < row * 3 + n
        if (n === 3 && inRow) ratio = .26
        const gap = .035
        const span = (n + (inRow ? .4 : 0)) * ratio + gap * (n - 1)
        const before = inRow && i > focus ? .4 : 0
        x = (1 - span) / 2 + (i % 3) * (ratio + gap) + ratio * (before + (featured ? .7 : .5))
        y = .25 + row * .46 + (i % 3 === 1 ? .025 : -.01)
      }
      const size = width * ratio * (featured ? 1.4 : 1)
      positions.push({
        id: group[i].id, left: (mirror ? 1 - x : x) * width - size / 2,
        top: (start / 8 * 1.24 + y) * width - size / 2,
        width: size, height: size, rotate: featured ? 0 : tilts[(start + i) % tilts.length],
      })
    }
  }
  const bottom = positions.reduce((max, p) => Math.max(max, p.top + p.height), 0)
  return { positions, height: Math.ceil(bottom + 12) }
}

export function layoutNewYearWave(people, width, viewport, focusId, pageFlow = false) {
  if (pageFlow) return phoneClusters(people, width, focusId)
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
