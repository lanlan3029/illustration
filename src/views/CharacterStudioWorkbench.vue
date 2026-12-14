<template>
  <div class="cs-workbench">
    <aside class="cs-panel">
      <button type="button" class="cs-back" @click="goDashboard">
        ← {{ $t('characterStudio.backToProjects') }}
      </button>

      <div class="cs-field-head">
        <div class="cs-field-head-row">
          <el-input
            v-model="characterName"
            class="cs-name-input"
            :placeholder="$t('characterStudio.characterName')"
          />
          <router-link
            :to="{ name: 'prompt-fill', query: { return: $route.fullPath } }"
            v-if="createMode === 'text'" class="cs-guide-link"
          >{{ $t('characterStudio.promptGuide') }}</router-link>
        </div>
      </div>

      <div class="cs-modes">
        <button v-for="mode in ['text', 'image', 'upload']" :key="mode" type="button"
          :disabled="busy" :aria-pressed="createMode === mode" @click="switchMode(mode)">
          {{ $t('characterStudio.mode_' + mode) }}
        </button>
      </div>

      <section v-if="createMode !== 'text'" class="cs-section">
        <el-upload :key="createMode" drag :auto-upload="false" :show-file-list="false"
          :disabled="busy" :accept="direct ? 'image/png' : 'image/png,image/jpeg,image/webp'"
          :on-change="onRefUpload">
          <img v-if="inputPreview" :src="inputPreview" class="cs-source" alt="" />
          <strong>{{ $t(direct ? 'characterStudio.pngFile' : 'characterStudio.refFile') }}</strong>
          <div class="cs-field-hint">{{ $t(direct ? 'characterStudio.pngHint' : 'characterStudio.refHint') }}</div>
        </el-upload>
        <el-button v-if="inputPreview" link :disabled="busy" @click="clearReference">
          {{ $t('characterStudio.clearReference') }}
        </el-button>
        <p v-if="direct && opaque" class="cs-field-hint">{{ $t('characterStudio.opaque') }}</p>
        <el-checkbox v-if="!direct" v-model="keepStyle">{{ $t('characterStudio.keepStyle') }}</el-checkbox>
      </section>

      <section class="cs-section">
        <label class="cs-label">{{ $t(createMode === 'image' ? 'characterStudio.target' : 'characterStudio.describeCharacter') }}</label>
        <el-input v-model="description" type="textarea" :rows="createMode === 'text' ? 5 : 3"
          :placeholder="$t('characterStudio.' + (direct ? 'optional' : createMode === 'image' ? 'targetHint' : 'describePlaceholder'))" />
        <template v-if="createMode === 'text'">
          <p class="cs-field-hint">{{ $t('characterStudio.describeHint') }}</p>
          <el-button size="small" @click="inspireMe">{{ $t('characterStudio.inspireMe') }}</el-button>
        </template>
      </section>

      <template v-if="!direct">
        <section class="cs-section">
          <div class="cs-label">{{ $t('characterStudio.aspectRatio') }}</div>
          <div class="cs-ratios" role="group" :aria-label="$t('characterStudio.aspectRatio')">
            <button v-for="opt in aspectOptions" :key="opt.value" type="button"
              :aria-pressed="aspectRatio === opt.value" @click="aspectRatio = opt.value">
              <span aria-hidden="true" :style="{ aspectRatio: opt.value.replace('x', '/') }"></span>
              {{ $t(opt.labelKey) }}
            </button>
          </div>
        </section>
        <section v-if="!preserveStyle" class="cs-section">
          <div class="cs-label">{{ $t('characterStudio.style') }}</div>
          <div class="cs-style-current">
            <button v-if="selectedStyleImage" type="button" class="cs-sample"
              :aria-label="$t('characterStudio.zoomStyle')" @click="previewUrl(selectedStyleImage)">
              <img :src="selectedStyleImage" :alt="selectedStyleLabel" />
              <el-icon><ZoomIn /></el-icon>
            </button>
            <button class="cs-browse" type="button" @click="openStyles">
              <strong>{{ selectedStyleLabel }}</strong>
              <span>{{ $t('characterStudio.browseStyles') }} ›</span>
            </button>
          </div>
        </section>
      </template>

      <el-dialog v-model="styleOpen" append-to-body destroy-on-close width="min(920px, 95vw)"
        top="6vh" :title="$t('characterStudio.pickStyle')" :close-on-press-escape="!previewVisible">
        <el-input v-model="styleQuery" clearable :placeholder="$t('characterStudio.findStyle')"
          :prefix-icon="Search" @input="resetStyles" />
        <div ref="styleGrid" class="cs-style-grid" @scroll="moreStyles">
          <div v-for="s in matchingStyles.slice(0, styleLimit)" :key="s.key" class="cs-tile">
            <button type="button" class="cs-choose" :aria-pressed="artStyleKey === s.key"
              @click="artStyleKey = s.key; styleOpen = false">
              <img v-if="s.image" :src="s.image" loading="lazy" decoding="async" alt="" />
              <span>{{ artStyleKey === s.key ? '✓ ' : '' }}{{ s.artStyle }}</span>
            </button>
            <button v-if="s.image" class="cs-zoom" type="button"
              :aria-label="$t('characterStudio.zoomStyle') + ' ' + s.artStyle" @click="previewUrl(s.image)">
              <el-icon><ZoomIn /></el-icon>
            </button>
          </div>
          <p v-if="!matchingStyles.length">{{ $t('characterStudio.noStyles') }}</p>
        </div>
      </el-dialog>

      <div v-if="direct" class="cs-panel-footer">
        <el-button type="primary" class="cs-generate-btn" :loading="viewCollecting.front"
          :disabled="busy || !inputPreview" @click="collectView('front')">{{ $t('characterStudio.savePng') }}</el-button>
      </div>
      <div v-else class="cs-panel-footer">
        <el-button
          type="primary"
          class="cs-generate-btn"
          :loading="viewGenerating.front"
          :disabled="busy || needsReference"
          @click="generateView('front')"
        >
          {{ viewGenerating.front ? $t('characterStudio.generating') : $t('characterStudio.generateFront') }}
        </el-button>
        <p class="cs-points-hint">{{ $t('createCharacter.pointsHint') }}</p>
      </div>
    </aside>

    <main class="cs-gallery">
      <header class="cs-gallery-header">
        <div>
          <h2 class="cs-gallery-title">{{ $t('characterStudio.generations') }}</h2>
          <p class="cs-gallery-sub">{{ $t('characterStudio.workflowSubtitle') }}</p>
        </div>
        <div class="cs-progress" role="list">
          <div
            v-for="viewKey in viewKeys"
            :key="'progress-' + viewKey"
            class="cs-progress-item"
            :class="viewProgressClass(viewKey)"
            role="listitem"
          >
            <span class="cs-progress-dot" />
            <span class="cs-progress-label">{{ viewLabel(viewKey) }}</span>
          </div>
        </div>
      </header>

      <div class="cs-views-layout">
        <!-- 正面：主卡片 -->
        <article
          class="cs-view-card cs-view-card--hero"
          :class="{ 'is-collected': views.front.collected }"
        >
          <div class="cs-view-head">
            <span class="cs-view-label">{{ $t('characterStudio.viewFront') }}</span>
            <span v-if="views.front.collected" class="cs-view-badge">{{ $t('characterStudio.collected') }}</span>
            <span v-else-if="views.front.preview" class="cs-view-badge cs-view-badge--pending">{{ $t('characterStudio.pendingCollect') }}</span>
          </div>

          <div class="cs-view-stage">
            <div v-if="isViewGenerating('front')" class="cs-view-loading">
              <el-icon class="is-loading cs-view-loading-icon"><Loading /></el-icon>
              <p>{{ $t('characterStudio.generatingWait') }}</p>
            </div>
            <img
              v-else-if="views.front.preview"
              :src="views.front.preview"
              alt="front"
              class="cs-view-img"
              @click="previewUrl(views.front.preview)"
            />
            <div v-else class="cs-view-empty">
              <span class="cs-view-empty-icon">👤</span>
              <p>{{ $t(createMode === 'text' ? 'characterStudio.noGenerations' : direct ? 'characterStudio.pngFile' : 'characterStudio.refFile') }}</p>
            </div>
          </div>

          <div v-if="views.front.preview && !isViewGenerating('front')" class="cs-view-actions">
            <el-button
              v-if="!views.front.collected && !direct"
              type="primary"
              size="default"
              :loading="viewCollecting.front"
              @click="collectView('front')"
            >
              {{ $t('characterStudio.collectCharacter') }}
            </el-button>
            <template v-else-if="views.front.collected">
              <el-button size="small" @click="downloadImage(views.front.preview)">{{ $t('characterStudio.download') }}</el-button>
              <el-button size="small" @click="openEditorPro(views.front.preview)">{{ $t('characterStudio.editInEditor') }}</el-button>
              <el-button size="small" type="primary" plain @click="goGroupImages(views.front.preview)">{{ $t('characterStudio.createGroup') }}</el-button>
            </template>
            <el-button
              v-if="!views.front.collected && !direct"
              size="small"
              link
              :disabled="busy || needsReference"
              @click="generateView('front')"
            >
              {{ $t('characterStudio.regenerate') }}
            </el-button>
          </div>
        </article>

        <!-- 侧面 / 背面 -->
        <div class="cs-extra-grid" :class="{ 'is-unlocked': views.front.collected }">
          <article
            v-for="viewKey in extraViewKeys"
            :key="viewKey"
            class="cs-view-card cs-view-card--extra"
            :class="{
              'is-collected': views[viewKey].collected,
              'is-locked': !views.front.collected,
            }"
          >
            <div class="cs-view-head">
              <span class="cs-view-label">{{ viewLabel(viewKey) }}</span>
              <span v-if="views[viewKey].collected" class="cs-view-badge">{{ $t('characterStudio.collected') }}</span>
            </div>

            <template v-if="views.front.collected">
              <el-input
                v-model="views[viewKey].prompt"
                type="textarea"
                :rows="2"
                :placeholder="$t('characterStudio.viewPromptPlaceholder')"
                class="cs-view-prompt"
                :disabled="isViewGenerating(viewKey)"
              />

              <div class="cs-view-stage cs-view-stage--compact">
                <div v-if="isViewGenerating(viewKey)" class="cs-view-loading">
                  <el-icon class="is-loading cs-view-loading-icon"><Loading /></el-icon>
                  <p>{{ generatingLabel(viewKey) }}</p>
                </div>
                <img
                  v-else-if="views[viewKey].preview"
                  :src="views[viewKey].preview"
                  :alt="viewKey"
                  class="cs-view-img"
                  @click="previewUrl(views[viewKey].preview)"
                />
                <div v-else class="cs-view-empty cs-view-empty--compact">
                  <p>{{ $t('characterStudio.extraViewEmpty') }}</p>
                </div>
              </div>

              <div class="cs-view-actions">
                <el-upload accept="image/png" :disabled="busy" :auto-upload="false" :show-file-list="false"
                  :on-change="file => onRefUpload(file, viewKey)">
                  <el-button size="small" :disabled="busy">{{ $t('characterStudio.uploadView') }}</el-button>
                </el-upload>
                <el-button :disabled="busy"
                  size="small"
                  :loading="isViewGenerating(viewKey)"
                  @click="generateView(viewKey)"
                >
                  {{ generateLabel(viewKey) }}
                </el-button>
                <el-button
                  v-if="views[viewKey].preview && !views[viewKey].collected"
                  type="primary"
                  size="small"
                  :loading="viewCollecting[viewKey]"
                  @click="collectView(viewKey)"
                >
                  {{ $t('characterStudio.collectCharacter') }}
                </el-button>
              </div>
            </template>

            <div v-else class="cs-view-locked">
              <img
                class="cs-view-locked-icon"
                src="@/assets/icons/lock.svg"
                alt=""
                aria-hidden="true"
              />
              <p>{{ $t('characterStudio.viewLocked') }}</p>
            </div>
          </article>
        </div>
      </div>

      <el-image-viewer
        v-if="previewVisible"
        :url-list="[previewTarget]"
        teleported
        @close="previewVisible = false"
      />
    </main>
  </div>
</template>

<script>
import { useIllustrationStyles } from '@/composables/useIllustrationStyles';
import { ElMessage } from 'element-plus';
import { Loading, Search, ZoomIn } from '@element-plus/icons-vue';
import { ElImageViewer } from 'element-plus';
import 'element-plus/es/components/image-viewer/style/css';
import { generateCharacterImage, saveCharacterView } from '@/utils/characterStudioApi';
import { setEditorproPendingImage } from '@/utils/editorproPendingImage';
import { setCreateGroupImagesReference } from '@/utils/createGroupImagesHandoff';
import { navigateTo } from '@/utils/navigate';
import {
  ASPECT_RATIO_OPTIONS,
  DEFAULT_VIEW_PROMPTS,
  buildCharacterStudioPrompt,
  buildViewPrompt,
  resolveStyleInfo,
  getImageUrl,
  INSPIRE_PROMPTS,
} from '@/utils/characterStudioPrompt';
import { takePromptFillPending } from '@/utils/promptFillHandoff';
import { clearLegacyCharacterDrafts } from '@/utils/legacyCharacterStorage';
function emptyViewState(prompt = '') {
  return { preview: '', collected: false, prompt };
}

export default {
  name: 'CharacterStudioWorkbench',
  components: { Loading, ZoomIn, ElImageViewer },
  props: {
    characterId: { type: String, default: 'new' },
  },
  setup() {
    const { styles } = useIllustrationStyles();
    return { styles, Search, aspectOptions: ASPECT_RATIO_OPTIONS };
  },
  data() {
    return {
      characterName: '',
      description: '',
      styleOpen: false,
      styleQuery: '',
      styleLimit: 32,
      artStyleKey: 'healingWatercolor',
      aspectRatio: '1024x1024',
      referenceBase64: '',
      createMode: 'text',
      keepStyle: true,
      reading: false,
      opaque: false,
      drafts: {},
      savedFront: null,
      savedCharacterId: '',
      views: {
        front: emptyViewState(''),
        side: emptyViewState(DEFAULT_VIEW_PROMPTS.side),
        back: emptyViewState(DEFAULT_VIEW_PROMPTS.back),
      },
      viewGenerating: { front: false, side: false, back: false },
      viewCollecting: { front: false, side: false, back: false },
      generateSeq: { front: 0, side: 0, back: 0 },
      collectSeq: { front: 0, side: 0, back: 0 },
      previewVisible: false,
      previewTarget: '',
      apiBaseUrl: process.env.VUE_APP_API_BASE_URL || '',
    };
  },
  computed: {
    direct() { return this.createMode === 'upload'; },
    preserveStyle() { return this.direct || (this.createMode === 'image' && this.keepStyle); },
    needsReference() { return this.createMode === 'image' && !this.referenceBase64; },
    inputPreview() {
      return this.direct ? (this.views.front.collected ? '' : this.views.front.preview) : this.referenceBase64;
    },
    busy() {
      return this.reading || this.isAnyViewGenerating || this.viewKeys.some(k => this.viewCollecting[k]);
    },
    storageKey() {
      const id = this.characterId || this.$route.params.characterId || 'new';
      return `character_studio_${id}`;
    },
    matchingStyles() {
      const query = this.styleQuery.trim().toLowerCase();
      const items = this.styles.filter(s => [s.artStyle, s.key].join(' ').toLowerCase().includes(query));
      const index = items.findIndex(s => s.key === this.artStyleKey);
      if (index > 0) items.unshift(...items.splice(index, 1));
      return items;
    },
    selectedStyleLabel() {
      const s = this.styles.find((x) => x.key === this.artStyleKey);
      return s?.artStyle || this.$t('characterStudio.pickStyle');
    },
    selectedStyleImage() {
      const s = this.styles.find((x) => x.key === this.artStyleKey);
      return s?.image || null;
    },
    viewKeys() {
      return ['front', 'side', 'back'];
    },
    extraViewKeys() {
      return ['side', 'back'];
    },
    isAnyViewGenerating() {
      return this.viewKeys.some((k) => this.viewGenerating[k]);
    },
  },
  mounted() {
    clearLegacyCharacterDrafts();
    this.loadSession();
    this.applyPendingPrompt();
    if (this.characterId && this.characterId !== 'new') {
      this.loadCharacter(this.characterId);
    }
  },
  watch: {
    '$route.params.characterId'(id, previous) {
      if (id === 'new' && previous && previous !== 'new') {
        Object.assign(this, this.$options.data());
        this.applyPendingPrompt();
      } else if (id && id !== 'new') {
        this.loadCharacter(id);
        this.$nextTick(() => this.saveSession());
      }
    },
  },
  methods: {
    applyPendingPrompt() {
      const pending = takePromptFillPending();
      if (pending) {
        this.description = pending;
        this.saveSession();
      }
    },
    goDashboard() {
      this.$router.push({ name: 'character-studio' });
    },
    viewLabel(viewKey) {
      const key = `characterStudio.view${viewKey.charAt(0).toUpperCase()}${viewKey.slice(1)}`;
      return this.$t(key);
    },
    generateLabel(viewKey) {
      const key = `characterStudio.generate${viewKey.charAt(0).toUpperCase()}${viewKey.slice(1)}`;
      return this.$t(key);
    },
    generatingLabel(viewKey) {
      return this.$t('characterStudio.generatingView', { view: this.viewLabel(viewKey) });
    },
    isViewGenerating(viewKey) {
      return Boolean(this.viewGenerating[viewKey]);
    },
    isGenerateStale(viewKey, seq) {
      return this.generateSeq[viewKey] !== seq;
    },
    isCollectStale(viewKey, seq) {
      return this.collectSeq[viewKey] !== seq;
    },
    finishViewGenerating(viewKey, seq) {
      if (this.generateSeq[viewKey] === seq) {
        this.viewGenerating[viewKey] = false;
      }
    },
    finishViewCollecting(viewKey, seq) {
      if (this.collectSeq[viewKey] === seq) {
        this.viewCollecting[viewKey] = false;
      }
    },
    viewProgressClass(viewKey) {
      if (this.views[viewKey]?.collected) return 'is-done';
      if (this.viewGenerating[viewKey]) return 'is-active';
      if (viewKey === 'front' && this.views.front.preview) return 'is-active';
      if (viewKey !== 'front' && this.views.front.collected) {
        if (this.views[viewKey]?.preview) return 'is-active';
        return 'is-ready';
      }
      return '';
    },
    loadSession() {
      try {
        const raw = sessionStorage.getItem(this.storageKey);
        if (!raw) return;
        const data = JSON.parse(raw);
        if (['image', 'upload'].includes(data.createMode)) this.createMode = data.createMode;
        if (data.characterName) this.characterName = data.characterName;
        if (data.description) this.description = data.description;
        if (data.artStyleKey) this.artStyleKey = data.artStyleKey;
        if (data.aspectRatio) this.aspectRatio = data.aspectRatio;
        if (data.savedCharacterId) this.savedCharacterId = data.savedCharacterId;
        if (data.views) {
          ['front', 'side', 'back'].forEach((key) => {
            if (data.views[key]) {
              this.views[key] = { ...this.views[key], ...data.views[key] };
            }
          });
        }
      } catch {
        /* ignore */
      }
    },
    saveSession() {
      try {
        sessionStorage.setItem(this.storageKey, JSON.stringify({
          characterName: this.characterName,
          description: this.description,
          artStyleKey: this.artStyleKey,
          aspectRatio: this.aspectRatio,
          savedCharacterId: this.savedCharacterId,
          createMode: this.createMode,
          views: Object.fromEntries(Object.entries(this.views).filter(([, item]) => !item.preview.startsWith('data:'))),
        }));
      } catch {
        // Storage limits must not turn a successful save into a failure.
      }
    },
    async loadCharacter(id) {
      this.reading = true;
      try {
        const token = localStorage.getItem('token') || '';
        const apiUrl = this.apiBaseUrl ? `${this.apiBaseUrl}/character/${id}` : `/character/${id}`;
        const res = await this.$http.get(apiUrl, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const char = res?.data?.data || res?.data?.message || res?.data;
        if (!char || this.characterId !== id) return;
        this.savedCharacterId = String(char.id || char._id || '');
        this.characterName = char.character_name || char.name || '';
        if (!this.description && char.description) this.description = char.description;

        const frontUrl = getImageUrl(char.image_url || char.character_image_url);
        if (frontUrl) {
          this.savedFront = { ...this.views.front, preview: frontUrl, collected: true };
          this.views.front = this.savedFront;
        }
        const sideUrl = getImageUrl(char.view_side_url);
        if (sideUrl) {
          this.views.side = { ...this.views.side, preview: sideUrl, collected: true };
        }
        const backUrl = getImageUrl(char.view_back_url);
        if (backUrl) {
          this.views.back = { ...this.views.back, preview: backUrl, collected: true };
        }
        this.saveSession();
      } catch (e) {
        console.warn('load character failed', e);
      } finally {
        this.reading = false;
      }
    },
    switchMode(mode) {
      if (this.busy || mode === this.createMode) return;
      this.drafts[this.createMode] = {
        description: this.description, aspectRatio: this.aspectRatio,
        front: this.views.front.collected ? null : this.views.front,
        opaque: this.opaque,
      };
      const draft = this.drafts[mode];
      this.createMode = mode;
      this.description = draft?.description || '';
      this.aspectRatio = draft?.aspectRatio || (mode === 'text' ? '1024x1024' : '960x1280');
      this.opaque = Boolean(draft?.opaque);
      this.views.front = draft?.front || this.savedFront || emptyViewState();
    },
    async onRefUpload(uploadFile, key) {
      if (this.busy) return;
      const view = ['side', 'back'].includes(key) ? key : 'front';
      const reference = view === 'front' && !this.direct;
      const file = uploadFile.raw;
      this.reading = true;
      try {
        if (!file || file.size > 10 * 1024 * 1024) throw new Error();
        const url = await this.fileToBase64(file);
        const png = url.startsWith('data:image/png;base64,iVBORw0KGgo');
        if (!png && !(reference && /^data:image\/(jpeg|webp);base64,/.test(url))) throw new Error();
        const img = new Image();
        img.src = url;
        await img.decode();
        if (reference) {
          this.referenceBase64 = url;
          this.views.front = this.savedFront || emptyViewState();
        } else {
          if (view === 'front') {
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = 128;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, 128, 128);
            const pixels = ctx.getImageData(0, 0, 128, 128).data;
            this.opaque = !pixels.some((value, i) => i % 4 === 3 && value < 255);
          }
          this.views[view] = { ...this.views[view], preview: url, collected: false };
        }
      } catch {
        ElMessage.error(this.$t('characterStudio.invalidFile'));
      } finally {
        this.reading = false;
      }
    },
    inspireMe() {
      this.description = INSPIRE_PROMPTS[Math.floor(Math.random() * INSPIRE_PROMPTS.length)];
      ElMessage.success(this.$t('characterStudio.inspireApplied'));
    },
    clearReference() {
      if (!this.direct) this.referenceBase64 = '';
      this.opaque = false;
      this.views.front = this.savedFront || emptyViewState();
    },
    fileToBase64(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    },
    buildPromptForView(viewKey) {
      const styleInfo = this.preserveStyle || viewKey !== 'front' ? '' : resolveStyleInfo(this.styles, this.artStyleKey);
      if (viewKey === 'front') {
        if (this.createMode === 'image') {
          return [
            '从附图中仅提取并重绘一个角色：' + (this.description.trim() || '画面中的主角'),
            '保留原角色五官、比例、体型、服饰、配色和标志性细节，合理补全遮挡部分。',
            '正面直立，直视前方，表情自然，双臂放松下垂，双手空置。非人形动物保持自然站姿。',
            '全身居中，头顶到脚底完整留白，纯白背景，移除其他角色、道具、文字、场景和投影。',
            styleInfo ? 'STYLE: ' + styleInfo : '严格保留附图原有画风、笔触、纹理、材质和线条。',
          ].join('\n');
        }
        return buildCharacterStudioPrompt({
          description: (this.description || '').trim(),
          styleInfo,
          withReferenceImage: false,
          referenceFrontSheet: true,
        });
      }
      return buildViewPrompt({
        view: viewKey,
        customPrompt: this.views[viewKey].prompt,
        styleInfo,
      });
    },
    async generateView(viewKey) {
      if (this.busy || (viewKey === 'front' && (this.direct || this.needsReference))) return;
      if (viewKey === 'front') {
        const desc = (this.description || '').trim();
        if (!desc && this.createMode === 'text') {
          ElMessage.warning(this.$t('characterStudio.needDescriptionOrRef'));
          return;
        }
      } else if (!this.views.front.collected) {
        ElMessage.warning(this.$t('characterStudio.collectFrontFirst'));
        return;
      }

      const seq = ++this.generateSeq[viewKey];
      this.viewGenerating[viewKey] = true;
      try {
        const { imageUrl, result } = await generateCharacterImage(this.$http, {
          apiBaseUrl: this.apiBaseUrl,
          prompt: this.buildPromptForView(viewKey),
          size: this.aspectRatio,
          referenceImage: viewKey === 'front' && this.createMode === 'image' ? this.referenceBase64 : '',
          characterIds: viewKey !== 'front' ? [this.savedCharacterId] : [],
        });

        if (this.isGenerateStale(viewKey, seq)) return;

        if (result.points !== undefined && this.$store?.state) {
          this.$store.commit('setUserInfo', {
            ...(this.$store.state.userInfo || {}),
            points: result.points,
          });
        }

        this.views[viewKey] = { ...this.views[viewKey], preview: imageUrl, collected: false };
        this.saveSession();
        ElMessage.success(this.$t('characterStudio.generateSuccess'));
      } catch (e) {
        if (this.isGenerateStale(viewKey, seq)) return;
        ElMessage.error(e.message || this.$t('characterStudio.generateFailed'));
      } finally {
        this.finishViewGenerating(viewKey, seq);
      }
    },
    async collectView(viewKey) {
      if (this.busy) return;
      const preview = this.views[viewKey]?.preview;
      if (!preview) {
        ElMessage.warning(this.$t('characterStudio.noImageToCollect'));
        return;
      }

      const seq = ++this.collectSeq[viewKey];
      this.viewCollecting[viewKey] = true;
      try {
        const name = (this.characterName || '').trim() || this.$t('characterStudio.unnamed');
        const saved = await saveCharacterView(this.$http, {
          apiBaseUrl: this.apiBaseUrl,
          characterId: this.savedCharacterId,
          viewType: viewKey,
          imageUrl: preview,
          isPublic: this.createMode === 'text',
          characterName: name,
          description: (this.description || '').trim(),
        });

        if (this.isCollectStale(viewKey, seq)) return;

        if (!saved?.id) {
          ElMessage.error(this.$t('characterStudio.pleaseLogin'));
          return;
        }

        this.savedCharacterId = saved.id;
        this.views[viewKey].collected = true;
        if (viewKey === 'front') {
          this.savedFront = this.views.front;
          this.drafts = {};
          if (this.characterId === 'new') sessionStorage.removeItem(this.storageKey);
        }

        if (this.characterId === 'new' && viewKey === 'front') {
          await this.$router.replace({
            name: 'character-studio-workbench',
            params: { characterId: saved.id },
          });
          await this.$nextTick();
        }

        this.saveSession();
        ElMessage.success(this.$t('characterStudio.collectSuccess'));
      } catch (e) {
        if (this.isCollectStale(viewKey, seq)) return;
        ElMessage.error(e.message || this.$t('characterStudio.collectFailed'));
      } finally {
        this.finishViewCollecting(viewKey, seq);
      }
    },
    openStyles() {
      this.styleQuery = '';
      this.resetStyles();
      this.styleOpen = true;
    },
    resetStyles() {
      this.styleLimit = 32;
      if (this.$refs.styleGrid) this.$refs.styleGrid.scrollTop = 0;
    },
    moreStyles({ target }) {
      if (target.scrollHeight - target.scrollTop - target.clientHeight < 320) {
        this.styleLimit = Math.min(this.matchingStyles.length, this.styleLimit + 32);
      }
    },
    previewUrl(url) {
      this.previewTarget = url;
      this.previewVisible = true;
    },
    openEditorPro(url) {
      if (!url) return;
      const imageUrl = url.startsWith('data:') || url.startsWith('blob:') || url.startsWith('http')
        ? url
        : getImageUrl(url);
      setEditorproPendingImage(imageUrl, { title: this.characterName || '' });
      navigateTo(this.$router, { name: 'editorpro' }, '/editorpro');
    },
    goGroupImages(url) {
      if (!url) return;
      const imageUrl = url.startsWith('data:') || url.startsWith('blob:') || url.startsWith('http')
        ? url
        : getImageUrl(url);
      setCreateGroupImagesReference(imageUrl, {
        characterId: this.savedCharacterId || undefined,
        characterName: (this.characterName || '').trim() || undefined,
      });
      navigateTo(this.$router, { name: 'create-group-images' }, '/creation-studio/character/groups');
    },
    async downloadImage(url) {
      if (!url) return;
      try {
        if (url.startsWith('data:')) {
          const link = document.createElement('a');
          link.href = url;
          link.download = `character_${Date.now()}.png`;
          link.click();
        } else {
          const fetchUrl = url.startsWith('http') ? url : getImageUrl(url);
          const res = await fetch(fetchUrl);
          const blob = await res.blob();
          const blobUrl = window.URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = blobUrl;
          link.download = `character_${Date.now()}.jpg`;
          link.click();
          window.URL.revokeObjectURL(blobUrl);
        }
        ElMessage.success(this.$t('characterStudio.downloadSuccess'));
      } catch {
        ElMessage.error(this.$t('characterStudio.downloadFailed'));
      }
    },
  },
};
</script>

<style scoped>
.cs-workbench {
  display: flex;
  min-height: 0;
  height: calc(100dvh - var(--ks-header-height, 76px) - 40px);
  background: #f5f6f8;
}

.cs-modes {
  display: flex;
  padding: 4px;
  background: #f1eafa;
  border-radius: 12px;
  margin: 14px 0;
}
.cs-modes button {
  flex: 1;
  border: 0;
  border-radius: 9px;
  padding: 9px 2px;
  background: transparent;
  color: #604974;
  cursor: pointer;
  font-weight: 600;
}
.cs-modes button[aria-pressed="true"] { background: #7938ed; color: white; }
.cs-source { display: block; width: 100%; height: 132px; object-fit: contain; margin-bottom: 8px; }
.cs-section :deep(.el-upload-dragger) { padding: 18px 10px; border-color: #b89be8; }
.cs-panel {
  width: 380px;
  flex-shrink: 0;
  background: #fff;
  border-right: 1px solid #ececf0;
  padding: 20px 18px 16px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}

.cs-panel-footer {
  margin-top: auto;
  padding-top: 16px;
  position: sticky;
  bottom: 0;
  background: linear-gradient(to top, #fff 80%, rgba(255, 255, 255, 0));
}

.cs-back {
  border: none;
  background: none;
  color: #606266;
  font-size: 13px;
  cursor: pointer;
  padding: 0;
  margin-bottom: 16px;
}

.cs-back:hover {
  color: #8167a9;
}

.cs-field-head {
  margin-bottom: 16px;
}

.cs-field-head-row {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.cs-guide-link {
  font-size: 12px;
  color: #8167a9;
  text-decoration: none;
}

.cs-guide-link:hover {
  text-decoration: underline;
}

.cs-prompt-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 8px;
}

.cs-prompt-toolbar-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.cs-name-input :deep(.el-input__inner) {
  font-weight: 600;
  font-size: 16px;
}

.cs-section {
  margin-bottom: 16px;
}

.cs-label {
  display: block;
  font-size: 13px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 8px;
}

.cs-field-hint {
  margin: 6px 0 0;
  font-size: 12px;
  color: #909399;
  line-height: 1.45;
}

.cs-ratios, .cs-style-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}
.cs-ratios button, .cs-choose, .cs-style-current {
  background: white;
  border: 1px solid #d9cabc;
  border-radius: 12px;
  color: #382c27;
}
.cs-ratios button, .cs-choose, .cs-style-current button, .cs-zoom { cursor: pointer; }
.cs-ratios button {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 64px;
  padding: 6px 2px;
  font-size: 12px;
  font-weight: 600;
}
.cs-ratios button span {
  height: 18px;
  box-sizing: border-box;
  border: 1.8px solid currentColor;
  border-radius: 3px;
}
.cs-ratios button:hover, .cs-choose:hover, .cs-style-current:hover { border-color: #965df1; }
.cs-ratios [aria-pressed="true"], .cs-choose[aria-pressed="true"] {
  background: #f4eeff;
  color: #6926cc;
  border-color: #7938ed;
  box-shadow: inset 0 0 0 1px #7938ed;
}
.cs-style-current { display: flex; padding: 7px; gap: 12px; }
.cs-sample, .cs-browse { border: none; background: transparent; padding: 0; }
.cs-sample { position: relative; flex: 0 0 84px; }
.cs-sample img, .cs-choose img {
  display: block;
  width: 100%;
  aspect-ratio: 1;
  object-fit: contain;
  border-radius: 8px;
  background: white;
}
.cs-browse { text-align: left; flex: 1; font-size: 15px; overflow-wrap: anywhere; }
.cs-browse span { display: block; margin-top: 7px; font-size: 13px; color: #6926cc; }
.cs-style-grid {
  margin-top: 14px;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  max-height: 62dvh;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 2px 6px 4px 2px;
}
.cs-style-grid p { grid-column: 1 / -1; text-align: center; }
.cs-tile { position: relative; }
.cs-choose { width: 100%; height: 100%; padding: 6px; font-weight: 600; }
.cs-choose span { display: block; padding: 9px 2px 4px; overflow-wrap: anywhere; }
.cs-zoom, .cs-sample .el-icon {
  position: absolute;
  right: 10px;
  top: 10px;
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border: 1px solid #e6dfea;
  border-radius: 50%;
  background: #fffffff2;
  color: #602ab4;
  font-size: 19px;
  box-shadow: 0 2px 6px #382c2715;
}
.cs-sample .el-icon { inset: auto 0 0 auto; width: 26px; height: 26px; font-size: 15px; }
@media (max-width: 670px) {
  .cs-style-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
}

.cs-generate-btn {
  width: 100%;
  height: 44px;
  margin-top: 8px;
  font-size: 15px;
  font-weight: 600;
  --el-button-bg-color: #8167a9;
  --el-button-border-color: #8167a9;
  --el-button-hover-bg-color: #6d5694;
  --el-button-hover-border-color: #6d5694;
}

.cs-points-hint {
  text-align: center;
  font-size: 12px;
  color: #909399;
  margin: 8px 0 0;
}

.cs-gallery {
  flex: 1;
  padding: 24px 28px 32px;
  overflow-y: auto;
  background: #f5f6f8;
}

.cs-gallery-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
}

.cs-gallery-title {
  margin: 0 0 4px;
  font-size: 20px;
  font-weight: 700;
  color: #1f1f1f;
}

.cs-gallery-sub {
  margin: 0;
  font-size: 13px;
  color: #909399;
  line-height: 1.45;
}

.cs-progress {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  background: #fff;
  border-radius: 999px;
  box-shadow: 0 1px 6px rgba(0, 0, 0, 0.06);
}

.cs-progress-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 0 8px;
  color: #c0c4cc;
  font-size: 12px;
}

.cs-progress-item:not(:last-child)::after {
  content: '›';
  margin-left: 6px;
  color: #dcdfe6;
  font-size: 14px;
}

.cs-progress-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #dcdfe6;
  flex-shrink: 0;
}

.cs-progress-item.is-active {
  color: #8167a9;
  font-weight: 600;
}

.cs-progress-item.is-active .cs-progress-dot {
  background: #8167a9;
  box-shadow: 0 0 0 3px rgba(129, 103, 169, 0.2);
}

.cs-progress-item.is-ready {
  color: #606266;
}

.cs-progress-item.is-ready .cs-progress-dot {
  background: #b8a8d4;
}

.cs-progress-item.is-done {
  color: #529b2e;
}

.cs-progress-item.is-done .cs-progress-dot {
  background: #67c23a;
}

.cs-views-layout {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.cs-view-card {
  background: #fff;
  border-radius: 14px;
  padding: 16px 18px 18px;
  box-shadow: 0 2px 14px rgba(15, 23, 42, 0.06);
  border: 1px solid #eef0f4;
}

.cs-view-card.is-collected {
  border-color: #b3e19d;
}

.cs-view-card--hero {
  max-width: 520px;
}

.cs-view-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.cs-view-label {
  font-size: 15px;
  font-weight: 700;
  color: #303133;
}

.cs-view-badge {
  font-size: 11px;
  font-weight: 600;
  color: #529b2e;
  background: #f0f9eb;
  padding: 3px 10px;
  border-radius: 999px;
}

.cs-view-badge--pending {
  color: #b88230;
  background: #fdf6ec;
}

.cs-view-stage {
  position: relative;
  width: 100%;
  aspect-ratio: 1;
  max-height: 420px;
  border-radius: 12px;
  overflow: hidden;
  background: repeating-conic-gradient(#ececef 0% 25%, #fafafa 0% 50%) 50% / 18px 18px;
  border: 1px dashed #e4e7ed;
}

.cs-view-stage--compact {
  max-height: 220px;
  aspect-ratio: 1;
}

.cs-view-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  cursor: pointer;
  display: block;
}

.cs-view-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  gap: 10px;
  color: #606266;
  font-size: 13px;
  background: rgba(255, 255, 255, 0.72);
}

.cs-view-loading-icon {
  font-size: 28px;
  color: #8167a9;
}

.cs-view-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 24px;
  text-align: center;
  color: #909399;
  font-size: 13px;
  line-height: 1.5;
}

.cs-view-empty--compact {
  padding: 16px;
  font-size: 12px;
}

.cs-view-empty-icon {
  font-size: 36px;
  opacity: 0.35;
  margin-bottom: 8px;
}

.cs-view-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 14px;
}

.cs-view-prompt {
  margin-bottom: 10px;
}

.cs-extra-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  opacity: 0.55;
  filter: grayscale(0.15);
  transition: opacity 0.25s ease, filter 0.25s ease;
}

.cs-extra-grid.is-unlocked {
  opacity: 1;
  filter: none;
}

.cs-view-card--extra.is-locked {
  min-height: 160px;
}

.cs-view-locked {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 120px;
  padding: 20px;
  text-align: center;
  color: #909399;
  font-size: 13px;
  background: #fafbfc;
  border-radius: 10px;
  border: 1px dashed #e4e7ed;
}

.cs-view-locked-icon {
  width: 28px;
  height: 28px;
  margin-bottom: 8px;
  opacity: 0.45;
  filter: brightness(0) saturate(100%) invert(62%) sepia(6%) saturate(400%) hue-rotate(182deg);
}

@media (max-width: 1100px) {
  .cs-extra-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 900px) {
  .cs-workbench {
    height: auto;
    flex-direction: column;
  }

  .cs-panel {
    width: 100%;
    border-right: none;
    border-bottom: 1px solid #ececf0;
  }

  .cs-view-card--hero {
    max-width: none;
  }

  .cs-gallery-header {
    flex-direction: column;
  }

  .cs-progress {
    width: 100%;
    justify-content: center;
    flex-wrap: wrap;
  }
}
</style>
