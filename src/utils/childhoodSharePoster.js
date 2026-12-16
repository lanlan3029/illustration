import html2canvas from 'html2canvas'
import QRCodeStyling from 'qr-code-styling'
import { loadImage } from '@/utils/lassoCrop'

const PAPER = '#fffcf4'
const INK = '#51483e'
const SERIF = '"Songti SC", "STSong", "SimSun", serif'
const SANS = '"PingFang SC", "Microsoft YaHei", sans-serif'

function canvasOf(w, h) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas
}

// Trim transparent padding so cutouts with different source dimensions have equal visual weight.
function trimImage(image) {
  const canvas = canvasOf(image.naturalWidth || image.width, image.naturalHeight || image.height)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(image, 0, 0)
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
  let left = canvas.width, right = -1, top = canvas.height, bottom = -1
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      if (data[(y * canvas.width + x) * 4 + 3] < 20) continue
      left = Math.min(left, x); right = Math.max(right, x)
      top = Math.min(top, y); bottom = Math.max(bottom, y)
    }
  }
  if (right < left) throw new Error('插画为空，请换一张图片')
  const cropped = canvasOf(right - left + 1, bottom - top + 1)
  cropped.getContext('2d').drawImage(canvas, left, top, cropped.width, cropped.height, 0, 0, cropped.width, cropped.height)
  return cropped
}

async function readCutout(src) {
  // A failed image request must not leave the postcard dialog spinning indefinitely.
  let timeout
  try {
    const image = await Promise.race([
      loadImage(src),
      new Promise((_, reject) => { timeout = setTimeout(() => reject(new Error('图片加载超时，请重试')), 15000) }),
    ])
    return trimImage(image)
  } finally { clearTimeout(timeout) }
}

function contain(ctx, image, x, y, width, height) {
  const scale = Math.min(width / image.width, height / image.height)
  const w = image.width * scale, h = image.height * scale
  ctx.drawImage(image, x + (width - w) / 2, y + (height - h) / 2, w, h)
}

export function wrapPostcardText(ctx, text, maxWidth, maxLines) {
  const lines = []
  let line = ''
  const characters = Array.from(String(text || '').trim())
  let truncated = false
  for (let i = 0; i < characters.length; i++) {
    const char = characters[i]
    if (char === '\r') continue
    if (char === '\n' || (line && ctx.measureText(line + char).width > maxWidth)) {
      lines.push(line)
      line = ''
      if (lines.length === maxLines) { truncated = i < characters.length; break }
      if (char === '\n') continue
    }
    line += char
  }
  if (line && lines.length < maxLines) lines.push(line)
  if (truncated) {
    let last = lines[maxLines - 1]
    while (last && ctx.measureText(last + '…').width > maxWidth) last = Array.from(last).slice(0, -1).join('')
    lines[maxLines - 1] = last + '…'
  }
  return { lines, truncated }
}

export function formatPostcardDate(value) {
  const date = new Date(value)
  if (!value || Number.isNaN(date.getTime())) return ''
  return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`
}

async function captureWall(wall, width) {
  if (!wall?.offsetWidth || !wall.offsetHeight) return null
  const bounds = wall.getBoundingClientRect()
  const items = Array.from(wall.querySelectorAll('.scene-gallery__item'), item => item.getBoundingClientRect())
  if (!items.length) return null
  const top = Math.max(0, Math.min(...items.map(item => item.top)) - bounds.top)
  const bottom = Math.max(...items.map(item => item.bottom)) - bounds.top
  const w = Math.min(bounds.width, (bottom - top) * 0.75)
  if (!w) return null
  const h = w * 4 / 3
  const scroll = wall.closest('.scene-gallery__wrap')
  return html2canvas(wall, {
    width: w, height: h, scale: width / w,
    x: (bounds.width - w) / 2,
    y: Math.max(top, Math.min(scroll?.scrollTop || 0, bottom - h)),
    useCORS: true, backgroundColor: '#f8f5ef', logging: false, imageTimeout: 6000,
    // The wall title sits outside the crop and uses a large webfont.
    ignoreElements: element => element.classList.contains('gallery-title'),
    onclone(doc) {
      const style = doc.createElement('style')
      style.textContent = `
        .scene-gallery__canvas * { animation: none !important; transition: none !important }
        .scene-gallery__item { opacity: 1 !important }
        .scene-gallery__canvas p, .scene-gallery__tip { display: none !important }
      `
      const stage = doc.querySelector('.moment-page .scene-gallery__canvas')
      for (let node = stage?.parentElement; node; node = node.parentElement) {
        node.style.setProperty('overflow', 'visible', 'important')
      }
      doc.head.appendChild(style)
    },
  })
}

/** Outputs a full-resolution PNG. */
export async function drawChildhoodSharePoster({ wall, heroSrc, story = '', date = '', shareUrl, width = 1080 } = {}) {
  if (!heroSrc || !shareUrl) throw new Error('缺少插画或分享链接')
  const [hero, background] = await Promise.all([
    readCutout(heroSrc),
    captureWall(wall, width).catch(() => null),
  ])
  const illustration = canvasOf(820, 470)
  const scene = illustration.getContext('2d')
  scene.fillStyle = '#f2f3e9'
  scene.fillRect(0, 0, 820, 470)
  contain(scene, hero, 170, 25, 480, 420)

  const qr = new QRCodeStyling({
    width: 210, height: 210, type: 'canvas', data: shareUrl, margin: 16,
    qrOptions: { errorCorrectionLevel: 'M' },
    dotsOptions: { color: '#393e34', type: 'square' },
    backgroundOptions: { color: PAPER },
  })
  const qrBlob = await qr.getRawData('png')
  const qrUrl = URL.createObjectURL(qrBlob)
  let qrImage
  try { qrImage = await loadImage(qrUrl) } finally { URL.revokeObjectURL(qrUrl) }

  const canvas = canvasOf(width, Math.round(width * 4 / 3))
  const ctx = canvas.getContext('2d')
  ctx.scale(width / 1080, width / 1080)
  ctx.fillStyle = '#f8f5ef'
  ctx.fillRect(0, 0, 1080, 1440)

  ctx.save()
  ctx.globalAlpha = 0.43
  if (background) {
    ctx.drawImage(background, 0, 0, 1080, 1440)
  } else {
    for (let y = 0; y < 1440; y += 620) ctx.drawImage(illustration, 0, y, 1080, 620)
  }
  ctx.restore()

  function paper(x, y, w, h) {
    ctx.save()
    ctx.shadowColor = 'rgba(48, 53, 39, 0.09)'
    ctx.shadowBlur = 22
    ctx.shadowOffsetY = 5
    ctx.fillStyle = PAPER
    ctx.fillRect(x, y, w, h)
    ctx.restore()
  }
  paper(80, 80, 920, 586)
  ctx.drawImage(illustration, 110, 110, 860, 493)
  ctx.fillStyle = '#706b5f'
  ctx.font = `16px Georgia, ${SERIF}`
  ctx.textAlign = 'center'
  ctx.fillText('CHILDHOOD MEMORIES', 540, 641)
  ctx.textAlign = 'left'

  paper(80, 698, 920, 614)
  ctx.fillStyle = '#728372'
  ctx.font = `italic 28px Georgia, ${SERIF}`
  ctx.fillText('A little memory, a lot of love.', 132, 766)
  ctx.font = `18px ${SANS}`
  ctx.textAlign = 'right'
  ctx.fillText('童年邮局 / KidStory', 948, 763)
  ctx.textAlign = 'left'
  ctx.fillStyle = INK
  ctx.font = `30px ${SERIF}`
  const { lines, truncated } = wrapPostcardText(ctx, story || '有些小小的幸福，长大后还记得。', 816, 5)
  lines.forEach((line, i) => ctx.fillText(line, 132, 837 + i * 50))
  ctx.strokeStyle = '#e4dbca'
  ctx.lineWidth = 1
  for (let i = 0; i < 5; i++) {
    ctx.beginPath(); ctx.moveTo(132, 850 + i * 50); ctx.lineTo(948, 850 + i * 50); ctx.stroke()
  }
  ctx.font = `23px Georgia, ${SERIF}`
  ctx.fillText(formatPostcardDate(date) || '那些年 · 值得记住的一天', 132, 1214)
  ctx.font = `18px ${SANS}`
  ctx.fillStyle = '#81796b'
  ctx.fillText('幸福童年收集', 132, 1256)
  ctx.drawImage(qrImage, 780, 1080, 168, 168)
  ctx.font = `16px ${SANS}`
  ctx.textAlign = 'center'
  ctx.fillText(truncated ? '扫码读完整故事' : '扫码写一段你的童年', 864, 1264)
  ctx.fillStyle = '#48563f'
  ctx.font = `18px Georgia, ${SERIF}`
  ctx.fillText('K I D S T O R Y   /   童 年 来 信', 540, 1382)
  return canvas.toDataURL('image/png')
}
