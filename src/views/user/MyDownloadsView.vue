<template>
  <div class="my-downloads-page">
    <div class="sg-page-header">
      <div>
        <h1 class="sg-page-title">我的下载</h1>
        <p class="sg-page-desc">按时间倒序展示你的原图下载历史（共 {{ total }} 条记录）</p>
      </div>
    </div>

    <div class="sg-panel">
      <el-table v-loading="loading" :data="items" empty-text="暂无下载记录">
        <el-table-column label="壁纸" min-width="260">
          <template #default="{ row }">
            <div class="dl-cell">
              <div class="sg-thumb-sm" @click="goDetail(row.wallpaper.id)" style="cursor: pointer">
                <SafeImage :src="row.wallpaper.cover" :alt="row.wallpaper.title" />
              </div>
              <div class="dl-title-wrap">
                <div class="dl-title sg-ellipsis" @click="goDetail(row.wallpaper.id)">
                  {{ row.wallpaper.title }}
                </div>
                <div class="dl-cat">{{ row.wallpaper.categoryName }}</div>
              </div>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="分辨率" width="130">
          <template #default="{ row }">
            <span class="sg-tabular">{{ row.wallpaper.resolution }}</span>
          </template>
        </el-table-column>

        <el-table-column label="文件大小" width="120">
          <template #default="{ row }">
            <span class="sg-tabular">{{ formatFileSize(row.wallpaper.fileSize) }}</span>
          </template>
        </el-table-column>

        <el-table-column label="下载时间" width="170">
          <template #default="{ row }">
            <span class="sg-tabular">{{ formatDateTime(row.downloadedAt) }}</span>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button size="small" type="primary" plain @click="redownload(row.wallpaper)">
              再次下载
            </el-button>
            <el-button size="small" @click="goDetail(row.wallpaper.id)">详情</el-button>
          </template>
        </el-table-column>
      </el-table>

      <EmptyState
        v-if="!loading && !items.length"
        icon="Download"
        title="还没有下载记录"
        description="去发现页挑选一张喜欢的 4K 桌面壁纸并下载吧。"
        style="margin-top: 16px"
      >
        <router-link to="/wallpapers">
          <el-button type="primary">去壁纸广场</el-button>
        </router-link>
      </EmptyState>

      <div v-if="total > pageSize" class="sg-pagination-wrap">
        <el-pagination
          v-model:current-page="page"
          :page-size="pageSize"
          :total="total"
          background
          layout="prev, pager, next, total"
          @current-change="fetchDownloads"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import SafeImage from '@/components/SafeImage.vue'
import EmptyState from '@/components/EmptyState.vue'
import { useInteractionStore } from '@/stores/interaction'
import { useWallpaperStore } from '@/stores/wallpaper'
import { formatDateTime, formatFileSize } from '@/utils/format'

const router = useRouter()
const interactionStore = useInteractionStore()
const wallpaperStore = useWallpaperStore()

const loading = ref(true)
const items = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)

async function fetchDownloads() {
  loading.value = true
  try {
    const res = await interactionStore.getMyDownloads({ page: page.value, pageSize: pageSize.value })
    items.value = res.items
    total.value = res.total
  } finally {
    loading.value = false
  }
}

function goDetail(id) {
  router.push(`/wallpapers/${id}`)
}

async function redownload(wp) {
  try {
    await interactionStore.downloadWallpaper(wp)
    ElMessage.success(`已重新下载「${wp.title}」`)
    fetchDownloads()
  } catch (err) {
    ElMessage.error(err.message || '下载失败')
  }
}

onMounted(fetchDownloads)
watch(() => wallpaperStore.dataVersion, fetchDownloads)
</script>

<style scoped>
.dl-cell {
  display: flex;
  align-items: center;
  gap: 12px;
}

.dl-title-wrap {
  min-width: 0;
}

.dl-title {
  font-size: 14px;
  font-weight: 500;
  color: var(--sg-text-primary);
  cursor: pointer;
}

.dl-title:hover {
  color: var(--sg-gold);
}

.dl-cat {
  font-size: 12px;
  color: var(--sg-text-dim);
  margin-top: 2px;
}
</style>
