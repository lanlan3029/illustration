import { CHILDHOOD_MATTING_BG } from './childhoodMoments'

/** 2027 春节年味收集 — 预置插画与生图文案 */

export const NATIONAL_DAY_PICTURE_TYPE = 'newyear'

export const STORAGE_KEY = 'newyear_2027_moment_image'
export const MY_PICTURE_ID_KEY = 'newyear_2027_my_picture_id'
export const SHARE_STORY_KEY = 'newyear_2027_share_story'

const SHARE_TITLE_MAX = 28

export const NATIONAL_DAY_STYLE_PROMPT = `Chinese Spring Festival, candy-colored naive picture book illustration. Paint ONE compact square vignette of the described activity. Matte opaque gouache and paint markers, slightly uneven organic edges, subtle paper grain. Chunky two-to-three-head-tall figures, pink round cheeks, tiny dot eyes, curved smiles, mitten hands. Peach, coral red, butter yellow, periwinkle and warm brown flat shapes. Draw only the complete group and essential hand-held or adjacent festive props, centered with a small clear margin. No backdrop, landscape, room, ground plane, scattered confetti or detached decorations. Use a completely flat solid ${CHILDHOOD_MATTING_BG.hex} matte everywhere outside the subject and inside all gaps between limbs and props. Reserve this color for removal only. No magenta, fuchsia or hot pink on the subject. Apply paper grain only to the subject. Keep the key gesture and festive props clear. No outlines except faces, gradients, shadows, realistic lighting, 3D, typography, panels, borders or watermarks. Scene:`

export function buildNationalDayPrompt(scene) {
  const text = (scene || '').trim()
  if (!text) return ''
  return `${NATIONAL_DAY_STYLE_PROMPT}\n${text}`
}

export function buildNationalDayPictureTitle(description) {
  const text = (description || '').trim()
  if (!text) return '2027 春节年味'
  return text.length <= 24 ? text : `${text.slice(0, 24)}…`
}

export function normalizeFeeling(text) {
  return String(text || '').replace(/\s+/g, '')
}

export function buildShareTitle(story) {
  const text = (story || '').trim().replace(/\s+/g, ' ')
  if (!text) return '2027 春节年味收集'
  if (text.length <= SHARE_TITLE_MAX) return text
  return `${text.slice(0, SHARE_TITLE_MAX)}…`
}

export function buildShareLink(pictureId, baseHref) {
  try {
    const origin = baseHref
      || (typeof window !== 'undefined' ? window.location.origin : 'https://www.kidstory.cc')
    const url = new URL('/newyear', origin)
    const id = String(pictureId || '').trim()
    if (id && !id.startsWith('nd-')) url.searchParams.set('mine', id)
    return url.toString()
  } catch {
    return baseHref || ''
  }
}

export function toAbsoluteShareUrl(url) {
  if (!url) return ''
  if (/^https?:\/\//i.test(url)) return url
  if (typeof window === 'undefined') return url
  try {
    return new URL(url, window.location.origin).href
  } catch {
    return url
  }
}
