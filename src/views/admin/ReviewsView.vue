<template>
  <div class="reviews-page">
    <div class="sg-page-header">
      <div>
        <h1 class="sg-page-title">审核中心</h1>
        <p class="sg-page-desc">复核创作者投稿壁纸的画质、尺寸与原创合规性，支持快捷驳回原因与批量通过</p>
      </div>
      <el-button
        v-if="activeStatus === 'pending' && selectedIds.length"
        type="primary"
        @click="handleBatchApprove"
      >
        <el-icon><Check /></el-icon>
        批量通过（{{ selectedIds.length }}）
      </el-button>
    </div>

    <div class="status-tabs sg-panel">
      <button
        v-for="tab in tabs"
        :key="tab.value"
        type="button"
        class="status-tab"
        :class="{ 'is-active': activeStatus === tab.value }"
        @click="switchStatus(tab.value)"
      >
        <span>{{ tab.label }}</span>
        <span class="tab-count sg-tabular">{{ counts[tab.value] ?? 0 }}</span>
      </button>
    </div>

    <div class="sg-panel">
      <el-table
        v-loading="loading"
        :data="items"
        empty-text="暂无相关审核记录"
        @selection-change="onSelectionChange"
      >
        <el-table-column v-if="activeStatus === 'pending'" type="selection" width="46" />

        <el-table-column label="壁纸作品" min-width="260">
          <template #default="{ row }">
            <div class="rev-cell">
              <div class="sg-thumb-sm" @click="openDrawer(row)" style="cursor: pointer">
                <SafeImage :src="row.cover" :alt="row.title" />
              </div>
              <div style="min-width: 0">
                <div class="rev-title sg-ellipsis" @click="openDrawer(row)">{{ row.title }}</div>
                <div class="rev-sub">{{ row.categoryName }} · {{ row.resolution }}</div>
              </div>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="authorName" label="上传者" width="120" />

        <el-table-column label="AI 风险等级" width="120">
          <template #default="{ row }">
            <span
              class="risk-pill"
              :style="getRiskStyle(row.aiSuggestion?.riskLevel)"
            >
              {{ getRiskLabel(row.aiSuggestion?.riskLevel) }}
            </span>
          </template>
        </el-table-column>

        <el-table-column label="状态" width="110">
          <template #default="{ row }">
            <StatusBadge :status="row.status" />
          </template>
        </el-table-column>

        <el-table-column label="提交时间" width="160">
          <template #default="{ row }">
            <span class="sg-tabular">{{ formatDateTime(row.createdAt) }}</span>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="130" fixed="right">
          <template #default="{ row }">
            <el-button size="small" type="primary" plain @click="openDrawer(row)">
              {{ row.status === 'pending' ? '审核' : '查看详情' }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- Audit History Logs -->
    <div class="sg-panel logs-panel">
      <div class="logs-head">
        <h3>近期审核记录</h3>
        <span class="chart-note">最近 20 条动作</span>
      </div>
      <div v-if="logs.length" class="logs-list">
        <div v-for="log in logs" :key="log.id" class="log-row">
          <StatusBadge :status="log.action" />
          <span class="log-title">{{ log.wallpaperTitle }}</span>
          <span class="log-remark sg-ellipsis">{{ log.remark }}</span>
          <span class="log-meta sg-tabular">{{ log.auditorName }} · {{ formatDateTime(log.createdAt) }}</span>
        </div>
      </div>
      <div v-else class="mini-empty">暂无审核历史</div>
    </div>

    <!-- Audit Drawer -->
    <el-drawer
      v-model="drawerVisible"
      :title="activeItem ? `审核详情：${activeItem.title}` : '审核详情'"
      size="540px"
    >
      <div v-if="activeItem" class="drawer-body">
        <div class="drawer-preview">
          <el-image
            :src="activeItem.original || activeItem.cover"
            :preview-src-list="[activeItem.original || activeItem.cover]"
            fit="cover"
            style="width: 100%; height: 100%"
            preview-teleported
          />
        </div>

        <div class="drawer-meta-grid">
          <div><span>作者</span><strong>{{ activeItem.authorName }}</strong></div>
          <div><span>分类</span><strong>{{ activeItem.categoryName }}</strong></div>
          <div><span>分辨率</span><strong class="sg-tabular">{{ activeItem.resolution }}</strong></div>
          <div><span>大小</span><strong class="sg-tabular">{{ formatFileSize(activeItem.fileSize) }}</strong></div>
          <div><span>格式</span><strong>{{ activeItem.fileFormat }}</strong></div>
          <div><span>状态</span><StatusBadge :status="activeItem.status" /></div>
        </div>

        <div class="drawer-block">
          <div class="block-title">标签与主色</div>
          <div class="tag-color-row">
            <el-tag v-for="t in activeItem.tags" :key="t" size="small" effect="plain"># {{ t }}</el-tag>
            <ColorDots :colors="activeItem.colors" :size="14" :max="4" />
          </div>
        </div>

        <div class="drawer-block">
          <div class="block-title">作品描述</div>
          <p class="block-text">{{ activeItem.description || '无描述' }}</p>
        </div>

        <div class="drawer-block ai-review-box">
          <div class="ai-head">
            <span>
              <el-icon><MagicStick /></el-icon>
              AI 辅助审核提示
            </span>
            <span class="risk-pill" :style="getRiskStyle(activeItem.aiSuggestion?.riskLevel)">
              {{ getRiskLabel(activeItem.aiSuggestion?.riskLevel) }}
            </span>
          </div>
          <p class="block-text">
            {{ activeItem.aiSuggestion?.summary || '暂未生成 AI 风险摘要。' }}
          </p>
        </div>

        <div v-if="activeItem.status === 'rejected' && activeItem.rejectReason" class="drawer-block reject-history">
          <div class="block-title">历史驳回原因</div>
          <p class="block-text">{{ activeItem.rejectReason }}</p>
        </div>

        <!-- Audit Form -->
        <div class="drawer-block audit-form">
          <div class="block-title">审核备注 / 驳回原因</div>
          <div class="quick-reasons">
            <button
              v-for="r in quickReasons"
              :key="r"
              type="button"
              class="sg-chip"
              @click="appendReason(r)"
            >
              + {{ r }}
            </button>
          </div>
          <el-input
            v-model="auditReason"
            type="textarea"
            :rows="3"
            maxlength="200"
            show-word-limit
            placeholder="通过时选填审核备注；驳回时必须填写具体原因"
          />

          <div class="drawer-actions">
            <el-button
              type="danger"
              plain
              :loading="submitting"
              @click="submitAudit('rejected')"
            >
              驳回作品
            </el-button>
            <el-button
              type="primary"
              :loading="submitting"
              @click="submitAudit('approved')"
            >
              审核通过并上线
            </el-button>
          </div>
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<script setup>
import { onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import SafeImage from '@/components/SafeImage.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import ColorDots from '@/components/ColorDots.vue'
import { useAdminStore } from '@/stores/admin'
import { useWallpaperStore } from '@/stores/wallpaper'
import { formatDateTime, formatFileSize, RISK_META } from '@/utils/format'

const route = useRoute()
const adminStore = useAdminStore()
const wallpaperStore = useWallpaperStore()

const loading = ref(true)
const activeStatus = ref('pending')
const items = ref([])
const logs = ref([])
const counts = ref({ pending: 0, approved: 0, rejected: 0, all: 0 })
const selectedIds = ref([])

const drawerVisible = ref(false)
const activeItem = ref(null)
const auditReason = ref('')
const submitting = ref(false)

const tabs = [
  { label: '待审核', value: 'pending' },
  { label: '已通过', value: 'approved' },
  { label: '已驳回', value: 'rejected' },
  { label: '全部', value: 'all' }
]

const quickReasons = ['版权风险', '画质不足', '尺寸不符', '内容违规', '重复投稿']

function getRiskLabel(level) {
  return (RISK_META[level || 'low'] || RISK_META.low).label
}

function getRiskStyle(level) {
  const m = RISK_META[level || 'low'] || RISK_META.low
  return { color: m.color, backgroundColor: m.bg }
}

async function fetchReviews() {
  loading.value = true
  try {
    const res = await adminStore.getReviews({ status: activeStatus.value })
    items.value = res.items
    counts.value = res.counts
    logs.value = res.logs || []

    if (route.query.focus) {
      const target = items.value.find((i) => String(i.id) === String(route.query.focus))
      if (target) openDrawer(target)
    }
  } finally {
    loading.value = false
  }
}

function switchStatus(status) {
  activeStatus.value = status
  selectedIds.value = []
  fetchReviews()
}

function onSelectionChange(rows) {
  selectedIds.value = rows.map((r) => r.id)
}

function openDrawer(item) {
  activeItem.value = item
  auditReason.value = item.status === 'rejected' ? item.rejectReason : ''
  drawerVisible.value = true
}

function appendReason(text) {
  if (!auditReason.value.includes(text)) {
    auditReason.value = auditReason.value ? `${auditReason.value}；${text}` : text
  }
}

async function submitAudit(status) {
  if (!activeItem.value) return
  if (status === 'rejected' && !auditReason.value.trim()) {
    ElMessage.warning('驳回作品时必须填写驳回原因')
    return
  }
  submitting.value = true
  try {
    await adminStore.auditWallpaper(activeItem.value.id, {
      status,
      reason: status === 'rejected' ? auditReason.value.trim() : '',
      remark: auditReason.value.trim()
    })
    ElMessage.success(status === 'approved' ? '审核已通过，壁纸已在前台上线' : '已驳回该作品并记录原因')
    drawerVisible.value = false
    fetchReviews()
  } catch (err) {
    ElMessage.error(err.message || '操作失败')
  } finally {
    submitting.value = false
  }
}

async function handleBatchApprove() {
  if (!selectedIds.value.length) return
  try {
    await ElMessageBox.confirm(`确认批量通过选中的 ${selectedIds.value.length} 张待审核壁纸吗？`, '批量审核通过', {
      type: 'warning',
      confirmButtonText: '确认通过',
      cancelButtonText: '取消'
    })
    const res = await adminStore.batchApprove(selectedIds.value)
    ElMessage.success(`已批量通过 ${res.count} 张壁纸`)
    selectedIds.value = []
    fetchReviews()
  } catch {
    // cancelled
  }
}

onMounted(fetchReviews)
watch(() => wallpaperStore.dataVersion, fetchReviews)
</script>

<style scoped>
.status-tabs {
  display: flex;
  gap: 8px;
  padding: 10px 12px;
  margin-bottom: 18px;
}

.status-tab {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  border-radius: var(--sg-radius-sm);
  border: 1px solid transparent;
  background: transparent;
  color: var(--sg-text-muted);
  font-size: 13px;
  cursor: pointer;
}

.status-tab.is-active {
  color: var(--sg-gold);
  background: var(--sg-gold-soft);
  border-color: var(--sg-gold-border);
  font-weight: 600;
}

.tab-count {
  padding: 0 6px;
  border-radius: 999px;
  font-size: 11px;
  background: rgba(148, 163, 184, 0.14);
}

.rev-cell {
  display: flex;
  align-items: center;
  gap: 12px;
}

.rev-title {
  font-weight: 500;
  color: var(--sg-text-primary);
  cursor: pointer;
}

.rev-title:hover {
  color: var(--sg-gold);
}

.rev-sub {
  font-size: 12px;
  color: var(--sg-text-dim);
}

.risk-pill {
  display: inline-flex;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
}

.logs-panel {
  margin-top: 18px;
}

.logs-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.logs-head h3 {
  margin: 0;
  font-size: 15px;
  color: var(--sg-text-primary);
}

.chart-note {
  font-size: 12px;
  color: var(--sg-text-dim);
}

.logs-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.log-row {
  display: grid;
  grid-template-columns: 78px 180px minmax(0, 1fr) 210px;
  gap: 12px;
  align-items: center;
  padding: 8px 10px;
  border-radius: 8px;
  background: rgba(10, 15, 29, 0.45);
  font-size: 12px;
}

@media (max-width: 1100px) {
  .log-row {
    grid-template-columns: 78px 1fr;
  }
}

.log-title {
  color: var(--sg-text-primary);
  font-weight: 500;
}

.log-remark {
  color: var(--sg-text-muted);
}

.log-meta {
  color: var(--sg-text-dim);
  text-align: right;
}

.drawer-body {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.drawer-preview {
  width: 100%;
  aspect-ratio: 16 / 9;
  border-radius: var(--sg-radius-md);
  overflow: hidden;
  border: 1px solid var(--sg-border);
  background: #0a1020;
}

.drawer-meta-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  padding: 12px;
  border-radius: var(--sg-radius-sm);
  background: rgba(10, 15, 29, 0.65);
  border: 1px solid var(--sg-border-subtle);
}

.drawer-meta-grid > div {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.drawer-meta-grid span {
  font-size: 11px;
  color: var(--sg-text-dim);
}

.drawer-meta-grid strong {
  font-size: 13px;
  color: var(--sg-text-primary);
}

.drawer-block {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.block-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--sg-text-secondary);
}

.block-text {
  margin: 0;
  font-size: 13px;
  color: var(--sg-text-secondary);
  line-height: 1.6;
}

.tag-color-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.ai-review-box {
  padding: 12px 14px;
  border-radius: var(--sg-radius-sm);
  background: rgba(88, 224, 194, 0.06);
  border: 1px solid rgba(88, 224, 194, 0.24);
}

.ai-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 13px;
  font-weight: 600;
  color: var(--sg-cyan);
}

.ai-head > span:first-child {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.reject-history {
  padding: 12px;
  border-radius: var(--sg-radius-sm);
  background: rgba(240, 110, 122, 0.1);
  border: 1px solid rgba(240, 110, 122, 0.26);
}

.quick-reasons {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.drawer-actions {
  display: grid;
  grid-template-columns: 1fr 1.4fr;
  gap: 10px;
  margin-top: 6px;
}

.mini-empty {
  padding: 20px;
  text-align: center;
  color: var(--sg-text-dim);
}
</style>
