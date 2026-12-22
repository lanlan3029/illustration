import QRCodeStyling from 'qr-code-styling'
import { loadImage } from '@/utils/lassoCrop'
const PAPER = '#fff3da'
const INK = '#47291f'
const SERIF = '"Songti SC", "STSong", "SimSun", serif'

function canvasOf(w, h) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas
}

async function readImage(src) {
  let timeout
  try {
    return await Promise.race([
      loadImage(src),
      new Promise((_, reject) => { timeout = setTimeout(() => reject(new Error('图片加载超时，请重试')), 15000) }),
    ])
  } finally {
    clearTimeout(timeout)
  }
}

function paintStamp(ctx) {
  ctx.fillStyle = '#b5291d'
  ctx.fillRect(0, 0, 1080, 1440)
  ctx.fillStyle = PAPER
  ctx.beginPath()
  ctx.rect(78, 104, 924, 1232)
  for (let i = 0; i < 28; i++) {
    for (const x of [78, 1002]) {
      ctx.moveTo(x + 12, 126 + i * 44)
      ctx.arc(x, 126 + i * 44, 12, 0, Math.PI * 2)
    }
  }
  for (let i = 0; i < 21; i++) {
    for (const y of [104, 1336]) {
      ctx.moveTo(112 + i * 44, y)
      ctx.arc(100 + i * 44, y, 12, 0, Math.PI * 2)
    }
  }
  ctx.save()
  ctx.clip('evenodd')
  ctx.fillRect(78, 104, 924, 1232)
  ctx.restore()
  ctx.fillStyle = '#ffe6b7'
  ctx.fillRect(126, 152, 828, 790)
  ctx.fillStyle = '#c43121'
  ctx.textAlign = 'center'
  ctx.font = '68px Georgia, serif'
  ctx.fillText('HAPPY NEW YEAR', 540, 250, 740)
  // Stable paper grain across previews and downloads.
  let seed = 2027
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  ctx.fillStyle = 'rgba(98,42,18,.06)'
  for (let i = 0; i < 70000; i++) ctx.fillRect(random() * 1080, random() * 1440, 1.5, 1)
}

function paintStory(ctx, story) {
  const text = Array.from((story || '').trim().replace(/\s+/g, ' ')).slice(0, 120)
  ctx.textAlign = 'left'
  ctx.fillStyle = INK
  for (let size = 38; size >= 16; size--) {
    ctx.font = size + 'px ' + SERIF
    const lines = []
    let line = ''
    for (const char of text) {
      if (ctx.measureText(line + char).width > 550 && line) {
        const chars = Array.from(line)
        const carry = /[，。！？、；：”）》]/.test(char) ? chars.pop() : ''
        lines.push(chars.join(''))
        line = carry
      }
      line += char
    }
    if (line) lines.push(line)
    const leading = Math.round(size * 1.48)
    if (lines.length * leading > 306 && size > 16) continue
    if (lines.length > 1 && line.length < 3 && size > 25) continue
    lines.forEach((row, i) => {
      ctx.fillText(row, 398, 1128 + size * 0.34 + (i - (lines.length - 1) / 2) * leading, 550)
    })
    break
  }
}

let stampPromise
async function buildStamp() {
  const qr = new QRCodeStyling({
    width: 210, height: 210, type: 'canvas', data: 'https://kidstory.cc/newyear', margin: 26,
    qrOptions: { errorCorrectionLevel: 'M' },
    dotsOptions: { color: '#6b2e28', type: 'square' },
    backgroundOptions: { color: PAPER },
  })
  const qrBlob = await qr.getRawData('png')
  const qrUrl = URL.createObjectURL(qrBlob)
  let qrImage
  try { qrImage = await loadImage(qrUrl) } finally { URL.revokeObjectURL(qrUrl) }

  const canvas = canvasOf(1080, 1440)
  const ctx = canvas.getContext('2d')
  paintStamp(ctx)
  ctx.drawImage(qrImage, 130, 978, 210, 210)
  ctx.fillStyle = '#993322'
  ctx.font = '25px Georgia, serif'
  ctx.fillText('kidstory.cc', 235, 1210)
  ctx.font = '20px Georgia, serif'
  ctx.fillText('—  2027  —', 235, 1248)
  ctx.fillStyle = '#dfbd90'
  ctx.fillRect(362, 990, 1, 276)
  return canvas
}

export function prepareStamp() {
  if (!stampPromise) stampPromise = buildStamp().catch(error => {
    stampPromise = null
    throw error
  })
  return stampPromise
}

export async function drawNationalDaySharePoster({ heroSrc, story = '', width = 1080 } = {}) {
  if (!heroSrc) throw new Error('缺少插画')
  const [hero, stamp] = await Promise.all([readImage(heroSrc), prepareStamp()])
  const canvas = canvasOf(width, Math.round(width * 4 / 3))
  const ctx = canvas.getContext('2d')
  ctx.scale(width / 1080, width / 1080)
  ctx.drawImage(stamp, 0, 0)
  const scale = Math.min(800 / hero.width, 682 / hero.height)
  const w = hero.width * scale
  const h = hero.height * scale
  ctx.drawImage(hero, 540 - w / 2, 600 - h / 2, w, h)
  paintStory(ctx, story)
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG export failed')), 'image/png')
  })
}

export function downloadPostcard(url, filename = 'newyear-postcard.png') {
  if (!url?.startsWith('blob:')) return false
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  return true
}
