<template>
  <div class="sg-container detail-page">
    <div class="detail-topbar">
      <el-button @click="goBack">
        <el-icon><ArrowLeft /></el-icon>
        返回
      </el-button>
      <div v-if="wallpaper && wallpaper.status !== 'approved'" class="detail-status-tip">
        <StatusBadge :status="wallpaper.status" />
        <span>当前仅作者本人或管理员可见</span>
      </div>
    </div>

    <div v-if="loading" class="sg-glass-card detail-loading">
      <el-skeleton animated :rows="8" />
    </div>

    <EmptyState
      v-else-if="errorMsg"
      icon="Warning"
      :title="errorMsg"
      description="该壁纸可能尚未通过审核、已被下架或不存在。"
    >
      <router-link to="/wallpapers">
        <el-button type="primary">前往壁纸广场</el-button>
      </router-link>
    </EmptyState>

    <template v-else-if="wallpaper">
      <div class="detail-layout">
        <!-- Left: Large Artwork Preview -->
        <div class="detail-media sg-glass-card">
          <div class="detail-image-wrap">
            <el-image
              :src="wallpaper.original || wallpaper.cover"
              :preview-src-list="[wallpaper.original || wallpaper.cover]"
              fit="cover"
              class="detail-el-image"
              preview-teleported
              hide-on-click-modal
            >
              <template #placeholder>
                <div class="detail-img-placeholder">画面加载中...</div>
              </template>
              <template #error>
                <div class="detail-img-placeholder">
                  <el-icon :size="32"><Picture /></el-icon>
                  <span>图片加载失败</span>
                </div>
              </template>
            </el-image>
            <div class="zoom-hint">
              <el-icon><ZoomIn /></el-icon>
              <span>点击图片全屏放大预览</span>
            </div>
          </div>

          <div v-if="wallpaper.description" class="detail-desc-block">
            <h3>作品简介</h3>
            <p>{{ wallpaper.description }}</p>
          </div>
        </div>

        <!-- Right: Info & Actions -->
        <aside class="detail-info sg-glass-card">
          <div class="detail-head">
            <div class="detail-badges">
              <span class="sg-res-badge" :class="resTier.cls">{{ resTier.label }}</span>
              <span class="detail-cat-chip">{{ wallpaper.categoryName }}</span>
            </div>
            <h1 class="detail-title">{{ wallpaper.title }}</h1>
          </div>

          <div class="detail-author-card">
            <span
              class="sg-avatar-circle"
              style="width: 38px; height: 38px; font-size: 15px"
              :style="{ backgroundColor: wallpaper.authorAvatar || '#58E0C2' }"
            >
              {{ (wallpaper.authorName || '创').slice(0, 1) }}
            </span>
            <div>
              <div class="author-name">{{ wallpaper.authorName }}</div>
              <div class="author-date">发布于 {{ formatDate(wallpaper.createdAt) }}</div>
            </div>
          </div>

          <!-- Action Buttons -->
          <div class="detail-actions">
            <el-button
              type="primary"
              size="large"
              class="btn-download"
              :loading="downloading"
              @click="onDownload"
            >
              <el-icon><Download /></el-icon>
              <span>下载原图（{{ wallpaper.resolution }}）</span>
            </el-button>

            <div class="detail-sub-actions">
              <el-button
                size="large"
                class="btn-fav"
                :class="{ 'is-faved': wallpaper.isFavorited }"
                @click="onFavorite"
              >
                <el-icon>
                  <StarFilled v-if="wallpaper.isFavorited" />
                  <Star v-else />
                </el-icon>
                <span>{{ wallpaper.isFavorited ? '已收藏' : '收藏' }} ({{ wallpaper.favoriteCount }})</span>
              </el-button>

              <el-button size="large" @click="openReportDialog">
                <el-icon><Flag /></el-icon>
                <span>举报</span>
              </el-button>
            </div>
          </div>

          <!-- Color Palette -->
          <div class="detail-block">
            <div class="block-label">主色板（点击复制色值）</div>
            <div class="palette-list">
              <button
                v-for="hex in wallpaper.colors"
                :key="hex"
                type="button"
                class="palette-chip"
                @click="copyColor(hex)"
              >
                <span class="swatch" :style="{ backgroundColor: hex }" />
                <span class="hex">{{ hex }}</span>
              </button>
            </div>
          </div>

          <!-- Tags -->
          <div class="detail-block">
            <div class="block-label">标签</div>
            <div class="detail-tags">
              <router-link
                v-for="t in wallpaper.tags"
                :key="t"
                :to="{ path: '/wallpapers', query: { tags: t } }"
                class="sg-chip is-cyan"
              >
                # {{ t }}
              </router-link>
            </div>
          </div>

          <!-- Spec Grid -->
          <div class="detail-block">
            <div class="block-label">画面参数</div>
            <div class="spec-grid sg-tabular">
              <div class="spec-item">
                <span>分辨率</span>
                <strong>{{ wallpaper.resolution }}</strong>
              </div>
              <div class="spec-item">
                <span>画面比例</span>
                <strong>{{ aspectRatio }}</strong>
              </div>
              <div class="spec-item">
                <span>文件格式</span>
                <strong>{{ wallpaper.fileFormat }}</strong>
              </div>
              <div class="spec-item">
                <span>文件大小</span>
                <strong>{{ formatFileSize(wallpaper.fileSize) }}</strong>
              </div>
              <div class="spec-item">
                <span>下载次数</span>
                <strong>{{ wallpaper.downloadCount }}</strong>
              </div>
              <div class="spec-item">
                <span>收藏次数</span>
                <strong>{{ wallpaper.favoriteCount }}</strong>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <!-- Similar Recommendations -->
      <section v-if="similar.length" class="similar-section">
        <div class="sg-section-header">
          <div>
            <h2 class="sg-section-title">
              <span class="accent-bar" />
              <span>相似推荐</span>
            </h2>
            <p class="sg-section-subtitle">同分类或包含相同视觉标签的精品壁纸</p>
          </div>
        </div>
        <div class="sg-wallpaper-grid">
          <WallpaperCard v-for="item in similar" :key="item.id" :wallpaper="item" />
        </div>
      </section>
    </template>

    <!-- Report Dialog -->
    <el-dialog v-model="reportVisible" title="举报壁纸" width="460px">
      <el-form ref="reportFormRef" :model="reportForm" :rules="reportRules" label-position="top">
        <el-form-item label="举报原因" prop="reason">
          <el-select v-model="reportForm.reason" placeholder="请选择举报原因" style="width: 100%">
            <el-option label="版权风险 / 盗图" value="版权风险" />
            <el-option label="画质问题 / 水印明显" value="画质问题" />
            <el-option label="内容违规 / 不适信息" value="内容违规" />
            <el-option label="重复投稿" value="重复投稿" />
            <el-option label="其他问题" value="其他问题" />
          </el-select>
        </el-form-item>
        <el-form-item label="补充说明" prop="detail">
          <el-input
            v-model="reportForm.detail"
            type="textarea"
            :rows="4"
            maxlength="200"
            show-word-limit
            placeholder="请简要说明问题详情，便于管理员核实处理"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="reportVisible = false">取消</el-button>
        <el-button type="primary" :loading="reportSubmitting" @click="submitReport">
          提交举报
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import WallpaperCard from '@/components/WallpaperCard.vue'
import EmptyState from '@/components/EmptyState.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import { useWallpaperStore } from '@/stores/wallpaper'
import { useUserStore } from '@/stores/user'
import { useInteractionStore } from '@/stores/interaction'
import { formatDate, formatFileSize, getAspectRatioText, getResolutionTier } from '@/utils/format'

const route = useRoute()
const router = useRouter()
const wallpaperStore = useWallpaperStore()
const userStore = useUserStore()
const interactionStore = useInteractionStore()

const loading = ref(true)
const errorMsg = ref('')
const wallpaper = ref(null)
const similar = ref([])
const downloading = ref(false)

const reportVisible = ref(false)
const reportSubmitting = ref(false)
const reportFormRef = ref(null)
const reportForm = reactive({ reason: '版权风险', detail: '' })
const reportRules = {
  reason: [{ required: true, message: '请选择举报原因', trigger: 'change' }],
  detail: [{ required: true, min: 4, message: '请填写至少 4 个字的说明', trigger: 'blur' }]
}

const resTier = computed(() =>
  wallpaper.value ? getResolutionTier(wallpaper.value.width, wallpaper.value.height) : { label: '4K', cls: 'is-4k' }
)
const aspectRatio = computed(() =>
  wallpaper.value ? getAspectRatioText(wallpaper.value.width, wallpaper.value.height) : '16:9'
)

async function loadDetail() {
  loading.value = true
  errorMsg.value = ''
  try {
    const res = await wallpaperStore.getDetail(route.params.id)
    wallpaper.value = res.wallpaper
    similar.value = res.similar || []
  } catch (err) {
    wallpaper.value = null
    errorMsg.value = err.message || '未找到该壁纸'
  } finally {
    loading.value = false
  }
}

function goBack() {
  if (window.history.length > 1) router.back()
  else router.push('/wallpapers')
}

function requireLogin() {
  if (!userStore.isLoggedIn) {
    ElMessage.warning('请先登录后再执行此操作')
    router.push({ path: '/login', query: { redirect: route.fullPath } })
    return false
  }
  return true
}

async function onDownload() {
  if (!requireLogin() || !wallpaper.value) return
  downloading.value = true
  try {
    await interactionStore.downloadWallpaper(wallpaper.value)
    ElMessage.success('原图已开始下载，并已记录到我的下载')
  } catch (err) {
    ElMessage.error(err.message || '下载失败')
  } finally {
    downloading.value = false
  }
}

async function onFavorite() {
  if (!requireLogin() || !wallpaper.value) return
  try {
    const res = await interactionStore.toggleFavorite(wallpaper.value)
    ElMessage.success(res.isFavorited ? '已加入我的收藏' : '已取消收藏')
  } catch (err) {
    ElMessage.error(err.message || '操作失败')
  }
}

async function copyColor(hex) {
  try {
    await navigator.clipboard.writeText(hex)
    ElMessage.success(`已复制色值 ${hex}`)
  } catch {
    ElMessage.info(`色值：${hex}`)
  }
}

function openReportDialog() {
  if (!requireLogin()) return
  reportForm.reason = '版权风险'
  reportForm.detail = ''
  reportVisible.value = true
}

async function submitReport() {
  const valid = await reportFormRef.value.validate().catch(() => false)
  if (!valid || !wallpaper.value) return
  reportSubmitting.value = true
  try {
    await interactionStore.reportWallpaper(wallpaper.value.id, {
      reason: reportForm.reason,
      detail: reportForm.detail
    })
    ElMessage.success('举报已提交，管理员将在后台尽快核实处理')
    reportVisible.value = false
  } catch (err) {
    ElMessage.error(err.message || '提交失败')
  } finally {
    reportSubmitting.value = false
  }
}

onMounted(loadDetail)
watch(() => route.params.id, loadDetail)
watch(() => wallpaperStore.dataVersion, loadDetail)
</script>

<style scoped>
.detail-page {
  padding-top: 24px;
}

.detail-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 18px;
}

.detail-status-tip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--sg-text-muted);
}

.detail-loading {
  padding: 28px;
}

.detail-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 390px;
  gap: 24px;
  align-items: start;
}

@media (max-width: 1120px) {
  .detail-layout {
    grid-template-columns: 1fr;
  }
}

.detail-media {
  overflow: hidden;
  padding: 16px;
}

.detail-image-wrap {
  position: relative;
  border-radius: var(--sg-radius-md);
  overflow: hidden;
  aspect-ratio: 16 / 9;
  background: #0a1020;
  border: 1px solid var(--sg-border);
}

.detail-el-image {
  width: 100%;
  height: 100%;
  display: block;
}

.detail-img-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: var(--sg-text-dim);
}

.zoom-hint {
  position: absolute;
  right: 12px;
  bottom: 12px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px;
  border-radius: 999px;
  font-size: 12px;
  color: #f1f5f9;
  background: rgba(11, 16, 32, 0.76);
  border: 1px solid rgba(255, 255, 255, 0.16);
  pointer-events: none;
}

.detail-desc-block {
  margin-top: 18px;
  padding: 4px 6px 2px;
}

.detail-desc-block h3 {
  margin: 0 0 8px;
  font-size: 15px;
  color: var(--sg-text-primary);
}

.detail-desc-block p {
  margin: 0;
  font-size: 14px;
  color: var(--sg-text-secondary);
  line-height: 1.7;
}

.detail-info {
  padding: 22px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.detail-badges {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}

.detail-cat-chip {
  padding: 2px 9px;
  border-radius: 6px;
  font-size: 12px;
  color: var(--sg-text-secondary);
  background: rgba(148, 163, 184, 0.1);
}

.detail-title {
  margin: 0;
  font-size: 22px;
  line-height: 1.3;
  color: var(--sg-text-primary);
}

.detail-author-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border-radius: var(--sg-radius-sm);
  background: rgba(10, 15, 29, 0.65);
  border: 1px solid var(--sg-border-subtle);
}

.author-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--sg-text-primary);
}

.author-date {
  font-size: 12px;
  color: var(--sg-text-dim);
}

.detail-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.btn-download {
  width: 100%;
  height: 44px;
  font-size: 15px;
}

.detail-sub-actions {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 10px;
}

.btn-fav.is-faved {
  border-color: var(--sg-gold-border);
  background: var(--sg-gold-soft);
  color: var(--sg-gold);
}

.detail-block {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.block-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--sg-text-muted);
}

.palette-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.palette-chip {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 5px 10px;
  border-radius: 8px;
  border: 1px solid var(--sg-border);
  background: rgba(10, 15, 29, 0.72);
  color: var(--sg-text-secondary);
  cursor: pointer;
  transition: border-color var(--sg-transition);
}

.palette-chip:hover {
  border-color: var(--sg-gold-border);
}

.swatch {
  width: 14px;
  height: 14px;
  border-radius: 4px;
  border: 1px solid rgba(255, 255, 255, 0.28);
}

.hex {
  font-size: 12px;
  font-family: var(--sg-font-mono);
}

.detail-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}

.spec-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}

.spec-item {
  padding: 10px 12px;
  border-radius: var(--sg-radius-sm);
  background: rgba(10, 15, 29, 0.65);
  border: 1px solid var(--sg-border-subtle);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.spec-item span {
  font-size: 11px;
  color: var(--sg-text-dim);
}

.spec-item strong {
  font-size: 13px;
  color: var(--sg-text-primary);
}

.similar-section {
  margin-top: 44px;
}
</style>
