<template>
  <div class="style-upload-page">
    <header class="page-header">
      <h1>{{ $t('uploadStylePrompt.title') }}</h1>
      <p class="page-desc">{{ $t('uploadStylePrompt.subtitle') }}</p>
    </header>

    <el-card class="main-card" shadow="never">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="108px" class="style-form">
        <el-form-item :label="$t('uploadStylePrompt.styleImage')" prop="imageFile">
          <div class="upload-zone">
            <el-upload
              drag
              action="#"
              :auto-upload="false"
              :show-file-list="false"
              accept="image/jpeg,image/png,image/webp,image/gif"
              :on-change="handleFileChange"
            >
              <el-icon class="upload-icon"><UploadFilled /></el-icon>
              <div class="upload-text">{{ $t('uploadStylePrompt.dropHint') }}</div>
              <template #tip>
                <div class="upload-tip">{{ $t('uploadStylePrompt.formatHint') }}</div>
              </template>
            </el-upload>

            <div v-if="processing" class="preview-panel preview-loading">
              <el-icon class="is-loading"><Loading /></el-icon>
              <span>{{ $t('uploadStylePrompt.processing') }}</span>
            </div>

            <div v-else-if="previewSrc" class="preview-panel">
              <img :src="previewSrc" :alt="form.artStyle" class="preview-img" />
              <div v-if="processed" class="preview-meta">
                <span>{{ processed.width }} × {{ processed.height }}</span>
                <span>{{ processed.sizeKB }} KB</span>
                <span>{{ processed.mimeType === 'image/webp' ? 'WebP' : 'JPEG' }}</span>
              </div>
              <el-button v-if="processed" type="danger" link @click="clearImage">
                {{ $t('uploadStylePrompt.removeImage') }}
              </el-button>
            </div>
          </div>
        </el-form-item>

        <el-form-item v-if="editingId" :label="$t('uploadStylePrompt.styleMeta')">
          <div class="auto-meta">
            <span class="auto-meta-item">#{{ form.id }}</span>
            <span class="auto-meta-item">{{ form.key }}</span>
          </div>
        </el-form-item>
        <el-form-item v-else :label="$t('uploadStylePrompt.styleMeta')">
          <div class="auto-meta">
            <span class="auto-meta-item">#{{ form.id }}</span>
            <span class="auto-meta-item">{{ form.key }}</span>
          </div>
          <p class="auto-meta-hint">{{ $t('uploadStylePrompt.autoMetaHint') }}</p>
        </el-form-item>

        <el-form-item :label="$t('uploadStylePrompt.category')" prop="category">
          <el-select v-model="form.category" style="width: 100%">
            <el-option
              v-for="cat in backendCategories"
              :key="cat"
              :label="$t(`uploadStylePrompt.backendCategory.${cat}`)"
              :value="cat"
            />
          </el-select>
        </el-form-item>

        <el-form-item :label="$t('uploadStylePrompt.artStyle')" prop="artStyle">
          <el-input
            v-model="form.artStyle"
            :placeholder="$t('uploadStylePrompt.artStylePlaceholder')"
            @input="syncAutoKey"
          />
        </el-form-item>

        <el-form-item :label="$t('uploadStylePrompt.elementDetails')" prop="elementDetails">
          <el-input
            v-model="form.elementDetails"
            type="textarea"
            :rows="5"
            :placeholder="$t('uploadStylePrompt.elementDetailsPlaceholder')"
          />
        </el-form-item>

        <el-form-item :label="$t('uploadStylePrompt.artStyleEn')">
          <el-input
            v-model="form.artStyleEn"
            :placeholder="$t('uploadStylePrompt.artStyleEnPlaceholder')"
            @input="syncAutoKey"
          />
        </el-form-item>

        <el-form-item :label="$t('uploadStylePrompt.elementDetailsEn')">
          <el-input
            v-model="form.elementDetailsEn"
            type="textarea"
            :rows="4"
            :placeholder="$t('uploadStylePrompt.elementDetailsEnPlaceholder')"
          />
        </el-form-item>

        <el-form-item>
          <div class="action-row">
            <el-button
              type="primary"
              :loading="uploading"
              :disabled="!canSubmit"
              @click="submitToServer"
            >
              {{ editingId ? $t('uploadStylePrompt.updateServer') : $t('uploadStylePrompt.uploadServer') }}
            </el-button>
            <el-button v-if="editingId" @click="resetForm">
              {{ $t('uploadStylePrompt.createNew') }}
            </el-button>
            <el-button :disabled="!processed" @click="downloadWebp">
              {{ $t('uploadStylePrompt.downloadWebp') }}
            </el-button>
          </div>
          <p v-if="lastUploadedUrl" class="upload-result">
            {{ $t('uploadStylePrompt.uploadedUrl') }}:
            <a :href="lastUploadedUrl" target="_blank" rel="noopener">{{ lastUploadedUrl }}</a>
          </p>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card v-loading="listLoading" class="existing-card" shadow="never">
      <template #header>
        <div class="existing-header">
          <span>{{ $t('uploadStylePrompt.existingTitle') }}</span>
          <span class="existing-count">{{ existingStyles.length }}</span>
          <el-button size="small" link @click="loadExistingStyles">
            {{ $t('uploadStylePrompt.refreshList') }}
          </el-button>
        </div>
      </template>
      <div v-if="existingStyles.length" class="existing-grid">
        <div
          v-for="style in existingStyles"
          :key="`${style.id}-${style.key}`"
          class="existing-item"
          :class="{ 'is-active': editingId === style.id }"
        >
          <button
            type="button"
            class="existing-item-main"
            @click="loadExistingStyle(style)"
          >
            <span class="existing-thumb-wrap">
              <img :src="style.image" :alt="style.artStyle || styleLabel(style)" class="existing-thumb" />
            </span>
            <span class="existing-name">{{ style.artStyle || styleLabel(style) }}</span>
            <span class="existing-id">#{{ style.id }}</span>
          </button>
          <button
            type="button"
            class="existing-delete"
            :class="{ 'is-loading': deletingId === style.id }"
            :disabled="deletingId === style.id"
            :title="$t('uploadStylePrompt.deleteStyle')"
            :aria-label="$t('uploadStylePrompt.deleteStyle')"
            @click.stop="confirmDeleteStyle(style)"
          >
            <el-icon v-if="deletingId === style.id" class="is-loading"><Loading /></el-icon>
            <el-icon v-else><Delete /></el-icon>
          </button>
        </div>
      </div>
      <el-empty v-else :description="$t('uploadStylePrompt.noStyles')" />
    </el-card>
  </div>
</template>

<script>
import { UploadFilled, Loading, Delete } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import enMessages from '@/i18n/locales/en.json'
import { ILLUSTRATION_STYLE_BACKEND_CATEGORIES } from '@/data/illustrationStyleCategories'
import {
  invalidateIllustrationStylesCache,
  nextIllustrationStyleId,
  generateStyleKey,
  ensureUniqueStyleKey,
} from '@/utils/illustrationStyles'
import {
  createIllustrationStyle,
  deleteIllustrationStyle,
  fetchAdminIllustrationStyles,
  fetchPublicIllustrationStyles,
  updateIllustrationStyle,
} from '@/utils/illustrationStylesApi'
import {
  compressImageToWebp,
  downloadBlob,
  revokePreviewUrl,
} from '@/utils/compressToWebp'

export default {
  name: 'UploadStylePrompt',
  components: {
    UploadFilled,
    Loading,
    Delete,
  },
  data() {
    return {
      form: {
        id: 1,
        key: 'style1',
        category: 'sketch',
        artStyle: '',
        elementDetails: '',
        artStyleEn: '',
        elementDetailsEn: '',
        imageFile: null,
      },
      processed: null,
      processing: false,
      uploading: false,
      listLoading: false,
      deletingId: null,
      editingId: null,
      existingStyles: [],
      existingImageUrl: '',
      lastUploadedUrl: '',
      rules: {
        id: [{ required: true, message: '必填', trigger: 'blur' }],
        key: [
          { required: true, message: '必填', trigger: 'blur' },
          { pattern: /^[a-z][a-zA-Z0-9]*$/, message: 'camelCase，如 penLineArt', trigger: 'blur' },
        ],
        category: [{ required: true, message: '必选', trigger: 'change' }],
        artStyle: [{ required: true, message: '必填', trigger: 'blur' }],
        elementDetails: [{ required: true, message: '必填', trigger: 'blur' }],
      },
    }
  },
  computed: {
    backendCategories() {
      return ILLUSTRATION_STYLE_BACKEND_CATEGORIES
    },
    previewSrc() {
      if (this.processed?.previewUrl) return this.processed.previewUrl
      if (this.existingImageUrl) return this.existingImageUrl
      return ''
    },
    canSubmit() {
      const hasText = this.form.key && this.form.artStyle && this.form.elementDetails
      const hasImage = Boolean(this.processed?.blob) || Boolean(this.editingId && this.existingImageUrl)
      return hasText && hasImage && !this.uploading
    },
    existingStyleKeys() {
      return this.existingStyles.map((s) => s.key).filter(Boolean)
    },
  },
  mounted() {
    this.loadExistingStyles()
  },
  beforeUnmount() {
    this.revokeProcessedPreview()
  },
  methods: {
    emptyForm() {
      return {
        id: nextIllustrationStyleId(this.existingStyles),
        key: '',
        category: 'sketch',
        artStyle: '',
        elementDetails: '',
        artStyleEn: '',
        elementDetailsEn: '',
        imageFile: null,
      }
    },
    applyNewStyleDefaults() {
      if (this.editingId) return
      const id = nextIllustrationStyleId(this.existingStyles)
      this.form.id = id
      this.syncAutoKey()
    },
    syncAutoKey() {
      if (this.editingId) return
      const label = (this.form.artStyleEn || '').trim() || (this.form.artStyle || '').trim()
      const base = generateStyleKey(label, this.form.id)
      this.form.key = ensureUniqueStyleKey(base, this.existingStyleKeys)
    },
    styleLabel(style) {
      if (style.artStyle) return style.artStyle
      return this.$t(`aibooks.styles.${style.key}.artStyle`)
    },
    revokeProcessedPreview() {
      if (this.processed?.previewUrl) {
        revokePreviewUrl(this.processed.previewUrl)
      }
    },
    resetForm() {
      this.revokeProcessedPreview()
      this.processed = null
      this.editingId = null
      this.existingImageUrl = ''
      this.lastUploadedUrl = ''
      this.form = this.emptyForm()
      this.syncAutoKey()
    },
    clearImage() {
      this.revokeProcessedPreview()
      this.processed = null
      this.form.imageFile = null
      if (!this.editingId) {
        this.existingImageUrl = ''
      }
    },
    mapStyleRow(item) {
      return {
        id: item.id,
        key: item.key,
        category: item.category,
        artStyle: item.artStyle,
        elementDetails: item.elementDetails,
        artStyleEn: item.art_style_en,
        elementDetailsEn: item.element_details_en,
        image: item.imageUrl || item.image,
      }
    },
    async loadExistingStyles() {
      this.listLoading = true
      try {
        try {
          // 管理端成功即用服务端结果（含空列表）；勿再回退本地，否则会把已删的 #29 又插回来
          const adminItems = await fetchAdminIllustrationStyles({ enabledOnly: true })
          this.existingStyles = (adminItems || []).map((item) => this.mapStyleRow(item))
          return
        } catch {
          // 非管理员或未部署 API 时回退公开列表（公开接口本身已过滤 is_enabled）
        }

        try {
          const locale = this.$i18n?.locale === 'en' ? 'en' : 'zh'
          // 不用 loadIllustrationStyles：它会 merge 本地特殊风格（如 poeticMinimalZine/#29）
          const items = await fetchPublicIllustrationStyles({ locale })
          this.existingStyles = (items || []).map((item) => this.mapStyleRow(item))
        } catch {
          this.existingStyles = []
          ElMessage.warning(this.$t('uploadStylePrompt.loadListFailed'))
        }
      } finally {
        this.listLoading = false
        if (!this.editingId) {
          this.applyNewStyleDefaults()
        }
      }
    },
    async handleFileChange(uploadFile) {
      const file = uploadFile?.raw
      if (!file || !file.type.startsWith('image/')) {
        ElMessage.warning(this.$t('uploadStylePrompt.invalidImage'))
        return
      }

      this.processing = true
      this.revokeProcessedPreview()
      this.processed = null

      try {
        const result = await compressImageToWebp(file)
        this.form.imageFile = file
        this.processed = result
        if (result.mimeType !== 'image/webp') {
          ElMessage.warning(this.$t('uploadStylePrompt.webpFallback'))
        }
      } catch (err) {
        ElMessage.error(err?.message || this.$t('uploadStylePrompt.processFailed'))
      } finally {
        this.processing = false
      }
    },
    loadExistingStyle(style) {
      this.revokeProcessedPreview()
      this.processed = null
      this.form.imageFile = null
      this.editingId = style.id
      this.form.id = style.id
      this.form.key = style.key
      this.form.category = style.category || 'sketch'
      this.form.artStyle = style.artStyle || this.$t(`aibooks.styles.${style.key}.artStyle`)
      this.form.elementDetails = style.elementDetails || this.$t(`aibooks.styles.${style.key}.elementDetails`)
      const enEntry = enMessages.aibooks?.styles?.[style.key]
      this.form.artStyleEn = style.artStyleEn || enEntry?.artStyle || ''
      this.form.elementDetailsEn = style.elementDetailsEn || enEntry?.elementDetails || ''
      this.existingImageUrl = typeof style.image === 'string' ? style.image : ''
      this.lastUploadedUrl = this.existingImageUrl
      ElMessage.success(this.$t('uploadStylePrompt.loadedExisting', { name: this.form.artStyle }))
    },
    async confirmDeleteStyle(style) {
      if (!style?.id) return
      const token = localStorage.getItem('token')
      if (!token) {
        ElMessage.error(this.$t('uploadStylePrompt.loginRequired'))
        return
      }
      const name = style.artStyle || this.styleLabel(style) || `#${style.id}`
      try {
        await ElMessageBox.confirm(
          this.$t('uploadStylePrompt.deleteConfirm', { name, id: style.id }),
          this.$t('uploadStylePrompt.deleteStyle'),
          {
            type: 'warning',
            confirmButtonText: this.$t('uploadStylePrompt.deleteStyle'),
            cancelButtonText: this.$t('common.cancel') || '取消',
          }
        )
      } catch {
        return
      }

      this.deletingId = style.id
      try {
        // 硬删：从库中移除，避免软删后管理列表仍看到
        await deleteIllustrationStyle(style.id, { hard: true })
        if (this.editingId === style.id) {
          this.resetForm()
        }
        invalidateIllustrationStylesCache()
        ElMessage.success(this.$t('uploadStylePrompt.deleteSuccess'))
        await this.loadExistingStyles()
      } catch (err) {
        ElMessage.error(err?.message || this.$t('uploadStylePrompt.deleteFailed'))
      } finally {
        this.deletingId = null
      }
    },
    buildFormData() {
      const formData = new FormData()
      if (this.processed?.blob) {
        const ext = this.processed.mimeType === 'image/webp' ? 'webp' : 'jpg'
        formData.append('picture', this.processed.blob, `${this.form.id}.${ext}`)
      }
      formData.append('key', this.form.key)
      formData.append('category', this.form.category)
      if (!this.editingId) {
        formData.append('id', String(this.form.id))
      }
      formData.append('art_style_zh', this.form.artStyle)
      formData.append('element_details_zh', this.form.elementDetails)
      if (this.form.artStyleEn) formData.append('art_style_en', this.form.artStyleEn)
      if (this.form.elementDetailsEn) formData.append('element_details_en', this.form.elementDetailsEn)
      // 管理端保存即重新上线（此前软删的 is_enabled=false 不会自动恢复）
      formData.append('is_enabled', 'true')
      return formData
    },
    async submitToServer() {
      const token = localStorage.getItem('token')
      if (!token) {
        ElMessage.error(this.$t('uploadStylePrompt.loginRequired'))
        return
      }

      try {
        await this.$refs.formRef.validate()
      } catch {
        return
      }

      if (!this.editingId) {
        this.syncAutoKey()
      }

      this.uploading = true
      const wasEditing = Boolean(this.editingId)
      try {
        const formData = this.buildFormData()
        await (wasEditing
          ? updateIllustrationStyle(this.editingId, formData)
          : createIllustrationStyle(formData))

        invalidateIllustrationStylesCache()
        await this.loadExistingStyles()

        ElMessage.success(
          wasEditing
            ? this.$t('uploadStylePrompt.updateSuccess')
            : this.$t('uploadStylePrompt.uploadSuccess')
        )

        if (!wasEditing) {
          this.editingId = null
          this.lastUploadedUrl = ''
          this.revokeProcessedPreview()
          this.processed = null
          this.existingImageUrl = ''
          this.form = this.emptyForm()
          this.syncAutoKey()
        }
      } catch (err) {
        const msg = err?.response?.data?.message || err?.message || this.$t('uploadStylePrompt.uploadFailed')
        ElMessage.error(msg)
      } finally {
        this.uploading = false
      }
    },
    downloadWebp() {
      if (!this.processed?.blob) return
      const ext = this.processed.mimeType === 'image/webp' ? 'webp' : 'jpg'
      downloadBlob(this.processed.blob, `${this.form.id}.${ext}`)
      ElMessage.success(this.$t('uploadStylePrompt.downloaded'))
    },
  },
}
</script>

<style scoped>
.style-upload-page {
  min-height: calc(100vh - 64px);
  background: #f5f7fa;
  padding: 32px 20px 48px;
}

.page-header {
  max-width: 960px;
  margin: 0 auto 24px;
}

.page-header h1 {
  margin: 0 0 8px;
  font-size: 24px;
  font-weight: 600;
  color: #1f2937;
}

.page-desc {
  margin: 0;
  color: #6b7280;
  line-height: 1.6;
}

.main-card,
.existing-card {
  max-width: 960px;
  margin: 0 auto 24px;
  border-radius: 12px;
}

.upload-zone {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  align-items: flex-start;
}

.upload-zone :deep(.el-upload) {
  width: 280px;
}

.upload-zone :deep(.el-upload-dragger) {
  width: 280px;
  padding: 28px 16px;
}

.upload-icon {
  font-size: 40px;
  color: #409eff;
  margin-bottom: 8px;
}

.upload-text {
  color: #374151;
  font-size: 14px;
}

.upload-tip {
  margin-top: 8px;
  color: #9ca3af;
  font-size: 12px;
}

.preview-panel {
  width: 200px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.preview-loading {
  min-height: 200px;
  justify-content: center;
  color: #6b7280;
}

.preview-img {
  width: 180px;
  height: 180px;
  object-fit: cover;
  border-radius: 10px;
  border: 1px solid #e5e7eb;
  background: #fff;
}

.preview-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 12px;
  color: #6b7280;
}

.action-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.auto-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.auto-meta-item {
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  border-radius: 6px;
  background: #f3f4f6;
  color: #374151;
  font-size: 13px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}

.auto-meta-hint {
  margin: 8px 0 0;
  font-size: 12px;
  color: #9ca3af;
  line-height: 1.5;
}

.upload-result {
  margin: 12px 0 0;
  font-size: 13px;
  color: #374151;
  word-break: break-all;
}

.upload-result a {
  color: #409eff;
}

.existing-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
}

.existing-count {
  font-size: 12px;
  color: #6b7280;
  font-weight: 400;
}

.existing-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(108px, 1fr));
  gap: 12px;
}

.existing-item {
  position: relative;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  padding: 0 0 8px;
  background: #fff;
  text-align: center;
  overflow: hidden;
  transition: border-color 0.15s, box-shadow 0.15s;
}

.existing-item:hover,
.existing-item.is-active {
  border-color: #409eff;
  box-shadow: 0 4px 12px rgba(64, 158, 255, 0.12);
}

.existing-item-main {
  border: 0;
  background: transparent;
  padding: 0;
  cursor: pointer;
  width: 100%;
  text-align: center;
}

.existing-thumb-wrap {
  display: block;
  width: 100%;
  aspect-ratio: 1;
  margin: 0 0 6px;
  background: #f3f4f6;
  overflow: hidden;
}

.existing-thumb {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.existing-delete {
  position: absolute;
  top: 6px;
  right: 6px;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: rgba(17, 24, 39, 0.5);
  color: #fff;
  cursor: pointer;
  opacity: 0;
  backdrop-filter: blur(4px);
  transition: opacity 0.15s, background 0.15s, transform 0.15s;
}

.existing-item:hover .existing-delete,
.existing-item:focus-within .existing-delete,
.existing-delete.is-loading,
.existing-delete:focus-visible {
  opacity: 1;
}

.existing-delete:hover:not(:disabled) {
  background: #ef4444;
  transform: scale(1.06);
}

.existing-delete:disabled {
  cursor: wait;
  opacity: 1;
}

.existing-delete .el-icon {
  font-size: 13px;
}

.existing-name {
  display: block;
  padding: 0 6px;
  font-size: 11px;
  line-height: 1.3;
  color: #374151;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.existing-id {
  display: block;
  padding: 0 6px;
  font-size: 10px;
  color: #9ca3af;
  margin-top: 2px;
}

@media (max-width: 640px) {
  .upload-zone :deep(.el-upload),
  .upload-zone :deep(.el-upload-dragger) {
    width: 100%;
  }
}
</style>
