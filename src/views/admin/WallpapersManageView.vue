<template>
  <div class="wp-manage-page">
    <div class="sg-page-header">
      <div>
        <h1 class="sg-page-title">壁纸管理</h1>
        <p class="sg-page-desc">管理全站壁纸的上下架状态、查看详情或执行删除操作</p>
      </div>
    </div>

    <div class="sg-filter-bar">
      <el-input
        v-model="query.q"
        placeholder="搜索标题或作者"
        clearable
        style="width: 240px"
        @keydown.enter="onSearch"
        @clear="onSearch"
      />
      <el-select v-model="query.status" placeholder="全部状态" clearable style="width: 140px" @change="onSearch">
        <el-option label="已通过" value="approved" />
        <el-option label="待审核" value="pending" />
        <el-option label="已驳回" value="rejected" />
        <el-option label="已下架" value="offline" />
      </el-select>
      <el-select v-model="query.categoryId" placeholder="全部分类" clearable style="width: 150px" @change="onSearch">
        <el-option v-for="c in wallpaperStore.categories" :key="c.id" :label="c.name" :value="c.id" />
      </el-select>
      <el-button type="primary" @click="onSearch">筛选</el-button>
      <el-button @click="resetQuery">重置</el-button>
    </div>

    <div class="sg-panel">
      <el-table v-loading="loading" :data="items" empty-text="没有匹配的壁纸">
        <el-table-column label="壁纸" min-width="260">
          <template #default="{ row }">
            <div class="wm-cell">
              <div class="sg-thumb-sm">
                <SafeImage :src="row.cover" :alt="row.title" />
              </div>
              <div style="min-width: 0">
                <div class="wm-title sg-ellipsis">{{ row.title }}</div>
                <div class="wm-sub">{{ row.resolution }} · {{ row.fileFormat }}</div>
              </div>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="authorName" label="作者" width="110" />
        <el-table-column prop="categoryName" label="分类" width="100" />

        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <StatusBadge :status="row.status" />
          </template>
        </el-table-column>

        <el-table-column label="下载 / 收藏" width="120">
          <template #default="{ row }">
            <span class="sg-tabular">{{ row.downloadCount }} / {{ row.favoriteCount }}</span>
          </template>
        </el-table-column>

        <el-table-column label="提交时间" width="155">
          <template #default="{ row }">
            <span class="sg-tabular">{{ formatDateTime(row.createdAt) }}</span>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="230" fixed="right">
          <template #default="{ row }">
            <el-button size="small" link type="primary" @click="$router.push(`/wallpapers/${row.id}`)">
              详情
            </el-button>
            <el-button
              v-if="row.status === 'approved'"
              size="small"
              link
              type="warning"
              @click="handleOffline(row)"
            >
              下架
            </el-button>
            <el-button
              v-if="row.status === 'offline'"
              size="small"
              link
              type="success"
              @click="handleRestore(row)"
            >
              重新上架
            </el-button>
            <el-button size="small" link type="danger" @click="handleDelete(row)">
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <div v-if="total > query.pageSize" class="sg-pagination-wrap">
        <el-pagination
          v-model:current-page="query.page"
          :page-size="query.pageSize"
          :total="total"
          background
          layout="prev, pager, next, total"
          @current-change="fetchList"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import SafeImage from '@/components/SafeImage.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import { useAdminStore } from '@/stores/admin'
import { useWallpaperStore } from '@/stores/wallpaper'
import { formatDateTime } from '@/utils/format'

const adminStore = useAdminStore()
const wallpaperStore = useWallpaperStore()

const loading = ref(true)
const items = ref([])
const total = ref(0)

const query = reactive({
  q: '',
  status: '',
  categoryId: '',
  page: 1,
  pageSize: 10
})

async function fetchList() {
  loading.value = true
  try {
    await wallpaperStore.loadMeta()
    const res = await adminStore.getWallpapers({ ...query })
    items.value = res.items
    total.value = res.total
  } finally {
    loading.value = false
  }
}

function onSearch() {
  query.page = 1
  fetchList()
}

function resetQuery() {
  query.q = ''
  query.status = ''
  query.categoryId = ''
  query.page = 1
  fetchList()
}

async function handleOffline(row) {
  try {
    const { value } = await ElMessageBox.prompt(
      `确认下架壁纸「${row.title}」吗？下架后前台将不再可见。`,
      '下架壁纸',
      {
        confirmButtonText: '确认下架',
        cancelButtonText: '取消',
        inputPlaceholder: '可选填写下架原因'
      }
    )
    await adminStore.auditWallpaper(row.id, {
      status: 'offline',
      reason: value || '管理员手动下架'
    })
    ElMessage.success('壁纸已下架')
    fetchList()
  } catch {
    // cancelled
  }
}

async function handleRestore(row) {
  try {
    await ElMessageBox.confirm(`确认重新上架「${row.title}」并在前台展示吗？`, '重新上架', {
      type: 'info',
      confirmButtonText: '确认上架',
      cancelButtonText: '取消'
    })
    await adminStore.auditWallpaper(row.id, {
      status: 'approved',
      remark: '管理员重新上架'
    })
    ElMessage.success('已重新上架')
    fetchList()
  } catch {
    // cancelled
  }
}

async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(`确认永久删除壁纸「${row.title}」吗？此操作无法撤销。`, '删除壁纸', {
      type: 'warning',
      confirmButtonText: '确认删除',
      cancelButtonText: '取消'
    })
    await wallpaperStore.deleteWallpaper(row.id)
    ElMessage.success('壁纸已删除')
    fetchList()
  } catch {
    // cancelled
  }
}

onMounted(fetchList)
watch(() => wallpaperStore.dataVersion, fetchList)
</script>

<style scoped>
.wm-cell {
  display: flex;
  align-items: center;
  gap: 12px;
}

.wm-title {
  font-weight: 500;
  color: var(--sg-text-primary);
}

.wm-sub {
  font-size: 12px;
  color: var(--sg-text-dim);
}
</style>
