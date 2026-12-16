// Nicole Tang's Doodle icons, https://doodle.oreoui.com/ (MIT).
const palette = [
  ['stars', 'gold'], ['daisy', 'coral'], ['maple-leaf', 'sage'],
  ['sparkle-heart', 'coral'], ['shooting-star', 'gold'], ['sunflower', 'sage'],
  ['moon-stars', 'gold'], ['flower', 'coral'], ['rose', 'sage'],
  ['star', 'gold'], ['cherry-blossom', 'coral'], ['paw-print', 'sage'],
]

export function selectDoodles({ items = [], disabledKeys = [] }) {
  const available = new Map(items.map(item => [item.key, item]))
  return palette.flatMap(([key, tone]) => {
    const icon = available.get(key)
    if (disabledKeys.includes(key) || icon?.license !== 'MIT' ||
        icon.pngPath !== `/static/doodle-icons/v1/${key}.png`) return []
    return [{ key, tone, url: 'https://api.kidstory.cc' + icon.pngPath }]
  })
}

export function placeDoodles(scenes, width, height, icons) {
  if (!scenes.length || !icons.length || width < 220) return []
  const count = Math.min(icons.length, Math.ceil(scenes.length / 2),
    Math.ceil(width * height / (width < 600 ? 42000 : 72000)))
  const unit = Math.max(19, Math.min(38, width * 0.033))
  // Mark the occupied area on a coarse grid, including room for scene rotation.
  const step = Math.ceil(unit / 2)
  const cols = Math.ceil(width / step)
  const rows = Math.ceil(height / step)
  const gaps = new Uint8Array(cols * rows).fill(Math.ceil(unit))
  for (const s of scenes) {
    const pad = Math.ceil(Math.max(s.width, s.height) * 0.085)
    const margin = pad + unit
    const right = s.left + s.width
    const bottom = s.top + s.height
    for (let y = Math.max(0, Math.ceil((s.top - margin) / step)); y < rows && y * step <= bottom + margin; y++) {
      for (let x = Math.max(0, Math.ceil((s.left - margin) / step)); x < cols && x * step <= right + margin; x++) {
        const gap = Math.max(s.left - x * step, x * step - right, s.top - y * step, y * step - bottom)
        const index = y * cols + x
        gaps[index] = Math.min(gaps[index], Math.max(0, gap - pad))
      }
    }
  }
  const candidates = []
  gaps.forEach((gap, index) => {
    const x = index % cols * step
    const y = Math.floor(index / cols) * step
    if (gap >= 11 && Math.min(x, width - x, y, height - y) > unit) candidates.push({ x, y, gap })
  })
  const placed = []
  const targets = [[.6,.2],[.22,.35],[.82,.74],[.35,.7],[.86,.36],[.13,.84],
    [.55,.85],[.44,.48],[.14,.15],[.73,.54],[.65,.65],[.07,.54]]
  for (let i = 0; i < count; i++) {
    const [tx, ty] = targets[i]
    let best, score = -Infinity
    for (const c of candidates) {
      let distance = Infinity
      for (const p of placed) distance = Math.min(distance, Math.hypot(c.x - p.x, c.y - p.y))
      if (distance < unit * 4) continue
      const value = c.gap * 3 - Math.hypot(c.x - width * tx, c.y - height * ty)
      if (value > score) { best = c; score = value }
    }
    if (!best) break
    const size = Math.floor(Math.min(best.gap * 1.6, unit * [1.2, 0.86, 1][i % 3]))
    placed.push({ ...icons[i], x: best.x, y: best.y, size, angle: [-12, 9, 15, -6][i % 4] })
  }
  return placed
}
