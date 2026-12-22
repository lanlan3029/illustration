<template>
  <div
    class="scene-gallery"
    :class="{
      'scene-gallery--focus': isExpanded,
      'scene-gallery--wave': wave,
      'scene-gallery--hero': variant === 'hero',
      'scene-gallery--square': sceneAspect >= 0.98,
    }"
  >
    <h2 v-if="galleryTitle" class="gallery-title">
      <span v-for="side in ['left', 'right']" :key="side" aria-hidden="true"
        :class="['gallery-title__flowers', 'gallery-title__flowers--' + side]">
        <img v-for="icon in titlePlants[side]" :key="icon.key" :src="icon.url" alt=""
          :class="'sprig-' + icon.key"
          @error="$event.target.hidden = true" />
      </span>
      <span class="gallery-title__text">{{ galleryTitle }}</span>
    </h2>
    <div v-if="variant === 'default'" class="scene-gallery__head">
      <p class="scene-gallery__label">{{ $t('childhoodMoments.crowdLabel') }}</p>
      <span class="scene-gallery__count">{{ $t('childhoodMoments.crowdCount', { count: people.length }) }}</span>
    </div>

    <slot v-if="loginRequired" name="login" />
    <div v-else
      ref="wrapRef"
      class="scene-gallery__wrap"
      :class="{ 'scene-gallery__wrap--focus': isExpanded }"
    >
      <div
        class="scene-gallery__center"
        :class="{ 'scene-gallery__center--short': variant === 'hero' && isShortStage }"
      >
        <div
          ref="stageRef"
          class="scene-gallery__canvas"
          :style="{ height: `${stageHeight}px` }"
          @click="closeAllTips"
        >
        <p v-if="bootError" class="scene-gallery__error">{{ loadErrorText || bootError }}</p>
        <p
          v-else
          class="scene-gallery__empty"
          :class="{ 'scene-gallery__empty--hidden': people.length > 0 }"
        >
          {{ emptyText || $t('childhoodMoments.crowdEmpty') }}
        </p>

        <img
          v-for="d in doodles"
          :key="'doodle-' + d.key"
          :src="d.url"
          :class="['scene-doodle', d.tone && 'scene-doodle--' + d.tone]"
          :style="{ left: d.x + 'px', top: d.y + 'px', width: d.size + 'px', height: d.size + 'px', transform: 'translate(-50%, -50%) rotate(' + d.angle + 'deg)' }"
          alt="" aria-hidden="true" draggable="false" loading="lazy"
          @error="$event.target.hidden = true"
        />
        <button
          v-for="(person, index) in people"
          :key="person.id"
          type="button"
          class="scene-gallery__item"
          :class="{
            'wave-target': wave && person.id === waveTarget,
            'scene-gallery__item--in': person.visible,
            'scene-gallery__item--tip': person.tipOpen,
            'scene-gallery__item--focus': person.id === focusPersonId,
            'scene-gallery__item--dim': isExpanded && person.id !== focusPersonId,
            'scene-gallery__item--text': !person.imageUrl,
          }"
          :style="{ ...itemStyle(person), '--arrival-delay': `${Math.min(index, 16) * 35}ms` }"
          :aria-label="person.editorial ? $t('nationalDayMoments.example') + ' ' + person.note : person.note || $t('childhoodMoments.crowdPerson')"
          @click.stop="toggleTip(person.id)"
          @mouseenter="openTip(person.id)"
          @mouseleave="closeTip(person.id)"
          @focusin="openTip(person.id)"
          @focusout="closeTip(person.id)"
          @keydown.esc.stop="closeAllTips"
        >
          <img
            v-if="person.imageUrl"
            :key="person.noCors ? 1 : 0"
            class="scene-gallery__img"
            :loading="wave && person.id !== highlightId && person.id !== waveTarget ? 'lazy' : 'eager'"
            :fetchpriority="wave && person.id === highlightId ? 'high' : 'auto'"
            :crossorigin="wave && !person.noCors ? 'anonymous' : undefined"
            :src="person.imageUrl"
            @load="prepareLoadedImage(person, $event.target)"
            @error="retryImage(person)"
            alt=""
            decoding="async"
          />
          <div v-else class="scene-gallery__text-chip">
            {{ person.note ? person.note.slice(0, 2) : '…' }}
          </div>
          <span v-if="wave && person.id === waveTarget" :key="sparkleKey" class="gold-rays" aria-hidden="true">✦</span>
        </button>
        </div>
      </div>
    </div>

    <div v-if="tipPerson" :key="tipPerson.id" v-position-tip class="scene-gallery__tip" aria-hidden="true">
      {{ tipPerson.editorial ? tipPerson.note.split('\n')[0] : tipPerson.note || $t('childhoodMoments.crowdNoNote') }}
    </div>
  </div>
</template>

<script>
import { autoUpdate, computePosition, flip, hide, offset, shift } from '@floating-ui/dom'
import {
  CHILDHOOD_PICTURE_TYPE,
  createFreshPersonFromRecord,
  extractPictureId,
  fetchPictureScenes,
} from '@/utils/childhoodPictureApi'
import {
  createPerson,
  createPersonFromPicture,
  hashSeed,
  loadCrowdFromStorage,
  makeSeededJitter,
  saveCrowdToStorage,
} from '@/utils/avatarCrowd'
import { layoutNewYearWave } from '@/utils/newYearWave.mjs'
import { layoutGalleryScenes } from '@/utils/childhoodSceneLayout'
import { selectDoodles, placeDoodles } from '@/utils/childhoodDoodles.mjs'

const FOCUS_TIMELINE = {
  enter: 80,
  pan: 480,
  spotlight: 560,
  settle: 4200,
}

// 图元库 plant 分类的公开素材，保留原图的水彩笔触和颜色。
const titlePlants = [
  { key: 'eucalyptus', url: 'https://static.kidstory.cc/upload/150dc0bf57276cf39f2d2ba4b.png' },
  { key: 'poppy', url: 'https://static.kidstory.cc/upload/4b7d91af95016f9f1e1f1cd8e.png' },
  { key: 'daisy', url: 'https://static.kidstory.cc/upload/4b7d91af95016f9f1e1f1cd8b.png' },
]
const wallPlants = [
  { key: 'blossom', url: 'https://static.kidstory.cc/upload/4b7d91af95016f9f1e1f1cd8f.png' },
  { key: 'leaf', url: 'https://static.kidstory.cc/upload/150dc0bf57276cf39f2d2ba42.png' },
  ...titlePlants,
]

export default {
  name: 'ChildhoodAvatarCrowd',
  directives: {
    positionTip: {
      mounted(tip) {
        // 弹窗独立于滚动层，按插画在可视区域内的位置翻转并避开左右边缘。
        const wrap = tip.previousElementSibling
        const item = wrap.querySelector('.scene-gallery__item--tip')
        if (!item) return
        const bounds = { boundary: wrap, padding: 8 }
        const update = async () => {
          const { x, y, placement, middlewareData } = await computePosition(item, tip, {
            placement: 'top',
            middleware: [offset(9), flip(bounds), shift({ ...bounds, crossAxis: true }), hide({ boundary: wrap })],
          })
          tip.dataset.side = placement
          tip.style.left = x + 'px'
          tip.style.top = y + 'px'
          tip.style.setProperty('--arrow-offset', -middlewareData.shift.x + 'px')
          tip.style.visibility = middlewareData.hide.referenceHidden ? 'hidden' : 'visible'
        }
        tip.stopPositioning = autoUpdate(item, tip, update, { animationFrame: true })
      },
      beforeUnmount(tip) {
        tip.stopPositioning?.()
      },
    },
  },
  emits: ['layout', 'count-change', 'select-memory', 'load-error'],
  props: {
    emptyText: { type: String, default: '' },
    loadErrorText: { type: String, default: '' },
    loginRequired: { type: Boolean, default: false },
    galleryTitle: { type: String, default: '' },
    variant: {
      type: String,
      default: 'default',
      validator: (v) => ['default', 'hero'].includes(v),
    },
    wave: Boolean,
    highlightId: {
      type: String,
      default: '',
    },
    prepareImage: { type: Function, default: null },
    decorations: { type: Array, default: null },
    pictureType: {
      type: String,
      default: '',
    },
    extraPeople: {
      type: Array,
      default: () => [],
    },
    useLocalCrowd: {
      type: Boolean,
      default: true,
    },
    sceneAspect: {
      type: Number,
      default: 0.82,
    },
  },
  data() {
    return {
      people: [],
      ready: false,
      bootError: '',
      stopPreparing: false,
      stageHeight: 420,
      isShortStage: false,
      positions: {},
      stageWidth: 0,
      titlePlants: {
        left: titlePlants,
        right: [{ key: 'round-leaves', url: 'https://static.kidstory.cc/upload/150dc0bf57276cf39f2d2ba53.png' }],
      },
      doodleIcons: [],
      resizeTimer: null,
      resizeObserver: null,
      focusSettleTimer: null,
      focusSequenceTimers: [],
      warmed: new Set(),
      isExpanded: false,
      focusPersonId: null,
      prefersReducedMotion: false,
      waveTarget: '',
      sparkleKey: 0,
      pendingAnchorId: '',
      didInitialFocus: false,
    }
  },
  computed: {
    tipPerson() {
      return this.people.find(person => person.tipOpen)
    },
    doodles() {
      const icons = this.decorations || (this.galleryTitle ? wallPlants : this.doodleIcons)
      return placeDoodles(Object.values(this.positions), this.stageWidth, this.stageHeight, icons)
    },
  },
  watch: {
    highlightId(next) {
      if (this.wave && !next) {
        this.waveTarget = ''
        this.relayout()
        return
      }
      if (next && this.people.length && next !== this.waveTarget) {
        this.focusPersonById(next, { animate: false })
      }
    },
  },
  mounted() {
    if (this.loginRequired) return
    this.prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    this.boot()
    if (this.variant === 'hero' && !this.galleryTitle) {
      const base = process.env.NODE_ENV === 'development' ? '' : 'https://api.kidstory.cc'
      fetch(base + '/api/doodle-icons/')
        .then(response => response.ok ? response.json() : {})
        .then(catalog => { this.doodleIcons = selectDoodles(catalog) })
        .catch(() => { this.doodleIcons = [] })
    }
    window.addEventListener('resize', this.handleResize, { passive: true })
    this.$nextTick(() => {
      if (this.$refs.wrapRef && typeof ResizeObserver !== 'undefined') {
        this.resizeObserver = new ResizeObserver(() => this.handleResize())
        this.resizeObserver.observe(this.$refs.wrapRef)
      }
    })
  },
  beforeUnmount() {
    this.stopPreparing = true
    window.removeEventListener('resize', this.handleResize)
    this.resizeObserver?.disconnect()
    clearTimeout(this.resizeTimer)
    this.clearFocusSequence()
  },
  methods: {
    async boot() {
      try {
        this.ready = true
        this.bootError = ''
        await this.loadInitialPeople()
      } catch (err) {
        this.ready = false
        this.bootError = this.$t('childhoodMoments.crowdLoadFailed')
        this.$emit('load-error')
        console.error('[ChildhoodAvatarCrowd] boot failed', err)
      }
    },

    async refreshScenes(options = {}) {
      this.ready = true
      this.bootError = ''
      if (options.anchorId) {
        this.pendingAnchorId = String(options.anchorId)
      }
      if (options.freshRecord) {
        // 上传回执已足够展示；不要等待列表同步或分享海报的网络请求。
        this.people = this.mergeFreshPerson(this.people, options)
        this.people.forEach((person) => { person.visible = true })
        this.warmPeople(this.people)
      } else {
        await this.loadInitialPeople(options)
      }
      this.relayout()
      if (this.pendingAnchorId) {
        const anchorId = this.pendingAnchorId
        this.pendingAnchorId = ''
        this.$nextTick(() => this.focusPersonById(anchorId, { animate: true }))
      }
    },

    focusPersonById(id, { animate = true } = {}) {
      if (!id) return
      const person = this.people.find((p) => String(p.id) === String(id))
      if (!person) return
      if (this.wave) {
        this.waveTarget = person.id
        this.sparkleKey++
        this.relayout()
        this.$nextTick(() => this.scrollToPerson(person.id, animate))
        return
      }
      this.$nextTick(() => {
        this.scrollToPerson(id, animate)
        if (animate) {
          this.runFocusSequence(person)
        }
      })
    },

    maybeFocusHighlight() {
      const id = this.pendingAnchorId || this.waveTarget || this.highlightId
      if (!id || this.didInitialFocus) return
      const person = this.people.find((p) => String(p.id) === String(id))
      if (!person) return
      this.didInitialFocus = true
      this.pendingAnchorId = ''
      if (this.wave) return this.focusPersonById(id, { animate: false })
      this.$nextTick(() => {
        this.scrollToPerson(id, false)
        this.runFocusSequence(person)
      })
    },

    usesPageFlow() {
      return this.wave && window.matchMedia('(max-width: 850px)').matches
    },
    handleResize() {
      clearTimeout(this.resizeTimer)
      this.resizeTimer = setTimeout(() => {
        this.relayout()
        if (this.waveTarget && !this.usesPageFlow()) this.$nextTick(() => this.scrollToPerson(this.waveTarget, false))
        if (this.focusPersonId) {
          this.scrollToPerson(this.focusPersonId, false)
        }
      }, 80)
    },

    warmImage(url) {
      if (!url || this.warmed.has(url)) return
      this.warmed.add(url)
      const img = new Image()
      img.decoding = 'async'
      img.src = url
    },

    mergeFreshPerson(people, options = {}) {
      const { freshRecord, freshImageUrl, replaceId } = options
      if (!freshRecord) return people

      const fresh = createFreshPersonFromRecord(
        freshRecord,
        people.length,
        freshImageUrl || ''
      )
      if (!fresh.imageUrl) return people

      const freshId = extractPictureId(freshRecord) || fresh.id
      const replaceIndex = replaceId
        ? people.findIndex((p) => String(p.id) === String(replaceId))
        : -1
      if (replaceIndex !== -1) {
        const next = [...people]
        const previous = next[replaceIndex]
        next[replaceIndex] = {
          ...previous,
          ...fresh,
          id: freshId || previous.id,
          imageUrl: fresh.imageUrl || previous.imageUrl,
          visible: true,
        }
        return next
      }

      const index = people.findIndex((p) => String(p.id) === String(freshId))
      if (index === -1) {
        return [...people, fresh]
      }

      const next = [...people]
      next[index] = { ...next[index], ...fresh, imageUrl: fresh.imageUrl || next[index].imageUrl }
      return next
    },

    localSeedPeople() {
      return (this.extraPeople || []).map((person, index) => ({
        ...person,
        id: person.id || `seed-${index}`,
        isSeed: true,
        visible: false,
        tipOpen: false,
        jitter: person.jitter || makeSeededJitter(hashSeed(person.id || index)),
      }))
    },

    async loadInitialPeople(options = {}) {
      const locals = this.localSeedPeople()
      const knownNotes = new Set(locals.filter(person => !person.editorial).map((person) => String(person.note || '').replace(/\s+/g, '')))
      let seedPeople = []
      try {
        const list = await fetchPictureScenes(
          this.$http,
          this.pictureType || CHILDHOOD_PICTURE_TYPE
        )
        seedPeople = list
          .map((item, index) => createPersonFromPicture(item, index))
          .filter((person) => person.imageUrl)
          .filter((person) => !knownNotes.has(String(person.note || '').replace(/\s+/g, '')))
        seedPeople = this.mergeFreshPerson([...locals, ...seedPeople], options)
        this.bootError = ''
      } catch (err) {
        console.error('[ChildhoodAvatarCrowd] fetch pictures failed', err)
        if (locals.length) {
          seedPeople = this.mergeFreshPerson(locals, options)
          this.bootError = ''
        } else {
          this.bootError = this.$t('childhoodMoments.crowdLoadFailed')
          if (options.freshRecord) {
            seedPeople = this.mergeFreshPerson([], options)
          }
        }
      }

      const userPeople = this.useLocalCrowd
        ? loadCrowdFromStorage().map((p) => ({
          ...p,
          isSeed: false,
          visible: false,
          tipOpen: false,
        }))
        : []
      // A generation can finish while the initial paginated gallery is still loading.
      if (this.wave && !this.didInitialFocus && this.people.length) {
        const loaded = new Set(seedPeople.map(p => p.id))
        seedPeople.push(...this.people.filter(p => !loaded.has(p.id)))
      }
      this.people = [...seedPeople, ...userPeople]
      this.warmPeople(this.people)
      this.$nextTick(() => {
        this.relayout()
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            this.people.forEach((p) => {
              p.visible = true
            })
            this.maybeFocusHighlight()
          })
        })
      })
    },

    retryImage(person) {
      if (!this.wave || person.noCors) return
      person.noCors = true
    },
    async prepareLoadedImage(person, image) {
      const url = person.imageUrl
      if (!this.prepareImage || person.postcardUrl || person.editorial || !url || url.startsWith('data:')) return
      try {
        const prepared = await this.prepareImage(url, true, person.noCors ? null : image)
        if (prepared !== url && !this.stopPreparing && person.imageUrl === url) {
          person.imageUrl = prepared
          this.emitCount()
        }
      } catch (err) {
        console.warn('[Gallery] Could not prepare illustration', err)
      }
    },
    warmPeople(list) {
      if (this.wave) return
      list.forEach((person) => {
        this.warmImage(person.imageUrl)
      })
    },

    itemStyle(person) {
      const pos = this.positions[person.id]
      if (!pos) {
        return { opacity: 0, width: '96px' }
      }
      const rotate = pos.rotate || 0
      const height = pos.height || pos.width * (Number(this.sceneAspect) > 0 ? Number(this.sceneAspect) : 0.82)
      return {
        left: `${pos.left}px`,
        top: `${pos.top}px`,
        width: `${pos.width}px`,
        height: `${height}px`,
        zIndex: person.id === this.focusPersonId ? 10000 : 10 + Math.round(pos.top),
        '--base-scale': String(pos.baseScale || 1),
        '--item-rotate': `${rotate}deg`,
      }
    },

    emitCount() {
      const avatars = this.people
        .filter((p) => p.imageUrl)
        .slice(0, 6)
        .map((p) => p.imageUrl)
      this.$emit('count-change', { count: this.people.length, avatars, memories: this.people, failed: Boolean(this.bootError) })
    },

    relayout() {
      const wrap = this.$refs.wrapRef
      const width = wrap?.clientWidth || 360
      const { height, positions } = this.wave
        ? layoutNewYearWave(this.people, width, wrap?.clientHeight || 0, this.waveTarget, this.usesPageFlow())
        : layoutGalleryScenes(this.people, width, { sceneAspect: this.sceneAspect })
      this.stageHeight = height
      this.stageWidth = width
      this.positions = Object.fromEntries(positions.map((p) => [p.id, p]))
      this.$nextTick(() => {
        if (this.variant === 'hero' && wrap) {
          this.isShortStage = height < wrap.clientHeight - 1
        } else {
          this.isShortStage = false
        }
        this.$emit('layout')
        this.emitCount()
      })
    },

    wait(ms) {
      return new Promise((resolve) => {
        const timer = setTimeout(resolve, ms)
        this.focusSequenceTimers.push(timer)
      })
    },

    clearFocusSequence() {
      clearTimeout(this.focusSettleTimer)
      this.focusSequenceTimers.forEach(clearTimeout)
      this.focusSequenceTimers = []
    },

    scrollToPerson(id, smooth = true) {
      const wrap = this.$refs.wrapRef
      const pos = this.positions[id]
      if (!wrap || !pos) return
      if (this.usesPageFlow()) {
        const target = wrap.querySelector('.wave-target')
        const wall = this.$el
        const element = wall.offsetHeight < window.innerHeight - 140 ? wall : target
        element?.scrollIntoView({ block: 'center', behavior: smooth && !this.prefersReducedMotion ? 'smooth' : 'auto' })
        return
      }
      const itemH = pos.height || pos.width * 0.82
      const centerY = pos.top + itemH * 0.5
      wrap.scrollTo({
        top: Math.max(0, centerY - wrap.clientHeight / 2),
        behavior: smooth && !this.prefersReducedMotion ? 'smooth' : 'auto',
      })
    },

    async runFocusSequence(person) {
      this.clearFocusSequence()
      this.focusPersonId = person.id

      if (this.prefersReducedMotion) {
        this.isExpanded = true
        person.visible = true
        person.tipOpen = true
        this.relayout()
        this.$nextTick(() => this.scrollToPerson(person.id, false))
        this.focusSettleTimer = setTimeout(() => this.releaseFocus(person), 3000)
        return
      }

      this.isExpanded = true
      await this.wait(FOCUS_TIMELINE.enter)
      person.visible = true
      await this.wait(FOCUS_TIMELINE.pan - FOCUS_TIMELINE.enter)
      this.scrollToPerson(person.id, true)
      await this.wait(FOCUS_TIMELINE.spotlight - FOCUS_TIMELINE.pan)
      person.tipOpen = true
      this.focusSettleTimer = setTimeout(() => {
        this.releaseFocus(person)
      }, FOCUS_TIMELINE.settle - FOCUS_TIMELINE.spotlight)
    },

    releaseFocus(person) {
      this.isExpanded = false
      this.focusPersonId = null
      if (person) person.tipOpen = false
    },

    addPerson(note) {
      if (!this.ready) return null
      const person = createPerson(note)
      this.warmPeople([person])
      this.people.push(person)
      saveCrowdToStorage(this.people.filter((p) => !p.isSeed))
      this.$nextTick(() => {
        this.relayout()
        this.runFocusSequence(person)
      })
      return person
    },

    openTip(id) {
      if (this.isExpanded && id !== this.focusPersonId) return
      this.people.forEach((p) => {
        p.tipOpen = p.id === id
      })
    },

    closeTip(id) {
      if (this.isExpanded && id === this.focusPersonId) return
      const person = this.people.find((p) => p.id === id)
      if (person) person.tipOpen = false
    },

    toggleTip(id) {
      const person = this.people.find((p) => p.id === id)
      if (!person) return
      this.$emit('select-memory', person)
      const next = !person.tipOpen
      this.people.forEach((p) => {
        p.tipOpen = p.id === id ? next : false
      })
    },

    closeAllTips() {
      if (this.isExpanded) return
      this.people.forEach((p) => {
        p.tipOpen = false
      })
    },
  },
}
</script>

<style scoped>
@font-face {
  font-family: 'Childhood Yozai';
  src: url('../../assets/editorpro/fonts/cn/Yozai-Regular.ttf') format('truetype');
  font-display: swap;
}

.gallery-title {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  gap: .35em;
  margin: 0 0 clamp(12px, 2vh, 24px);
  color: #43372e;
  font: 400 clamp(30px, 3.1vw, 60px)/1.35 'Childhood Yozai', 'KaiTi', cursive;
  text-align: center;
}
.gallery-title__text {
  letter-spacing: .045em;
  text-wrap: balance;
}
.gallery-title__flowers {
  position: relative;
  flex: 0 0 1.7em;
  height: 1.45em;
}
.gallery-title__flowers--right { order: 1; }
.sprig-round-leaves { width: 1.23em; left: .1em; top: 0; }
.gallery-title__flowers img { position: absolute; height: auto; pointer-events: none; }
.sprig-eucalyptus { width: .9em; right: .35em; top: .08em; transform: scaleX(-1) rotate(-37deg); }
.sprig-poppy { width: .65em; right: .02em; top: -.1em; transform: rotate(16deg); }
.sprig-daisy { width: .43em; left: .04em; bottom: .03em; transform: rotate(-14deg); }
@media (max-width: 1024px) {
  .gallery-title { font-size: clamp(18px, 5.6vw, 40px); }
}

.scene-gallery {
  position: relative;
  isolation: isolate;
  --gallery-accent: #587784;
  --gallery-accent-soft: rgba(88, 119, 132, 0.12);
  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  width: 100%;
}

.scene-gallery--hero {
  display: flex;
  flex-direction: column;
  width: 100%;
  min-height: 0;
  flex: 1;
}

.scene-gallery__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.scene-gallery__label {
  margin: 0;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #75766d;
}

.scene-gallery__count {
  font-size: 12px;
  color: var(--gallery-accent);
}

.scene-gallery__wrap {
  position: relative;
  width: 100%;
  overflow: visible;
}

.scene-gallery--hero .scene-gallery__wrap {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  overflow-x: hidden;
}

.scene-gallery__center {
  position: relative;
  width: 100%;
  flex-shrink: 0;
}

.scene-gallery--hero .scene-gallery__center--short {
  margin-top: auto;
  margin-bottom: auto;
}

.scene-gallery__wrap--focus {
  overflow: auto;
  max-height: 100%;
  scroll-behavior: smooth;
}

.scene-gallery__canvas {
  position: relative;
  width: 100%;
  min-height: 320px;
}

@media (max-width: 850px) {
  .scene-gallery--wave .scene-gallery__wrap { flex: none; overflow: visible; }
  .scene-gallery--wave .scene-gallery__canvas { min-height: 0; }
  .scene-gallery--wave .gallery-title { margin-bottom: 8px; }
}

.scene-doodle {
  position: absolute;
  pointer-events: none;
  user-select: none;
  object-fit: contain;
  opacity: .76;
}
.scene-doodle--gold { filter: brightness(0) saturate(100%) invert(76%) sepia(73%) saturate(806%) hue-rotate(342deg); }
.scene-doodle--coral { filter: brightness(0) saturate(100%) invert(63%) sepia(49%) saturate(844%) hue-rotate(315deg); }
.scene-doodle--sage { filter: brightness(0) saturate(100%) invert(59%) sepia(18%) saturate(822%) hue-rotate(37deg); }
.scene-gallery--focus .scene-doodle { opacity: .25; }

.scene-gallery__empty,
.scene-gallery__error {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  margin: 0;
  padding: 24px;
  text-align: center;
  font-size: 14px;
  line-height: 1.65;
  color: #75766d;
  pointer-events: none;
}

.scene-gallery__error {
  color: #b44;
}

.scene-gallery__empty--hidden {
  opacity: 0;
}

.scene-gallery__item {
  position: absolute;
  margin: 0;
  padding: 0;
  border: none;
  background: transparent;
  cursor: pointer;
  aspect-ratio: 1 / 0.82;
  transform-origin: 50% 88%;
  opacity: 0;
  transform: translate3d(0, 12px, 0) rotate(var(--item-rotate, 0deg))
    scale(calc(var(--base-scale, 1) * 0.92));
  transition:
    transform 0.38s var(--ease-out),
    opacity 0.3s ease,
    filter 0.3s ease;
  filter: none;
}

.scene-gallery__item--in {
  opacity: 1;
  transform: translate3d(0, 0, 0) rotate(var(--item-rotate, 0deg)) scale(var(--base-scale, 1));
}

.wave-target::before {
  content: ''; position: absolute; inset: -10%; border-radius: 50%; pointer-events: none;
  background: radial-gradient(closest-side, #ffc43f70, #ffdb6750 60%, transparent);
}
.gold-rays {
  position:absolute; inset:0; pointer-events:none; text-align:left; color:#ed9b13;
  font: 30px/1 Georgia, serif; text-shadow:0 1px 2px #fff;
  animation: newyear-glint .65s ease-in-out .35s 2;
}
.gold-rays::before, .gold-rays::after { content:'✦'; position:absolute; color:#ffbd28; }
.gold-rays::before {right:2%; top:15%; font-size:22px;}
.gold-rays::after {left:4%; bottom:8%; font-size:18px;}
@keyframes newyear-glint { 50% {opacity:.35;transform:scale(.91);} }
@media (prefers-reduced-motion:reduce) { .gold-rays {animation:none;} }

.scene-gallery__item--dim {
  opacity: 0.45;
  filter: saturate(0.75);
}

.scene-gallery__item--focus {
  transform: translate3d(0, -8px, 0) rotate(0deg) scale(calc(var(--base-scale, 1) * 1.08)) !important;
  opacity: 1 !important;
  filter: drop-shadow(0 16px 28px rgba(81, 78, 75, 0.16)) !important;
  z-index: 10000 !important;
}

.scene-gallery__item:hover,
.scene-gallery__item:focus-visible,
.scene-gallery__item--tip {
  transform: translate3d(0, -6px, 0) rotate(0deg) scale(calc(var(--base-scale, 1) * 1.04));
  outline: none;
  filter: drop-shadow(0 12px 22px rgba(81, 78, 75, 0.14));
  z-index: 9999 !important;
}

.scene-gallery__img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
  object-position: center bottom;
  pointer-events: none;
  user-select: none;
  animation: scene-arrive 650ms var(--ease-out) var(--arrival-delay, 0ms) backwards;
}

.scene-gallery__text-chip {
  width: 56%;
  aspect-ratio: 1;
  margin: 0 auto;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: rgba(255, 255, 255, 0.72);
  border: 1.5px solid rgba(88, 119, 132, 0.28);
  color: #425e69;
  font-size: 14px;
  font-weight: 600;
}

.scene-gallery__tip {
  position: absolute;
  left: 0;
  top: 0;
  visibility: hidden;
  text-align: center;
  width: max-content;
  max-width: min(260px, 78vw);
  padding: 10px 14px;
  border-radius: 12px;
  background: #fff;
  color: #514e4b;
  font-size: 13px;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-word;
  border: 1px solid #d9d5cb;
  box-shadow: 0 8px 24px rgba(88, 119, 132, 0.12);
  pointer-events: none;
  z-index: 10001;
}

.scene-gallery__tip::after {
  content: '';
  position: absolute;
  left: clamp(14px, calc(50% + var(--arrow-offset)), 100% - 14px);
  transform: translateX(-50%);
  border: 7px solid transparent;
}
.scene-gallery__tip[data-side="top"]::after {
  top: 100%;
  border-top-color: #d9d5cb;
}
.scene-gallery__tip[data-side="bottom"]::after {
  bottom: 100%;
  border-bottom-color: #d9d5cb;
}

@keyframes scene-arrive {
  from { opacity: 0; transform: translateY(14px) scale(.96); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
.scene-gallery--square .scene-gallery__item {
  aspect-ratio: 1 / 1;
}
.scene-gallery--square .scene-gallery__img {
  position: absolute;
  inset: 0;
  object-fit: contain;
  object-position: center center;
}
.scene-gallery__item:focus-visible { outline: 2px solid var(--gallery-accent); outline-offset: 5px; border-radius: 8px; }
.scene-gallery--hero .scene-gallery__wrap { scrollbar-width: thin; scrollbar-color: #c9cfc5 transparent; }
@media (prefers-reduced-motion: reduce) {
  .scene-gallery__img { animation: none; }
  .scene-gallery__wrap--focus { scroll-behavior: auto; }
  .scene-gallery__item,
  .scene-gallery__tip {
    transition: none;
  }
}
</style>
