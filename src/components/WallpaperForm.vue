<template>
  <div class="wf-grid">
    <!-- Left: Image Upload & Preview -->
    <div class="wf-left">
      <div class="sg-panel">
        <div class="wf-block-title">
          <el-icon><Picture /></el-icon>
          <span>壁纸文件上传</span>
          <span class="wf-tip">仅支持横屏 16:9 / 宽屏</span>
        </div>

        <el-upload
          class="wf-uploader"
          drag
          :auto-upload="false"
          :show-file-list="false"
          accept="image/jpeg,image/png,image/webp"
          :on-change="handleFileChange"
        >
          <div v-if="form.cover" class="wf-preview-wrap">
            <img :src="form.cover" alt="壁纸预览" class="wf-preview-img" />
            <div class="wf-preview-mask">
              <el-icon :size="20"><UploadFilled /></el-icon>
              <span>点击或拖拽更换图片</span>
            </div>
          </div>
          <div v-else class="wf-drop-placeholder">
            <div class="wf-drop-icon">
              <el-icon :size="30"><UploadFilled /></el-icon>
            </div>
            <p class="wf-drop-text">拖拽横屏壁纸到此处，或 <em>点击选择文件</em></p>
            <p class="wf-drop-hint">支持 JPG / PNG / WEBP，单个文件最大 20MB，宽高比需为横屏</p>
          </div>
        </el-upload>

        <el-alert
          v-if="orientationError"
          type="error"
          :closable="false"
          show-icon
          class="wf-alert"
          :title="orientationError"
        />

        <div v-if="form.cover" class="wf-meta-grid">
          <div class="wf-meta-item">
            <span class="label">分辨率</span>
            <span class="value sg-tabular">{{ form.width }}×{{ form.height }}</span>
          </div>
          <div class="wf-meta-item">
            <span class="label">比例</span>
            <span class="value">{{ aspectRatio }}</span>
          </div>
          <div class="wf-meta-item">
            <span class="label">大小</span>
            <span class="value">{{ formatFileSize(form.fileSize) }}</span>
          </div>
          <div class="wf-meta-item">
            <span class="label">格式</span>
            <span class="value">{{ form.fileFormat }}</span>
          </div>
        </div>

        <!-- AI Tagging Panel -->
        <div class="wf-ai-box">
          <div class="wf-ai-header">
            <div class="wf-ai-title">
              <el-icon color="#58E0C2"><MagicStick /></el-icon>
              <span>AI 智能识别与填充</span>
            </div>
            <el-button
              size="small"
              class="sg-btn-cyan"
              :loading="aiLoading"
              :disabled="!form.cover || Boolean(orientationError)"
              @click="runAiTagging"
            >
              {{ aiLoading ? '识别中...' : 'AI 识别图片' }}
            </el-button>
          </div>

          <p class="wf-ai-note">
            演示环境使用模拟 AI 视觉分析（接口已预留 <code>POST /ai/tag-wallpaper</code>）。AI 结果仅作建议，最终由管理员审核。
          </p>

          <div v-if="aiResult" class="wf-ai-result">
            <div class="wf-ai-row">
              <span class="ai-label">建议标题</span>
              <span class="ai-val">{{ aiResult.title }}</span>
            </div>
            <div class="wf-ai-row">
              <span class="ai-label">推荐分类</span>
              <span class="ai-val">{{ aiResult.categoryName }}</span>
            </div>
            <div class="wf-ai-row">
              <span class="ai-label">推荐标签</span>
              <div class="ai-tags">
                <el-tag v-for="t in aiResult.tags" :key="t" size="small" effect="plain">{{ t }}</el-tag>
              </div>
            </div>
            <div class="wf-ai-row">
              <span class="ai-label">主色调</span>
              <ColorDots :colors="aiResult.colors" :size="14" :max="4" />
            </div>
            <div class="wf-ai-row">
              <span class="ai-label">画面描述</span>
              <span class="ai-val">{{ aiResult.description }}</span>
            </div>
            <div class="wf-ai-row">
              <span class="ai-label">风险等级</span>
              <span
                class="ai-risk-pill"
                :style="{
                  color: riskMeta.color,
                  background: riskMeta.bg
                }"
              >
                {{ riskMeta.label }}
              </span>
            </div>
            <div class="wf-ai-actions">
              <el-button type="primary" size="small" plain @click="adoptAiResult">
                一键采用 AI 建议
              </el-button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Right: Form Fields -->
    <div class="wf-right">
      <div class="sg-panel">
        <div class="wf-block-title">
          <el-icon><EditPen /></el-icon>
          <span>作品信息填写</span>
        </div>

        <el-form
          ref="formRef"
          :model="form"
          :rules="rules"
          label-position="top"
          class="wf-form"
        >
          <el-form-item label="壁纸标题" prop="title">
            <el-input
              v-model="form.title"
              maxlength="40"
              show-word-limit
              placeholder="例如：星河雪岭 · 静谧月夜（2~40字）"
            />
          </el-form-item>

          <el-form-item label="所属分类" prop="categoryId">
            <el-select v-model="form.categoryId" placeholder="请选择壁纸分类" style="width: 100%">
              <el-option
                v-for="cat in categories"
                :key="cat.id"
                :label="cat.name"
                :value="cat.id"
              >
                <div class="wf-cat-option">
                  <span class="wf-cat-dot" :style="{ backgroundColor: cat.color }" />
                  <span>{{ cat.name }}</span>
                </div>
              </el-option>
            </el-select>
          </el-form-item>

          <el-form-item label="作品标签（最多 5 个，可点选或自定义输入）" prop="tags">
            <div class="wf-selected-tags">
              <el-tag
                v-for="tag in form.tags"
                :key="tag"
                closable
                type="warning"
                effect="dark"
                @close="removeTag(tag)"
              >
                {{ tag }}
              </el-tag>
              <span v-if="!form.tags.length" class="wf-tag-empty">暂未选择标签</span>
            </div>

            <div class="wf-custom-tag-row">
              <el-input
                v-model="customTag"
                size="small"
                placeholder="输入自定义标签后回车添加"
                :disabled="form.tags.length >= 5"
                @keydown.enter.prevent="addCustomTag"
              />
              <el-button size="small" :disabled="form.tags.length >= 5 || !customTag.trim()" @click="addCustomTag">
                添加
              </el-button>
            </div>

            <div class="wf-preset-tags">
              <button
                v-for="t in tags"
                :key="t.id"
                type="button"
                class="sg-chip"
                :class="{ 'is-active': form.tags.includes(t.name) }"
                @click="toggleTag(t.name)"
              >
                # {{ t.name }}
              </button>
            </div>
          </el-form-item>

          <el-form-item label="作品简介" prop="description">
            <el-input
              v-model="form.description"
              type="textarea"
              :rows="4"
              maxlength="300"
              show-word-limit
              placeholder="描述画面意境、创作灵感或适配场景（如夜间办公、OLED 屏幕等）"
            />
          </el-form-item>

          <el-form-item prop="originalDeclared">
            <el-checkbox v-model="form.originalDeclared">
              我确认该壁纸为原创作品或已获合法授权，不含侵犯第三方版权或违规内容。
            </el-checkbox>
          </el-form-item>

          <div class="wf-submit-bar">
            <el-button v-if="showCancel" @click="$emit('cancel')">取消</el-button>
            <el-button
              type="primary"
              size="large"
              :loading="submitting"
              :disabled="Boolean(orientationError) || disabled"
              @click="handleSubmit"
            >
              {{ submitText }}
            </el-button>
          </div>
        </el-form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import ColorDots from './ColorDots.vue'
import { formatFileSize, getAspectRatioText, RISK_META } from '@/utils/format'
import { readImageMetadata } from '@/utils/download'
import { aiTagWallpaperApi } from '@/api/ai'

const props = defineProps({
  categories: { type: Array, default: () => [] },
  tags: { type: Array, default: () => [] },
  initialData: { type: Object, default: null },
  submitText: { type: String, default: '提交审核' },
  submitting: { type: Boolean, default: false },
  showCancel: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false }
})

const emit = defineEmits(['submit', 'cancel'])

const formRef = ref(null)
const customTag = ref('')
const orientationError = ref('')
const aiLoading = ref(false)
const aiResult = ref(null)
const pickedFileName = ref('')

const form = reactive({
  title: '',
  categoryId: null,
  tags: [],
  description: '',
  cover: '',
  original: '',
  width: 0,
  height: 0,
  fileSize: 0,
  fileFormat: 'PNG',
  colors: ['#0B1A33', '#58E0C2', '#F6C76A'],
  originalDeclared: false,
  aiSuggestion: null
})

watch(
  () => props.initialData,
  (val) => {
    if (!val) return
    form.title = val.title || ''
    form.categoryId = val.categoryId || null
    form.tags = Array.isArray(val.tags) ? [...val.tags] : []
    form.description = val.description || ''
    form.cover = val.cover || ''
    form.original = val.original || val.cover || ''
    form.width = val.width || 1920
    form.height = val.height || 1080
    form.fileSize = val.fileSize || 0
    form.fileFormat = val.fileFormat || 'PNG'
    form.colors = Array.isArray(val.colors) ? [...val.colors] : ['#0B1A33', '#58E0C2', '#F6C76A']
    form.originalDeclared = true
    form.aiSuggestion = val.aiSuggestion || null
    aiResult.value = val.aiSuggestion
      ? {
          ...val.aiSuggestion,
          categoryName: val.categoryName || '',
          colors: form.colors,
          description: val.description || ''
        }
      : null
    orientationError.value = ''
  },
  { immediate: true }
)

const aspectRatio = computed(() => getAspectRatioText(form.width, form.height))
const riskMeta = computed(() => RISK_META[aiResult.value?.riskLevel || 'low'] || RISK_META.low)

const rules = {
  title: [
    { required: true, message: '请填写壁纸标题', trigger: 'blur' },
    { min: 2, max: 40, message: '标题长度需在 2~40 个字之间', trigger: 'blur' }
  ],
  categoryId: [{ required: true, message: '请选择壁纸分类', trigger: 'change' }],
  description: [{ max: 300, message: '简介最多 300 字', trigger: 'blur' }],
  originalDeclared: [
    {
      validator: (_rule, value, callback) => {
        if (!value) callback(new Error('请先勾选原创/授权声明'))
        else callback()
      },
      trigger: 'change'
    }
  ]
}

async function handleFileChange(uploadFile) {
  const raw = uploadFile.raw
  if (!raw) return
  const validTypes = ['image/jpeg', 'image/png', 'image/webp']
  if (!validTypes.includes(raw.type)) {
    ElMessage.error('文件格式不支持，请上传 JPG、PNG 或 WEBP 图片')
    return
  }
  const maxBytes = 20 * 1024 * 1024
  if (raw.size > maxBytes) {
    ElMessage.error('文件大小超出 20MB 限制，请压缩后重试')
    return
  }
  try {
    const meta = await readImageMetadata(raw)
    pickedFileName.value = raw.name
    form.cover = meta.dataUrl
    form.original = meta.dataUrl
    form.width = meta.width
    form.height = meta.height
    form.fileSize = raw.size
    form.fileFormat = raw.type.split('/')[1].replace('jpeg', 'JPG').toUpperCase()
    aiResult.value = null

    if (meta.height >= meta.width) {
      orientationError.value = `检测到竖屏或方形图片（${meta.width}×${meta.height}），桌面壁纸社区仅允许上传横屏图片（宽度大于高度）。`
    } else {
      orientationError.value = ''
      ElMessage.success(`已读取图片：${meta.width}×${meta.height}`)
    }
  } catch (err) {
    ElMessage.error(err.message || '图片读取失败')
  }
}

function toggleTag(name) {
  const idx = form.tags.indexOf(name)
  if (idx !== -1) {
    form.tags.splice(idx, 1)
    return
  }
  if (form.tags.length >= 5) {
    ElMessage.warning('最多选择 5 个标签')
    return
  }
  form.tags.push(name)
}

function removeTag(name) {
  form.tags = form.tags.filter((t) => t !== name)
}

function addCustomTag() {
  const clean = customTag.value.trim()
  if (!clean) return
  if (clean.length > 10) {
    ElMessage.warning('单个标签建议不超过 10 个字')
    return
  }
  if (form.tags.includes(clean)) {
    customTag.value = ''
    return
  }
  if (form.tags.length >= 5) {
    ElMessage.warning('最多添加 5 个标签')
    return
  }
  form.tags.push(clean)
  customTag.value = ''
}

async function runAiTagging() {
  if (!form.cover || orientationError.value) return
  aiLoading.value = true
  try {
    const res = await aiTagWallpaperApi({
      fileName: pickedFileName.value || form.title,
      width: form.width,
      height: form.height
    })
    aiResult.value = res
    form.aiSuggestion = {
      title: res.title,
      tags: res.tags,
      riskLevel: res.riskLevel,
      summary: res.summary
    }
    ElMessage.success('AI 识别完成，可一键采用推荐结果')
  } catch (err) {
    ElMessage.error(err.message || 'AI 识别失败')
  } finally {
    aiLoading.value = false
  }
}

function adoptAiResult() {
  if (!aiResult.value) return
  if (aiResult.value.title) form.title = aiResult.value.title
  if (aiResult.value.categoryId) form.categoryId = aiResult.value.categoryId
  if (Array.isArray(aiResult.value.tags)) form.tags = aiResult.value.tags.slice(0, 5)
  if (aiResult.value.description) form.description = aiResult.value.description
  if (Array.isArray(aiResult.value.colors)) form.colors = [...aiResult.value.colors]
  ElMessage.success('已采用 AI 推荐信息，提交前仍可自由修改')
}

async function handleSubmit() {
  if (!form.cover) {
    ElMessage.warning('请先上传一张横屏壁纸图片')
    return
  }
  if (orientationError.value) {
    ElMessage.error('请更换为横屏壁纸后再提交')
    return
  }
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  emit('submit', {
    title: form.title.trim(),
    categoryId: form.categoryId,
    tags: [...form.tags],
    description: form.description.trim(),
    cover: form.cover,
    original: form.original || form.cover,
    width: form.width,
    height: form.height,
    fileSize: form.fileSize,
    fileFormat: form.fileFormat,
    colors: [...form.colors],
    aiSuggestion: form.aiSuggestion
  })
}
</script>

<style scoped>
.wf-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
  gap: 20px;
}

@media (max-width: 1120px) {
  .wf-grid {
    grid-template-columns: 1fr;
  }
}

.wf-block-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 600;
  color: var(--sg-text-primary);
  margin-bottom: 16px;
}

.wf-tip {
  margin-left: auto;
  font-size: 12px;
  font-weight: 400;
  color: var(--sg-gold);
}

.wf-uploader :deep(.el-upload),
.wf-uploader :deep(.el-upload-dragger) {
  width: 100%;
  padding: 0;
  overflow: hidden;
}

.wf-drop-placeholder {
  padding: 58px 24px;
  text-align: center;
}

.wf-drop-icon {
  width: 60px;
  height: 60px;
  border-radius: 18px;
  margin: 0 auto 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--sg-gold);
  background: rgba(246, 199, 106, 0.1);
  border: 1px solid rgba(246, 199, 106, 0.25);
}

.wf-drop-text {
  margin: 0;
  font-size: 14px;
  color: var(--sg-text-secondary);
}

.wf-drop-text em {
  color: var(--sg-gold);
  font-style: normal;
  font-weight: 600;
}

.wf-drop-hint {
  margin: 8px 0 0;
  font-size: 12px;
  color: var(--sg-text-dim);
}

.wf-preview-wrap {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  background: #0a1020;
}

.wf-preview-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.wf-preview-mask {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: #fff;
  background: rgba(6, 10, 20, 0.62);
  opacity: 0;
  transition: opacity var(--sg-transition);
}

.wf-preview-wrap:hover .wf-preview-mask {
  opacity: 1;
}

.wf-alert {
  margin-top: 12px;
}

.wf-meta-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
  margin-top: 14px;
}

.wf-meta-item {
  padding: 10px 12px;
  border-radius: var(--sg-radius-sm);
  background: rgba(10, 15, 29, 0.72);
  border: 1px solid var(--sg-border-subtle);
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.wf-meta-item .label {
  font-size: 11px;
  color: var(--sg-text-dim);
}

.wf-meta-item .value {
  font-size: 13px;
  font-weight: 600;
  color: var(--sg-text-primary);
}

.wf-ai-box {
  margin-top: 18px;
  padding: 16px;
  border-radius: var(--sg-radius-md);
  background: rgba(88, 224, 194, 0.05);
  border: 1px solid rgba(88, 224, 194, 0.22);
}

.wf-ai-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.wf-ai-title {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-weight: 600;
  color: var(--sg-cyan);
}

.wf-ai-note {
  margin: 8px 0 0;
  font-size: 12px;
  color: var(--sg-text-muted);
}

.wf-ai-note code {
  font-family: var(--sg-font-mono);
  color: var(--sg-cyan);
}

.wf-ai-result {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid rgba(88, 224, 194, 0.16);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.wf-ai-row {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  font-size: 12px;
}

.ai-label {
  width: 56px;
  flex-shrink: 0;
  color: var(--sg-text-dim);
}

.ai-val {
  color: var(--sg-text-secondary);
}

.ai-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.ai-risk-pill {
  display: inline-flex;
  padding: 1px 8px;
  border-radius: 999px;
  font-weight: 600;
}

.wf-ai-actions {
  margin-top: 6px;
  display: flex;
  justify-content: flex-end;
}

.wf-cat-option {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.wf-cat-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
}

.wf-selected-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 10px;
  min-height: 26px;
  align-items: center;
}

.wf-tag-empty {
  font-size: 12px;
  color: var(--sg-text-dim);
}

.wf-custom-tag-row {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}

.wf-preset-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}

.wf-submit-bar {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid var(--sg-border-subtle);
}
</style>
