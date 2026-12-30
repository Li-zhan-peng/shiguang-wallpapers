<template>
  <div class="my-works-page">
    <div class="sg-page-header">
      <div>
        <h1 class="sg-page-title">我的作品</h1>
        <p class="sg-page-desc">查看投稿审核进度、驳回原因及作品数据表现</p>
      </div>
      <router-link v-if="userStore.canUpload" to="/user/upload">
        <el-button type="primary">
          <el-icon><Upload /></el-icon>
          <span>上传新壁纸</span>
        </el-button>
      </router-link>
    </div>

    <!-- Status Tabs -->
    <div class="status-tabs sg-panel">
      <button
        v-for="tab in statusTabs"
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

    <div v-if="loading" class="sg-panel">
      <el-skeleton :rows="6" animated />
    </div>

    <div v-else-if="works.length" class="works-list">
      <div v-for="item in works" :key="item.id" class="work-item sg-panel">
        <div class="work-thumb" @click="goDetail(item)">
          <SafeImage :src="item.cover" :alt="item.title" />
        </div>

        <div class="work-body">
          <div class="work-head">
            <h3 class="work-title sg-ellipsis" @click="goDetail(item)">{{ item.title }}</h3>
            <StatusBadge :status="item.status" />
          </div>

          <div class="work-meta sg-tabular">
            <span>{{ item.categoryName }}</span>
            <span>·</span>
            <span>{{ item.resolution }}</span>
            <span>·</span>
            <span>提交于 {{ formatDateTime(item.createdAt) }}</span>
            <span>·</span>
            <span>下载 {{ item.downloadCount }}</span>
            <span>·</span>
            <span>收藏 {{ item.favoriteCount }}</span>
          </div>

          <div v-if="item.status === 'rejected' && item.rejectReason" class="work-reason is-reject">
            <el-icon><WarningFilled /></el-icon>
            <span><strong>驳回原因：</strong>{{ item.rejectReason }}</span>
          </div>

          <div v-else-if="item.status === 'offline' && item.auditRemark" class="work-reason is-offline">
            <el-icon><InfoFilled /></el-icon>
            <span><strong>下架说明：</strong>{{ item.auditRemark }}</span>
          </div>

          <div v-else-if="item.status === 'pending'" class="work-reason is-pending">
            <el-icon><Clock /></el-icon>
            <span>等待管理员审核，通过后将自动在首页和壁纸广场展示（当前仅本人可见）。</span>
          </div>
        </div>

        <div class="work-actions">
          <el-button size="small" @click="goDetail(item)">
            查看
          </el-button>
          <el-button
            v-if="item.status === 'rejected'"
            size="small"
            type="primary"
            plain
            @click="openEdit(item)"
          >
            修改后重新提交
          </el-button>
          <el-button
            v-if="item.status !== 'approved'"
            size="small"
            type="danger"
            plain
            @click="handleDelete(item)"
          >
            删除
          </el-button>
        </div>
      </div>
    </div>

    <EmptyState
      v-else
      icon="Picture"
      title="当前分类下暂无作品"
      description="上传你的第一张原创横屏壁纸，开启创作者之旅。"
    >
      <router-link v-if="userStore.canUpload" to="/user/upload">
        <el-button type="primary">去上传壁纸</el-button>
      </router-link>
    </EmptyState>

    <!-- Edit Rejected Wallpaper Dialog -->
    <el-dialog
      v-model="editVisible"
      title="修改作品并重新提交审核"
      width="1020px"
      top="5vh"
      destroy-on-close
    >
      <WallpaperForm
        v-if="editingItem"
        :categories="wallpaperStore.categories"
        :tags="wallpaperStore.tags"
        :initial-data="editingItem"
        :submitting="editSubmitting"
        :show-cancel="true"
        submit-text="重新提交审核"
        @cancel="editVisible = false"
        @submit="handleResubmit"
      />
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import SafeImage from '@/components/SafeImage.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import EmptyState from '@/components/EmptyState.vue'
import WallpaperForm from '@/components/WallpaperForm.vue'
import { useUserStore } from '@/stores/user'
import { useWallpaperStore } from '@/stores/wallpaper'
import { useInteractionStore } from '@/stores/interaction'
import { formatDateTime } from '@/utils/format'

const router = useRouter()
const userStore = useUserStore()
const wallpaperStore = useWallpaperStore()
const interactionStore = useInteractionStore()

const loading = ref(true)
const activeStatus = ref('all')
const works = ref([])
const counts = ref({ all: 0, pending: 0, approved: 0, rejected: 0, offline: 0 })

const editVisible = ref(false)
const editingItem = ref(null)
const editSubmitting = ref(false)

const statusTabs = [
  { label: '全部', value: 'all' },
  { label: '待审核', value: 'pending' },
  { label: '已通过', value: 'approved' },
  { label: '已驳回', value: 'rejected' },
  { label: '已下架', value: 'offline' }
]

async function fetchWorks() {
  loading.value = true
  try {
    await wallpaperStore.loadMeta()
    const res = await interactionStore.getMyWorks({ status: activeStatus.value })
    works.value = res.items
    counts.value = res.counts
  } finally {
    loading.value = false
  }
}

function switchTab(val) {
  activeStatus.value = val
  fetchWorks()
}

function goDetail(item) {
  router.push(`/wallpapers/${item.id}`)
}

function openEdit(item) {
  editingItem.value = { ...item }
  editVisible.value = true
}

async function handleResubmit(payload) {
  if (!editingItem.value) return
  editSubmitting.value = true
  try {
    await wallpaperStore.updateWallpaper(editingItem.value.id, { ...payload, resubmit: true })
    ElMessage.success('已重新提交审核，请耐心等待管理员处理')
    editVisible.value = false
    editingItem.value = null
    activeStatus.value = 'pending'
    fetchWorks()
  } catch (err) {
    ElMessage.error(err.message || '重新提交失败')
  } finally {
    editSubmitting.value = false
  }
}

async function handleDelete(item) {
  try {
    await ElMessageBox.confirm(`确认删除作品「${item.title}」吗？删除后无法恢复。`, '删除确认', {
      type: 'warning',
      confirmButtonText: '确认删除',
      cancelButtonText: '取消'
    })
    await wallpaperStore.deleteWallpaper(item.id)
    ElMessage.success('作品已删除')
    fetchWorks()
  } catch {
    // cancelled
  }
}

onMounted(fetchWorks)
watch(() => wallpaperStore.dataVersion, fetchWorks)
</script>

<style scoped>
.status-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px;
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
  font-weight: 500;
  cursor: pointer;
  transition: all var(--sg-transition);
}

.status-tab:hover {
  color: var(--sg-text-primary);
  background: rgba(148, 163, 184, 0.08);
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

.works-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.work-item {
  display: grid;
  grid-template-columns: 192px minmax(0, 1fr) auto;
  gap: 18px;
  align-items: center;
  padding: 16px;
}

@media (max-width: 1024px) {
  .work-item {
    grid-template-columns: 1fr;
  }
}

.work-thumb {
  width: 192px;
  aspect-ratio: 16 / 9;
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid var(--sg-border);
  cursor: pointer;
}

.work-body {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.work-head {
  display: flex;
  align-items: center;
  gap: 10px;
}

.work-title {
  margin: 0;
  font-size: 16px;
  color: var(--sg-text-primary);
  cursor: pointer;
}

.work-title:hover {
  color: var(--sg-gold);
}

.work-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 12px;
  color: var(--sg-text-muted);
}

.work-reason {
  display: inline-flex;
  align-items: flex-start;
  gap: 6px;
  padding: 8px 12px;
  border-radius: 8px;
  font-size: 12px;
  line-height: 1.5;
}

.work-reason.is-reject {
  color: #fda4af;
  background: rgba(240, 110, 122, 0.12);
  border: 1px solid rgba(240, 110, 122, 0.28);
}

.work-reason.is-offline {
  color: var(--sg-text-secondary);
  background: rgba(148, 163, 184, 0.1);
  border: 1px solid var(--sg-border);
}

.work-reason.is-pending {
  color: var(--sg-gold);
  background: rgba(246, 199, 106, 0.08);
  border: 1px solid rgba(246, 199, 106, 0.2);
}

.work-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: stretch;
}
</style>
