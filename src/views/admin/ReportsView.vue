<template>
  <div class="reports-page">
    <div class="sg-page-header">
      <div>
        <h1 class="sg-page-title">举报处理</h1>
        <p class="sg-page-desc">受理社区用户提交的壁纸举报，支持直接下架涉事作品或填写核验说明予以忽略</p>
      </div>
    </div>

    <div class="status-tabs sg-panel">
      <button
        v-for="tab in tabs"
        :key="tab.value"
        type="button"
        class="status-tab"
        :class="{ 'is-active': activeStatus === tab.value }"
        @click="switchTab(tab.value)"
      >
        <span>{{ tab.label }}</span>
        <span class="tab-count sg-tabular">{{ counts[tab.value] ?? 0 }}</span>
      </button>
    </div>

    <div class="sg-panel">
      <el-table v-loading="loading" :data="items" empty-text="当前状态暂无举报记录">
        <el-table-column label="被举报壁纸" min-width="240">
          <template #default="{ row }">
            <div class="rep-cell">
              <div class="sg-thumb-sm">
                <SafeImage :src="row.wallpaperCover" :alt="row.wallpaperTitle" />
              </div>
              <div style="min-width: 0">
                <div class="rep-title sg-ellipsis">{{ row.wallpaperTitle }}</div>
                <div class="rep-sub">举报人：{{ row.reporterName }}</div>
              </div>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="举报原因" width="120">
          <template #default="{ row }">
            <el-tag type="danger" size="small" effect="plain">{{ row.reason }}</el-tag>
          </template>
        </el-table-column>

        <el-table-column prop="detail" label="说明详情" min-width="220">
          <template #default="{ row }">
            <span class="rep-detail">{{ row.detail }}</span>
          </template>
        </el-table-column>

        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <StatusBadge :status="row.status" kind="report" />
          </template>
        </el-table-column>

        <el-table-column label="举报时间" width="155">
          <template #default="{ row }">
            <span class="sg-tabular">{{ formatDateTime(row.createdAt) }}</span>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="160" fixed="right">
          <template #default="{ row }">
            <el-button
              v-if="row.status === 'pending'"
              size="small"
              type="primary"
              plain
              @click="openHandleDialog(row)"
            >
              处理
            </el-button>
            <el-tooltip v-else :content="row.handleRemark || '已处理'" placement="top">
              <span class="handled-text">{{ row.handleRemark ? '查看备注' : '已完成' }}</span>
            </el-tooltip>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- Handle Report Dialog -->
    <el-dialog v-model="dialogVisible" title="处理举报" width="480px">
      <div v-if="activeRow" class="handle-body">
        <div class="handle-summary">
          <strong>{{ activeRow.wallpaperTitle }}</strong>
          <p>原因：{{ activeRow.reason }} — {{ activeRow.detail }}</p>
        </div>

        <el-form label-position="top">
          <el-form-item label="处理方式">
            <el-radio-group v-model="handleAction">
              <el-radio value="offline">下架涉事壁纸并标记已处理</el-radio>
              <el-radio value="ignore">核验无违规，忽略举报</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="处理备注">
            <el-input
              v-model="handleRemark"
              type="textarea"
              :rows="3"
              maxlength="160"
              show-word-limit
              placeholder="填写核实结果与处理说明"
            />
          </el-form-item>
        </el-form>
      </div>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitHandle">确认处理</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import SafeImage from '@/components/SafeImage.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import { useAdminStore } from '@/stores/admin'
import { useWallpaperStore } from '@/stores/wallpaper'
import { formatDateTime } from '@/utils/format'

const adminStore = useAdminStore()
const wallpaperStore = useWallpaperStore()

const loading = ref(true)
const activeStatus = ref('all')
const items = ref([])
const counts = ref({ all: 0, pending: 0, resolved: 0, ignored: 0 })

const dialogVisible = ref(false)
const activeRow = ref(null)
const handleAction = ref('offline')
const handleRemark = ref('')
const submitting = ref(false)

const tabs = [
  { label: '全部', value: 'all' },
  { label: '待处理', value: 'pending' },
  { label: '已处理', value: 'resolved' },
  { label: '已忽略', value: 'ignored' }
]

async function fetchReports() {
  loading.value = true
  try {
    const res = await adminStore.getReports({ status: activeStatus.value })
    items.value = res.items
    counts.value = res.counts
  } finally {
    loading.value = false
  }
}

function switchTab(val) {
  activeStatus.value = val
  fetchReports()
}

function openHandleDialog(row) {
  activeRow.value = row
  handleAction.value = 'offline'
  handleRemark.value = ''
  dialogVisible.value = true
}

async function submitHandle() {
  if (!activeRow.value) return
  submitting.value = true
  try {
    await adminStore.handleReport(activeRow.value.id, {
      action: handleAction.value,
      remark: handleRemark.value.trim()
    })
    ElMessage.success(handleAction.value === 'offline' ? '举报已处理，涉事壁纸已下架' : '举报已忽略')
    dialogVisible.value = false
    fetchReports()
  } catch (err) {
    ElMessage.error(err.message || '处理失败')
  } finally {
    submitting.value = false
  }
}

onMounted(fetchReports)
watch(() => wallpaperStore.dataVersion, fetchReports)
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

.rep-cell {
  display: flex;
  align-items: center;
  gap: 12px;
}

.rep-title {
  font-weight: 500;
  color: var(--sg-text-primary);
}

.rep-sub {
  font-size: 12px;
  color: var(--sg-text-dim);
}

.rep-detail {
  font-size: 13px;
  color: var(--sg-text-secondary);
}

.handled-text {
  font-size: 12px;
  color: var(--sg-text-dim);
  cursor: help;
}

.handle-summary {
  padding: 12px;
  border-radius: var(--sg-radius-sm);
  background: rgba(10, 15, 29, 0.65);
  border: 1px solid var(--sg-border-subtle);
  margin-bottom: 16px;
}

.handle-summary p {
  margin: 6px 0 0;
  font-size: 13px;
  color: var(--sg-text-muted);
}
</style>
