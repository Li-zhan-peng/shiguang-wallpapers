<template>
  <div class="sg-container plaza-page">
    <!-- Search Bar -->
    <div class="plaza-search-card sg-glass-card">
      <div class="plaza-search-row">
        <el-input
          v-model="filters.q"
          size="large"
          clearable
          class="plaza-search-input"
          :placeholder="filters.aiMode ? '输入自然语言描述，如：深蓝色极简 4K 程序员桌面壁纸' : '搜索壁纸标题、标签、作者或描述'"
          @keydown.enter="applySearch"
          @clear="applySearch"
        >
          <template #prefix>
            <el-icon><MagicStick v-if="filters.aiMode" /><Search v-else /></el-icon>
          </template>
        </el-input>

        <el-button
          size="large"
          :class="filters.aiMode ? 'sg-btn-cyan' : ''"
          @click="toggleAiMode"
        >
          <el-icon><MagicStick /></el-icon>
          <span>{{ filters.aiMode ? 'AI 模式已开启' : 'AI 自然语言搜索' }}</span>
        </el-button>

        <el-button type="primary" size="large" @click="applySearch">
          搜索
        </el-button>
      </div>

      <!-- AI Parsed Intent Banner -->
      <div v-if="filters.aiMode && aiParsed" class="ai-parsed-bar">
        <span class="ai-parsed-label">
          <el-icon :size="14"><MagicStick /></el-icon>
          AI 已理解：
        </span>
        <div class="ai-parsed-tags">
          <el-tag v-for="kw in aiParsed.keywords" :key="`kw-${kw}`" size="small" effect="plain">
            关键词：{{ kw }}
          </el-tag>
          <el-tag v-for="c in aiParsed.colors" :key="`c-${c}`" size="small" type="success" effect="plain">
            色调：{{ c }}
          </el-tag>
          <el-tag v-for="cat in aiParsed.categories" :key="`cat-${cat}`" size="small" type="warning" effect="plain">
            分类：{{ cat }}
          </el-tag>
          <el-tag v-if="aiParsed.minResolution" size="small" type="danger" effect="plain">
            最低分辨率：{{ aiParsed.minResolution }}
          </el-tag>
        </div>
        <span class="ai-parsed-hint">演示 Mock 解析 · 接口预留 POST /ai/search</span>
      </div>

      <!-- Filter Rows -->
      <div class="filter-rows">
        <div class="filter-row">
          <span class="filter-label">分类</span>
          <div class="filter-options">
            <button
              type="button"
              class="sg-chip"
              :class="{ 'is-active': !filters.categoryId }"
              @click="setFilter('categoryId', '')"
            >
              全部
            </button>
            <button
              v-for="cat in wallpaperStore.categories"
              :key="cat.id"
              type="button"
              class="sg-chip"
              :class="{ 'is-active': String(filters.categoryId) === String(cat.id) }"
              @click="setFilter('categoryId', cat.id)"
            >
              <span class="mini-dot" :style="{ backgroundColor: cat.color }" />
              {{ cat.name }}
            </button>
          </div>
        </div>

        <div class="filter-row">
          <span class="filter-label">主色</span>
          <div class="filter-options">
            <button
              type="button"
              class="sg-chip"
              :class="{ 'is-active': !filters.color }"
              @click="setFilter('color', '')"
            >
              全部
            </button>
            <button
              v-for="c in COLOR_PALETTE_OPTIONS"
              :key="c.key"
              type="button"
              class="sg-chip"
              :class="{ 'is-active': filters.color === c.key }"
              @click="setFilter('color', c.key)"
            >
              <span class="mini-dot" :style="{ backgroundColor: c.hex }" />
              {{ c.label }}
            </button>
          </div>
        </div>

        <div class="filter-row">
          <span class="filter-label">标签</span>
          <div class="filter-options">
            <button
              v-for="t in wallpaperStore.tags"
              :key="t.id"
              type="button"
              class="sg-chip is-cyan"
              :class="{ 'is-active': filters.tags.includes(t.name) }"
              @click="toggleTag(t.name)"
            >
              # {{ t.name }}
            </button>
          </div>
        </div>

        <div class="filter-row filter-row--bottom">
          <div class="filter-pair">
            <span class="filter-label">分辨率</span>
            <div class="filter-options">
              <button
                v-for="res in resolutionOptions"
                :key="res.value"
                type="button"
                class="sg-chip"
                :class="{ 'is-active': filters.resolution === res.value }"
                @click="setFilter('resolution', res.value)"
              >
                {{ res.label }}
              </button>
            </div>
          </div>

          <div class="filter-pair">
            <span class="filter-label">排序</span>
            <el-radio-group v-model="filters.sort" size="small" @change="applySearch">
              <el-radio-button value="latest">最新</el-radio-button>
              <el-radio-button value="downloads">下载最多</el-radio-button>
              <el-radio-button value="favorites">收藏最多</el-radio-button>
            </el-radio-group>
            <el-button size="small" text @click="resetFilters">
              <el-icon><RefreshLeft /></el-icon>
              重置筛选
            </el-button>
          </div>
        </div>
      </div>
    </div>

    <!-- Results Header -->
    <div class="results-bar">
      <div class="results-count">
        共找到 <strong class="sg-tabular">{{ total }}</strong> 张已通过审核的桌面壁纸
      </div>
    </div>

    <!-- Grid -->
    <WallpaperSkeleton v-if="loading" :count="12" :cols="4" />
    <div v-else-if="list.length" class="sg-wallpaper-grid">
      <WallpaperCard v-for="item in list" :key="item.id" :wallpaper="item" />
    </div>
    <EmptyState
      v-else
      icon="Search"
      title="没有找到符合条件的壁纸"
      description="可以尝试减少筛选条件、切换为更宽泛的关键词，或点击下方重置筛选。"
    >
      <el-button type="primary" plain @click="resetFilters">重置全部筛选</el-button>
    </EmptyState>

    <div v-if="total > filters.pageSize" class="sg-pagination-wrap">
      <el-pagination
        v-model:current-page="filters.page"
        :page-size="filters.pageSize"
        :total="total"
        background
        layout="prev, pager, next, total"
        @current-change="onPageChange"
      />
    </div>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import WallpaperCard from '@/components/WallpaperCard.vue'
import WallpaperSkeleton from '@/components/WallpaperSkeleton.vue'
import EmptyState from '@/components/EmptyState.vue'
import { useWallpaperStore } from '@/stores/wallpaper'
import { COLOR_PALETTE_OPTIONS } from '@/utils/format'

const route = useRoute()
const router = useRouter()
const wallpaperStore = useWallpaperStore()

const loading = ref(true)
const list = ref([])
const total = ref(0)
const aiParsed = ref(null)

const resolutionOptions = [
  { label: '全部', value: '' },
  { label: '1920×1080+', value: '1920×1080' },
  { label: '2560×1440+', value: '2560×1440' },
  { label: '3840×2160 (4K)', value: '3840×2160' }
]

const filters = reactive({
  q: '',
  categoryId: '',
  color: '',
  tags: [],
  resolution: '',
  sort: 'latest',
  aiMode: false,
  page: 1,
  pageSize: 12
})

function syncFromRoute() {
  const query = route.query
  filters.q = typeof query.q === 'string' ? query.q : ''
  filters.categoryId = query.categoryId ? String(query.categoryId) : ''
  filters.color = typeof query.color === 'string' ? query.color : ''
  filters.tags = typeof query.tags === 'string' && query.tags
    ? query.tags.split(',').filter(Boolean)
    : []
  filters.resolution = typeof query.resolution === 'string' ? query.resolution : ''
  filters.sort = typeof query.sort === 'string' ? query.sort : 'latest'
  filters.aiMode = query.ai === '1'
  filters.page = Math.max(1, Number(query.page) || 1)
}

function pushQueryToRoute() {
  const query = {}
  if (filters.q.trim()) query.q = filters.q.trim()
  if (filters.categoryId) query.categoryId = filters.categoryId
  if (filters.color) query.color = filters.color
  if (filters.tags.length) query.tags = filters.tags.join(',')
  if (filters.resolution) query.resolution = filters.resolution
  if (filters.sort && filters.sort !== 'latest') query.sort = filters.sort
  if (filters.aiMode) query.ai = '1'
  if (filters.page > 1) query.page = String(filters.page)
  router.replace({ path: '/wallpapers', query })
}

async function fetchList() {
  loading.value = true
  try {
    await wallpaperStore.loadMeta()
    const res = await wallpaperStore.getWallpapers({
      q: filters.q,
      categoryId: filters.categoryId,
      color: filters.color,
      tags: filters.tags,
      resolution: filters.resolution,
      sort: filters.sort,
      aiMode: filters.aiMode,
      page: filters.page,
      pageSize: filters.pageSize
    })
    list.value = res.items
    total.value = res.total
    aiParsed.value = res.aiParsed || null
  } finally {
    loading.value = false
  }
}

function applySearch() {
  filters.page = 1
  pushQueryToRoute()
}

function toggleAiMode() {
  filters.aiMode = !filters.aiMode
  filters.page = 1
  pushQueryToRoute()
}

function setFilter(key, val) {
  filters[key] = filters[key] === val ? '' : val
  filters.page = 1
  pushQueryToRoute()
}

function toggleTag(name) {
  const idx = filters.tags.indexOf(name)
  if (idx !== -1) filters.tags.splice(idx, 1)
  else filters.tags.push(name)
  filters.page = 1
  pushQueryToRoute()
}

function onPageChange(p) {
  filters.page = p
  pushQueryToRoute()
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function resetFilters() {
  filters.q = ''
  filters.categoryId = ''
  filters.color = ''
  filters.tags = []
  filters.resolution = ''
  filters.sort = 'latest'
  filters.aiMode = false
  filters.page = 1
  pushQueryToRoute()
}

onMounted(() => {
  syncFromRoute()
  fetchList()
})

watch(
  () => route.query,
  () => {
    syncFromRoute()
    fetchList()
  }
)

watch(() => wallpaperStore.dataVersion, fetchList)
</script>

<style scoped>
.plaza-page {
  padding-top: 26px;
}

.plaza-search-card {
  padding: 20px;
  margin-bottom: 22px;
}

.plaza-search-row {
  display: flex;
  gap: 12px;
  align-items: center;
}

.plaza-search-input {
  flex: 1;
}

.ai-parsed-bar {
  margin-top: 14px;
  padding: 10px 14px;
  border-radius: var(--sg-radius-sm);
  background: rgba(88, 224, 194, 0.08);
  border: 1px solid rgba(88, 224, 194, 0.28);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.ai-parsed-label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  font-weight: 600;
  color: var(--sg-cyan);
}

.ai-parsed-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.ai-parsed-hint {
  margin-left: auto;
  font-size: 11px;
  color: var(--sg-text-dim);
}

.filter-rows {
  margin-top: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-top: 16px;
  border-top: 1px solid var(--sg-border-subtle);
}

.filter-row {
  display: flex;
  align-items: flex-start;
  gap: 14px;
}

.filter-row--bottom {
  justify-content: space-between;
  flex-wrap: wrap;
  align-items: center;
}

.filter-pair {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.filter-label {
  width: 44px;
  flex-shrink: 0;
  font-size: 12px;
  color: var(--sg-text-dim);
  padding-top: 5px;
}

.filter-row--bottom .filter-label {
  padding-top: 0;
  width: auto;
}

.filter-options {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.mini-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.28);
}

.results-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
  font-size: 13px;
  color: var(--sg-text-muted);
}

.results-count strong {
  color: var(--sg-gold);
}
</style>
