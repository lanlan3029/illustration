<template>
  <div class="moment-page">
    <section class="moment-split">
      <div class="moment-split__left">
        <section v-if="isLogin" v-show="!showTraditions" id="newyear-wall" class="wall">
          <ChildhoodAvatarCrowd
            ref="crowdRef"
            wave
            :empty-text="$t('nationalDayMoments.wallEmpty')"
            :load-error-text="$t('nationalDayMoments.wallError')"
            :gallery-title="$t('nationalDayMoments.galleryLabel')"
            variant="hero"
            :picture-type="pictureType"
            :decorations="festiveDecorations"
            :extra-people="newYearStories"
            :prepare-image="prepareCutout"
            :use-local-crowd="false"
            :scene-aspect="1"
            :highlight-id="highlightPictureId"
            @count-change="onCrowdUpdate"
            @select-memory="selectMemory"
          />
        </section>
        <div v-if="!isLogin || showTraditions" class="traditions">
          <img src="@/assets/newyear-2027.webp" alt="" />
          <button v-for="item in writingPrompts" :key="item.label" type="button"
            :aria-label="item.label" :title="item.label" :disabled="generating"
            @click="usePrompt(item.text)" />
        </div>
        <button v-if="isLogin" type="button" class="wall-toggle" @click="showTraditions = !showTraditions">
          {{ $t(showTraditions ? 'nationalDayMoments.galleryLabel' : 'nationalDayMoments.traditionsLabel') }}
        </button>
      </div>

      <aside class="moment-split__right">
        <div class="moment-panel__inner">
          <button v-if="activeMemory" class="open-card" @click="postcardOpen = true">{{ $t('nationalDayMoments.makePostcard') }}</button>
          <p v-else-if="isLogin && $route.query.mine" class="nd-postcard__pending" role="status">
            {{ $t(memoriesReady ? 'nationalDayMoments.memoryUnavailable' : 'nationalDayMoments.memoryLoading') }}
          </p>

          <div class="moment-panel__body">
          <header class="moment-panel__head">
            <h1 class="moment-panel__title">{{ $t('nationalDayMoments.pageTitle') }}</h1>
            <p class="moment-panel__guide">{{ $t('nationalDayMoments.formGuide') }}</p>
          </header>

          <div class="memory-prompts" :aria-label="$t('nationalDayMoments.promptLabel')">
            <button
              v-for="prompt in [writingPrompts[0], writingPrompts[2], writingPrompts[5]].filter(Boolean)"
              :key="prompt.label"
              type="button"
              :disabled="generating"
              @click="usePrompt(prompt.text)"
            >
              {{ prompt.label }}
            </button>
          </div>

          <div class="moment-form__card" :class="{ 'moment-form__card--busy': generating }" :aria-busy="generating">
            <textarea
              id="national-day-scene"
              v-model="subjectScene"
              maxlength="120"
              class="moment-form__input"
              rows="4"
              :aria-label="$t('nationalDayMoments.formGuide')"
              :placeholder="currentPlaceholder"
              :disabled="generating"
              @keydown="onSceneKeydown"
            />
            <div class="moment-form__actions">
              <button
                type="button"
                class="moment-btn moment-btn--primary"
                :disabled="!subjectScene.trim() || generating"
                @click="shareMoment"
              >
                <span v-if="generating" class="moment-btn__spinner" aria-hidden="true" />
                {{ generating ? $t('nationalDayMoments.sharing') : $t('nationalDayMoments.share') }}
                <svg v-if="!generating" class="moment-btn__arrow" width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /></svg>
              </button>
            </div>
            <p class="moment-form__shortcut">{{ $t('nationalDayMoments.formShortcut') }}</p>
            <button v-if="!isLogin" type="button" class="login-link" @click="$store.commit('showMask')">
              {{ $t('nationalDayMoments.loginWall') }}
            </button>
            <p class="moment-form__privacy">{{ $t('nationalDayMoments.publicStoryHint') }}</p>
            <div v-if="generating" class="moment-form__overlay" role="status">
              <span class="moment-form__paint-dots" aria-hidden="true"><i /><i /><i /></span>
              <span>{{ $t('nationalDayMoments.sharing') }}</span>
            </div>
          </div>

          <a href="#newyear-wall" @click.prevent="scrollToWall" v-if="sceneCount > 0" class="moment-panel__stats">
            <div v-if="sceneAvatars.length" class="moment-panel__stats-avatars" aria-hidden="true">
              <img
                v-for="(url, index) in sceneAvatars"
                :key="`${url}-${index}`"
                class="moment-panel__stats-avatar"
                crossorigin="anonymous"
                :src="url"
                alt=""
                decoding="async"
                referrerpolicy="no-referrer"
              />
            </div>
            <div class="moment-panel__stats-meta">
              <span class="moment-panel__stats-live">{{ $t('nationalDayMoments.communityLive') }}</span>
              <span class="moment-panel__stats-time">{{
                $t('nationalDayMoments.galleryTotal', { count: sceneCount })
              }}</span>
            </div>
          </a>
          <button v-if="canLocate" type="button" class="locate-story" @click="locateMine">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.5"/>
              <path d="M12 1v4m0 14v4M1 12h4m14 0h4"/>
            </svg>
            {{ $t('nationalDayMoments.locate') }}
          </button>
          </div>
        </div>
      </aside>
    </section>
    <section v-if="!isLogin" class="wall-login">
      <h2>{{ $t('nationalDayMoments.galleryLabel') }}</h2>
      <button type="button" class="open-card" @click="$store.commit('showMask')">{{ $t('nationalDayMoments.loginWall') }}</button>
    </section>
    <NationalDayPostcard
      v-model="postcardOpen"
      :memory="activeMemory"
    />
  </div>
</template>

<script>
import { newYearStories } from '@/data/newYearStories'
import { ElMessage } from 'element-plus'
import { mapState } from 'vuex'
import ChildhoodAvatarCrowd from '@/components/childhood/ChildhoodAvatarCrowd.vue'
import NationalDayPostcard from '@/components/national-day/NationalDayPostcard.vue'
import {
  extractPictureId,
  extractPictureRecord,
  resolvePictureUrl,
} from '@/utils/childhoodPictureApi'
import { canvasToDataUrl, matChildhoodCutoutFromUrl } from '@/utils/canvasMatting'
import { CHILDHOOD_MATTING_BG } from '@/utils/childhoodMoments'
import {
  postCreateCharacter,
  isCreateCharacterResponseOk,
  resolveGenerationImageUrl,
} from '@/utils/createCharacterTask'
import { uploadPictureElement } from '@/utils/saveCroppedAsset'
import {
  NATIONAL_DAY_PICTURE_TYPE,
  STORAGE_KEY,
  MY_PICTURE_ID_KEY,
  SHARE_STORY_KEY,
  buildNationalDayPrompt,
  buildNationalDayPictureTitle,
  buildShareLink,
  buildShareTitle,
  toAbsoluteShareUrl,
} from '@/utils/nationalDayMoments'

export default {
  name: 'NationalDay',
  components: { ChildhoodAvatarCrowd, NationalDayPostcard },
  data() {
    return {
      newYearStories,
      subjectScene: '',
      selectedMemory: null,
      memories: [],
      postcardOpen: false,
      lastMemory: null,
      memoriesReady: false,
      locateOverride: '',
      savedPictureId: '',
      savedImageUrl: '',
      savedStory: '',
      pictureType: NATIONAL_DAY_PICTURE_TYPE,
      festiveDecorations: [
        'firework', 'packet', 'confetti', 'orange', 'firework', 'confetti',
        'packet', 'firework', 'orange', 'confetti', 'firework', 'packet',
      ].map((name, index) => ({ key: name + index, url: '/images/newyear/' + name + '.svg' })),
      generating: false,
      placeholderIndex: 0,
      placeholderTimer: null,
      showTraditions: false,
      sceneCount: 0,
      sceneAvatars: [],
      apiBaseUrl: process.env.VUE_APP_API_BASE_URL || '',
      wxShareReady: false,
    }
  },
  computed: {
    ...mapState(['isLogin']),
    writingPrompts() {
      const list = this.$tm('nationalDayMoments.writingPrompts')
      return Array.isArray(list) ? list : []
    },
    activeMemory() {
      if (!this.isLogin) return null
      if (this.selectedMemory?.imageUrl) return this.selectedMemory
      const sharedId = String(this.$route.query.mine || '')
      if (sharedId) return this.memories.find((memory) => String(memory.id) === sharedId) || null
      if (this.lastMemory?.imageUrl) return this.lastMemory
      const mineId = String(this.savedPictureId || '')
      if (mineId) {
        const mine = this.memories.find((memory) => String(memory.id) === mineId)
        if (mine?.imageUrl) return mine
      }
      if (this.savedImageUrl) {
        return {
          id: mineId,
          imageUrl: this.savedImageUrl,
          note: this.savedStory,
          createdAt: '',
          isSeed: false,
        }
      }
      return null
    },
    scenePlaceholderList() {
      const list = this.$tm('nationalDayMoments.scenePlaceholders')
      if (Array.isArray(list) && list.length) return list
      return [this.$t('nationalDayMoments.scenePlaceholder')]
    },
    currentPlaceholder() {
      if (this.subjectScene.trim()) return ''
      return this.scenePlaceholderList[this.placeholderIndex % this.scenePlaceholderList.length]
    },
    generatedPrompt() {
      return buildNationalDayPrompt(this.subjectScene)
    },
    highlightPictureId() {
      return this.locateOverride || String(this.$route.query.mine || this.savedPictureId || '')
    },
    canLocate() {
      return this.savedPictureId && this.memories.some(m => String(m.id) === this.savedPictureId)
    },
  },
  watch: {
    isLogin() {
      this.locateOverride = ''
      this.memoriesReady = false
      this.memories = []
      this.showTraditions = false
      this.sceneCount = 0
      this.sceneAvatars = []
      this.selectedMemory = null
      this.postcardOpen = false
    },
    '$route.query.mine'() {
      this.locateOverride = ''
      this.showTraditions = false
      this.postcardOpen = false
      this.selectedMemory = null
    },
    activeMemory() {
      if (this.wxShareReady) this.applyWeChatShare()
    },
  },
  mounted() {
    this.$store.commit('closeMask')
    try {
      this.savedPictureId = localStorage.getItem(MY_PICTURE_ID_KEY) || ''
      this.savedImageUrl = localStorage.getItem(STORAGE_KEY) || ''
      this.savedStory = localStorage.getItem(SHARE_STORY_KEY) || ''
    } catch {
      // ignore private mode
    }
    this.initWeChatShare()
    this.placeholderTimer = setInterval(() => {
      if (this.subjectScene.trim()) return
      this.placeholderIndex = (this.placeholderIndex + 1) % this.scenePlaceholderList.length
    }, 4000)
  },
  beforeUnmount() {
    clearInterval(this.placeholderTimer)
  },
  methods: {
    async locateMine() {
      this.locateOverride = this.savedPictureId
      this.selectedMemory = this.memories.find(m => String(m.id) === this.savedPictureId)
      this.showTraditions = false
      await this.$nextTick()
      this.$refs.crowdRef?.focusPersonById(this.savedPictureId)
    },
    async scrollToWall() {
      this.showTraditions = false
      await this.$nextTick()
      if (window.matchMedia('(max-width: 850px)').matches) {
        const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
        this.$el.querySelector('#newyear-wall')?.scrollIntoView({ behavior, block: 'start' })
      }
    },
    selectMemory(memory) {
      this.selectedMemory = memory
      this.postcardOpen = true
    },
    onCrowdUpdate(payload) {
      const illustrations = (payload?.memories || []).filter(person => person.imageUrl)
      this.memories = illustrations
      this.sceneCount = illustrations.length
      this.sceneAvatars = illustrations.filter(p => !p.editorial).concat(illustrations.filter(p => p.editorial))
        .slice(0, 6)
        .map(person => person.avatarUrl || person.imageUrl)
      this.memoriesReady = Boolean(illustrations.length || payload?.failed)
    },
    startWriting() {
      this.$nextTick(() => {
        const input = this.$el.querySelector('#national-day-scene')
        input?.scrollIntoView({ behavior: 'smooth', block: 'center' })
        input?.focus({ preventScroll: true })
      })
    },
    usePrompt(text) {
      if (!this.subjectScene.trim() || this.writingPrompts.some(p => p.text === this.subjectScene)) this.subjectScene = text
      this.startWriting()
    },
    onSceneKeydown(e) {
      if (!(e.metaKey || e.ctrlKey) || e.key !== 'Enter') return
      e.preventDefault()
      if (this.generating || !this.subjectScene.trim()) return
      this.shareMoment()
    },
    ensureLogin() {
      if (this.isLogin && localStorage.getItem('token')) return true
      ElMessage.warning(this.$t('nationalDayMoments.pleaseLogin'))
      this.$store.commit('showMask')
      return false
    },
    async prepareCutout(url, skipTransparent = true, loadedImage = null) {
      if (loadedImage) {
        const probe = document.createElement('canvas')
        probe.width = probe.height = 32
        const ctx = probe.getContext('2d')
        ctx.drawImage(loadedImage, 0, 0, 32, 32)
        const pixels = ctx.getImageData(0, 0, 32, 32).data
        let clear = 0
        for (let i = 0; i < 32; i++) {
          for (const index of [i, 992 + i, i * 32, i * 32 + 31]) {
            if (pixels[index * 4 + 3] < 16) clear++
          }
        }
        if (clear >= 96) return url
      }
      const canvas = await matChildhoodCutoutFromUrl(url, CHILDHOOD_MATTING_BG, {
        http: this.$http,
        apiBaseUrl: this.apiBaseUrl,
        loadedImage,
        detectNewYearBackground: true,
        skipTransparent,
      })
      return canvas ? canvasToDataUrl(canvas) : url
    },
    async shareMoment() {
      if (!this.generatedPrompt) {
        ElMessage.warning(this.$t('nationalDayMoments.sceneRequired'))
        return
      }
      if (!this.ensureLogin()) return

      const sceneText = this.subjectScene.trim()
      this.generating = true
      try {
        const responseData = await postCreateCharacter(
          this.$http,
          { prompt: this.generatedPrompt, size: '1024x1024' },
          { apiBaseUrl: this.apiBaseUrl }
        )
        if (responseData.allowed === false) {
          ElMessage({
            message: responseData.message || this.$t('nationalDayMoments.quotaExceeded'),
            type: 'error',
            offset: 200,
          })
          return
        }
        if (!isCreateCharacterResponseOk(responseData) || !responseData.message) {
          const errorMsg = responseData.message?.error || responseData.desc || responseData.error
          ElMessage({
            message: errorMsg || this.$t('nationalDayMoments.generateFailed'),
            type: 'error',
            offset: 200,
          })
          return
        }
        const result = responseData.message
        const sourceUrl = resolveGenerationImageUrl(result, this.apiBaseUrl)
        if (!sourceUrl) throw new Error('no image url')
        const imageUrl = await this.prepareCutout(sourceUrl, false)
        this.showTraditions = false
        await this.$nextTick()

        const previewId = `nd-${Date.now()}`
        const title = buildNationalDayPictureTitle(sceneText)
        const createdAt = new Date().toISOString()
        const previewRecord = {
          _id: previewId,
          title,
          description: sceneText,
          createdAt,
          content: imageUrl,
        }
        this.selectedMemory = {
          id: previewId,
          title,
          note: sceneText,
          imageUrl,
          isSeed: false,
          createdAt,
        }
        this.lastMemory = this.selectedMemory
        await this.$refs.crowdRef?.refreshScenes({
          anchorId: previewId,
          freshRecord: previewRecord,
          freshImageUrl: imageUrl,
        })

        let pictureId = ''
        let storedUrl = imageUrl
        try {
          const response = await uploadPictureElement(this.$http, imageUrl, {
            title,
            type: NATIONAL_DAY_PICTURE_TYPE,
            desc: sceneText,
            is_public: 1,
          })
          const record = extractPictureRecord(response) || {}
          if (!record.description) record.description = sceneText
          pictureId = extractPictureId(record)
          const uploadedUrl = resolvePictureUrl(record)
          const wallUrl = resolvePictureUrl(record, 'wall')
          if (uploadedUrl && !uploadedUrl.startsWith('data:')) storedUrl = uploadedUrl
          if (pictureId) {
            this.selectedMemory = {
              ...this.selectedMemory,
              imageUrl: wallUrl || imageUrl,
              postcardUrl: uploadedUrl,
              id: pictureId,
              createdAt: record.createdAt || createdAt,
            }
            this.lastMemory = this.selectedMemory
            await this.$refs.crowdRef?.refreshScenes({
              anchorId: pictureId,
              replaceId: previewId,
              freshRecord: record,
              freshImageUrl: wallUrl || imageUrl,
            })
          }
        } catch (persistErr) {
          console.warn('[NationalDay] picture persist failed, gallery keeps generated image', persistErr)
        }

        this.subjectScene = ''
        this.savedImageUrl = storedUrl
        this.savedStory = sceneText
        this.locateOverride = pictureId || previewId
        this.savedPictureId = pictureId
        try {
          localStorage.setItem(STORAGE_KEY, storedUrl)
          localStorage.setItem(SHARE_STORY_KEY, sceneText)
          localStorage.setItem(MY_PICTURE_ID_KEY, pictureId)
        } catch {
          // ignore quota
        }
        if (pictureId) ElMessage.success(this.$t('nationalDayMoments.generateSuccess'))
        else ElMessage.warning(this.$t('nationalDayMoments.saveFailed'))
        this.applyWeChatShare()
      } catch (err) {
        console.error('[NationalDay] shareMoment failed', err)
        ElMessage({
          message: err?.message || this.$t('nationalDayMoments.generateFailed'),
          type: 'error',
          offset: 200,
        })
      } finally {
        this.generating = false
      }
    },
    buildSharePayload() {
      const memory = this.activeMemory
      const story = memory?.note || localStorage.getItem(SHARE_STORY_KEY) || ''
      const pictureId = memory?.id || ''
      return {
        title: buildShareTitle(story),
        desc: this.$t('nationalDayMoments.invitationText'),
        link: buildShareLink(pictureId),
        imgUrl: toAbsoluteShareUrl(memory?.imageUrl || ''),
      }
    },
    applyWeChatShare() {
      if (typeof window === 'undefined' || !window.wx) return
      const payload = this.buildSharePayload()
      const apply = () => {
        window.wx.updateAppMessageShareData?.(payload)
        window.wx.updateTimelineShareData?.({
          title: payload.title,
          link: payload.link,
          imgUrl: payload.imgUrl,
        })
      }
      if (this.wxShareReady) apply()
      else window.wx.ready(() => { this.wxShareReady = true; apply() })
    },
    async initWeChatShare() {
      if (typeof window === 'undefined') return
      if (!/MicroMessenger/i.test(window.navigator.userAgent) || !window.wx) return
      try {
        const url = window.location.href.split('#')[0]
        const res = await fetch(`https://api.kidstory.cc/wechat/js-signature?url=${encodeURIComponent(url)}`)
        const data = await res.json()
        const message = data?.message
        if (!message) return
        window.wx.config({
          debug: false,
          appId: message.appId,
          timestamp: message.timestamp,
          nonceStr: message.nonceStr,
          signature: message.signature,
          jsApiList: ['updateAppMessageShareData', 'updateTimelineShareData'],
        })
        window.wx.ready(() => {
          this.wxShareReady = true
          this.applyWeChatShare()
        })
      } catch {
        // ignore
      }
    },
  },
}
</script>

<style scoped>
.moment-page {
  --moment-stage-height: calc(100dvh - 90px);
  --moment-cream: #f8f5ef;
  --moment-panel-bg: #f0eae0;
  --moment-accent: #587784;
  --moment-accent-deep: #425e69;
  --moment-ink: #3e403b;
  --moment-muted: #75766d;
  --moment-line: #d9d5cb;
  width: 100%;
  min-height: var(--moment-stage-height);
  background: var(--moment-cream);
  color: var(--moment-ink);
  font-family: -apple-system, BlinkMacSystemFont, 'Helvetica Neue', 'PingFang SC', sans-serif;
  text-align: left;
}
.moment-split {
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) minmax(360px, 1fr);
  min-height: var(--moment-stage-height);
}
.moment-split__left {
  display: flex;
  min-width: 0;
  height: var(--moment-stage-height);
  padding: clamp(24px, 3vw, 48px) clamp(16px, 2vw, 36px);
  box-sizing: border-box;
}
.moment-split__right {
  display: flex;
  overflow: auto;
  min-width: 0;
  min-height: var(--moment-stage-height);
}
.moment-panel__inner {
  width: 100%;
  max-width: 560px;
  margin: 0 auto;
  padding: 64px clamp(28px, 3.4vw, 64px);
  box-sizing: border-box;
  animation: moment-arrive 700ms cubic-bezier(.22, 1, .36, 1) both;
}
.moment-panel__head { margin-bottom: 36px; }

.moment-panel__title {
  margin: 0 0 18px;
  font-family: 'Songti SC', 'Noto Serif SC', 'STSong', 'SimSun', serif;
  font-size: clamp(30px, 3.1vw, 48px);
  font-weight: 600;
  line-height: 1.35;
  letter-spacing: .025em;
  color: var(--moment-ink);
}
.moment-panel__guide { margin: 0; font-size: 14px; line-height: 1.9; color: var(--moment-muted); }
.moment-form__card { position: relative; width: 100%; }
.moment-form__input {
  display: block;
  width: 100%;
  min-height: 214px;
  padding: 22px;
  border: 1px solid #f0cfc0;
  border-radius: 10px;
  background: #fff;
  box-shadow: 0 4px 16px rgba(81, 78, 75, .025);
  font: inherit;
  font-size: 16px;
  line-height: 1.85;
  color: var(--moment-ink);
  resize: vertical;
  outline: none;
  box-sizing: border-box;
  transition: border-color 220ms ease, box-shadow 220ms ease;
}
.moment-form__input:focus {
  border-color: var(--moment-accent);
  box-shadow: 0 0 0 3px rgba(194, 59, 50, .14), 0 8px 22px rgba(155, 44, 38, .06);
}
.moment-form__input::placeholder { color: #86867d; }
.moment-form__actions { margin-top: 22px; }
.moment-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  min-height: 50px;
  padding: 12px 24px;
  border: 1px solid transparent;
  border-radius: 8px;
  font: inherit;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: background 200ms ease, box-shadow 200ms ease, transform 200ms ease;
}
.moment-btn--primary { background: var(--moment-accent); color: #fff; }
.moment-btn--primary:hover:not(:disabled) {
  background: var(--moment-accent-deep);
  box-shadow: 0 6px 16px rgba(194, 59, 50, .22);
  transform: translateY(-2px);
}
.moment-btn:disabled { background: #f0cfc4; color: #a87870; cursor: not-allowed; }
.moment-btn__arrow { transition: transform 200ms ease; }
.moment-btn:hover:not(:disabled) .moment-btn__arrow { transform: translateX(3px); }
.moment-form__shortcut { margin: 12px 0 0; color: var(--moment-muted); font-size: 12px; text-align: center; line-height: 1.7; }
.moment-form__privacy { margin: 10px 0 0; color: #75766d; font-size: 11px; line-height: 1.6; text-align: center; }
.moment-form__overlay {
  position: absolute;
  inset: -10px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 22px;
  border-radius: 12px;
  background: rgba(255, 246, 239, .96);
  color: var(--moment-accent-deep);
  font-size: 14px;
}
.moment-form__paint-dots { display: flex; gap: 9px; align-items: center; height: 24px; }
.moment-form__paint-dots i { width: 13px; height: 13px; border-radius: 50%; background: #c23b32; animation: moment-paint 1.4s ease-in-out infinite; }
.moment-form__paint-dots i:nth-child(2) { background: #e8b84a; animation-delay: 160ms; }
.moment-form__paint-dots i:nth-child(3) { background: #e07a5f; animation-delay: 320ms; }
.moment-btn__spinner { width: 14px; height: 14px; border: 2px solid #f3c2b8; border-top-color: #fff; border-radius: 50%; animation: moment-spin 900ms linear infinite; }
.moment-panel__stats { display: flex; align-items: center; gap: 12px; margin-top: 36px; padding-top: 22px; border-top: 1px solid var(--moment-line); }
.moment-panel__stats-avatars { display: flex; flex-shrink: 0; }
.moment-panel__stats-avatar { width: 30px; height: 30px; margin-left: -8px; border: 2px solid var(--moment-panel-bg); border-radius: 50%; object-fit: cover; background: var(--moment-cream); }
.moment-panel__stats-avatar:first-child { margin-left: 0; }
.moment-panel__stats-meta { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.moment-panel__stats-live { font-size: 12px; font-weight: 600; color: var(--moment-accent-deep); }
.moment-panel__stats-time { font-size: 11px; line-height: 1.6; color: var(--moment-muted); }
.nd-postcard__pending { margin: 0; padding: 48px 16px; border-radius: 16px; background: #fff8f2; color: #9b2c26; text-align: center; }
.memory-prompts { display: flex; gap: 8px; flex-wrap: wrap; margin: 0 0 18px; }
.memory-prompts button { border: 1px solid #efd0a2; border-radius: 20px; color: #8a4030; background: #fff8ec; padding: 8px 12px; font: inherit; font-size: 12px; cursor: pointer; }
.memory-prompts button:hover { background: #ffe8c2; border-color: #e8b84a; }
.memory-prompts button:disabled { opacity: .5; cursor: wait; }
@keyframes moment-arrive { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: translateY(0); } }
@keyframes moment-paint { 0%, 60%, 100% { transform: translateY(0); } 30% { transform: translateY(-8px); } }
@keyframes moment-spin { to { transform: rotate(360deg); } }

.moment-page { --moment-cream:#fff; --moment-panel-bg:#ffeae6; --moment-ink:#602f22; --moment-accent:#e84438; --moment-accent-deep:#b62c24; --moment-muted:#885649; --moment-line:#f3cabe; }
.moment-split { grid-template-columns: 56% 44%; }
.moment-split__left { justify-content:center; align-items:center; padding:14px; height:auto; }

.moment-split__left {background:#fff3d6;flex-direction:column;gap:12px;}
.traditions {position:relative; width:min(100%,max(480px,calc(100dvh - 155px))); aspect-ratio:1;}
.traditions img {width:100%;display:block;mask-image:radial-gradient(ellipse 73% 73%,black 90%,transparent);}
.traditions button {
  position:absolute; border:none; background:transparent; padding:0;
  cursor:pointer; border-radius:24%; transition:transform .22s;
}
.traditions button:nth-of-type(1) {inset:2% 64% 67% 2%;}
.traditions button:nth-of-type(2) {inset:1% 3% 69% 52%;}
.traditions button:nth-of-type(3) {inset:39% 71% 37% 0;}
.traditions button:nth-of-type(4) {inset:35% 0 46% 71%;}
.traditions button:nth-of-type(5) {inset:70% 63% 2% 6%;}
.traditions button:nth-of-type(6) {inset:60% 3% 2% 55%;clip-path:polygon(36% 0,100% 0,100% 100%,0 100%,0 30%);}
.traditions button:nth-of-type(7) {inset:34% 31% 32% 30%;}
.traditions button::after {
  content:attr(aria-label);background:#fff9ea;color:#a82c21;font-size:15px;
  padding:6px 14px;border-radius:20px;box-shadow:0 3px 12px #83321222;
  opacity:0;display:inline-block;transition:opacity .2s,transform .2s;
}
.traditions button:is(:hover,:focus-visible)::after {opacity:1;transform:scale(1.07);}
.moment-split__right {background:#d94435; border:none; align-items:center; --moment-muted:#fff3d6; --moment-line:#ffdf9755;}

.moment-panel__inner { padding:38px 7%; text-align:center; }

.moment-panel__head { margin-bottom:20px; }
.moment-panel__title { font:900 clamp(30px,3.6vw,51px)/1.24 'Childhood Yozai','STKaiti','KaiTi',serif; letter-spacing:0; color:#ffe6a0; }
.moment-panel__title::after {content:''; display:block; height:40px; margin:0 auto; background:url('~@/assets/spring-plum.webp') center/contain no-repeat; filter:brightness(1.65) saturate(.72);}
.moment-panel__guide { font-size:clamp(17px,1.6vw,23px); font-weight:700; color:#fff8eb; }
.memory-prompts {justify-content:center;gap:10px;}
.memory-prompts button::before {content:'';width:24px;height:24px;background:center/contain no-repeat;mix-blend-mode:multiply;}
.memory-prompts button:nth-child(1)::before {background-image:url('~@/assets/spring-lantern.webp');}
.memory-prompts button:nth-child(2)::before {background-image:url('~@/assets/spring-dumpling.webp');}
.memory-prompts button:nth-child(3)::before {background-image:url('~@/assets/spring-fireworks.webp');}
.memory-prompts button { display:flex;align-items:center;gap:5px;background:#fff9f6; font-size:15px; border:0; padding:8px 13px; }
.moment-form__input { border-radius:18px; min-height:145px; padding:16px; }
.moment-btn { border-radius:32px; font-size:19px; width:84%; }
.moment-btn--primary, .moment-btn:disabled { background:#ffdb72; color:#862615; }
.moment-btn--primary:hover:not(:disabled) {background:#ffea9a;}
.moment-form__input {background:#fffcf3;}
.moment-panel__stats .moment-panel__stats-live {color:#ffebac;}
.moment-panel__stats .moment-panel__stats-time {color:#fff8eb;}
.moment-form__privacy { color:#fff8eb; font-size:13px; }
.moment-panel__stats { justify-content:center; margin-top:20px; text-decoration:none; padding-top:15px; }
.moment-panel__stats-live {font-size:15px;}
.open-card {margin:0 auto 16px; background:white; border:0; border-radius:24px; padding:10px 18px; color:#bd332a; cursor:pointer;}
.login-link { display:block; margin:8px auto 0; padding:6px; background:none; border:0; color:#fff; text-decoration:underline; text-underline-offset:4px; font:inherit; cursor:pointer; }
.locate-story {
  display:flex;align-items:center;gap:6px;margin:12px auto 0;padding:7px 15px;
  border:1px solid #ffdf91;border-radius:20px;background:transparent;color:#fff3c3;
  font:inherit;font-size:14px;cursor:pointer;
}
.locate-story:hover,.locate-story:focus-visible {background:#ffe28c;color:#8b261d;}
.wall-login {padding:26px;text-align:center;}
.wall-login .open-card {background:#ffeae6;margin:12px;}
.wall {display:flex;width:100%;height:var(--moment-stage-height);min-height:440px;scroll-margin-top:60px;}
.wall-toggle {padding:8px 18px;border:1px solid currentColor;border-radius:20px;background:none;color:var(--moment-accent-deep);cursor:pointer;}
@media(max-width:850px) {
 .traditions {width:100%;}
 .moment-split { display:flex; flex-direction:column; }
 .moment-split__right { min-height:auto; order:-1; }
 .moment-panel__inner {padding:28px 20px;}
 .moment-panel__title {font-size:clamp(26px,8vw,40px);margin-bottom:6px;}
 .moment-panel__title::after {height:28px;}
 .moment-form__shortcut {display:none;}
 .memory-prompts button {padding:8px; font-size:14px;}
 .wall {height:auto;min-height:0;max-width:520px;}
 .moment-split__left {padding:18px 10px 24px;gap:6px;overflow-x:clip;}
}
</style>
