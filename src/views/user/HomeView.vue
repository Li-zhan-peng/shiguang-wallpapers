<template>
  <div class="home-page">
    <!-- Hero Gallery Section -->
    <section class="hero-section">
      <div class="hero-backdrop" :style="{ backgroundImage: heroBackdropUrl }"></div>
      <div class="hero-scrim"></div>
      <div class="sg-container hero-inner">
        <div class="hero-badge">
          <el-icon :size="14"><MagicStick /></el-icon>
          <span>AI 原创桌面壁纸共创画廊 · 精选 4K 横屏视觉</span>
        </div>

        <h1 class="hero-title">
          把每一次点亮屏幕，<br />
          变成一次<span>沉浸式数字艺术</span>漫游
        </h1>
        <p class="hero-subtitle">
          汇集自然光影、极简几何、极客桌面与国风插画。支持自然语言 AI 灵感检索、创作者共创投稿与精细审核机制。
        </p>

        <form class="hero-search-bar" @submit.prevent="handleHeroSearch(false)">
          <el-icon class="search-icon" :size="20"><Search /></el-icon>
          <input
            v-model="searchQuery"
            type="text"
            class="hero-search-input"
            placeholder="试试：深蓝色极简 4K 程序员桌面壁纸"
          />
          <button
            type="button"
            class="hero-ai-btn"
            title="使用 AI 自然语言解析搜索意图"
            @click="handleHeroSearch(true)"
          >
            <el-icon :size="15"><MagicStick /></el-icon>
            <span>AI 搜索</span>
          </button>
          <button type="submit" class="hero-submit-btn">探索</button>
        </form>

        <div class="hero-prompts">
          <span class="prompt-label">灵感试搜：</span>
          <button
            v-for="tip in quickPrompts"
            :key="tip"
            type="button"
            class="prompt-chip"
            @click="runQuickPrompt(tip)"
          >
            {{ tip }}
          </button>
        </div>

        <div class="hero-stats">
          <div class="stat-pill">
            <span class="num sg-tabular">{{ approvedTotal }}</span>
            <span class="txt">已上线精品</span>
          </div>
          <div class="stat-divider" />
          <div class="stat-pill">
            <span class="num sg-tabular">{{ wallpaperStore.categories.length || 8 }}</span>
            <span class="txt">美学主题分类</span>
          </div>
          <div class="stat-divider" />
          <div class="stat-pill">
            <span class="num sg-tabular">4K UHD</span>
            <span class="txt">宽屏原图直出</span>
          </div>
        </div>
      </div>
    </section>

    <div class="sg-container home-content">
      <!-- Category Quick Access -->
      <section class="sg-section">
        <div class="cat-strip">
          <router-link
            v-for="cat in wallpaperStore.categories"
            :key="cat.id"
            :to="{ path: '/wallpapers', query: { categoryId: cat.id } }"
            class="cat-card"
          >
            <span class="cat-icon-box" :style="{ backgroundColor: `${cat.color}1E`, color: cat.color, borderColor: `${cat.color}42` }">
              <el-icon :size="18"><component :is="cat.icon || 'Picture'" /></el-icon>
            </span>
            <div class="cat-info">
              <div class="cat-name">{{ cat.name }}</div>
              <div class="cat-count sg-tabular">{{ cat.approvedCount || 0 }} 张精选</div>
            </div>
          </router-link>
        </div>
      </section>

      <!-- Hot Wallpapers + Download Ranking -->
      <section class="sg-section hot-layout">
        <div class="hot-main">
          <div class="sg-section-header">
            <div>
              <h2 class="sg-section-title">
                <span class="accent-bar" />
                <span>热门壁纸</span>
              </h2>
              <p class="sg-section-subtitle">社区近期高下载与高收藏桌面精选</p>
            </div>
            <router-link to="/wallpapers" class="sg-more-link">
              查看全部
              <el-icon><ArrowRight /></el-icon>
            </router-link>
          </div>

          <WallpaperSkeleton v-if="loading" :count="6" :cols="3" />
          <div v-else-if="hotWallpapers.length" class="sg-wallpaper-grid sg-wallpaper-grid--3">
            <WallpaperCard
              v-for="item in hotWallpapers"
              :key="item.id"
              :wallpaper="item"
              @favorite-changed="loadRecommendations"
            />
          </div>
          <EmptyState
            v-else
            title="暂无已上线的壁纸"
            description="等待管理员审核通过作品后将在这里展示"
          />
        </div>

        <aside class="rank-panel sg-glass-card">
          <div class="rank-header">
            <div class="rank-title">
              <el-icon color="#F6C76A" :size="18"><Trophy /></el-icon>
              <span>热门下载榜</span>
            </div>
            <router-link to="/wallpapers?sort=downloads" class="sg-more-link">TOP 6</router-link>
          </div>

          <div v-if="loading" class="rank-skeleton">
            <el-skeleton :rows="6" animated />
          </div>
          <div v-else class="rank-list">
            <router-link
              v-for="(item, idx) in topDownloads"
              :key="item.id"
              :to="`/wallpapers/${item.id}`"
              class="rank-item"
            >
              <span class="rank-no" :class="`is-top-${idx + 1}`">{{ idx + 1 }}</span>
              <div class="rank-thumb">
                <SafeImage :src="item.cover" :alt="item.title" />
              </div>
              <div class="rank-info">
                <div class="rank-name sg-ellipsis">{{ item.title }}</div>
                <div class="rank-meta sg-tabular">
                  <span>{{ item.categoryName }}</span>
                  <span class="rank-dl">
                    <el-icon :size="11"><Download /></el-icon>
                    {{ formatCount(item.downloadCount) }}
                  </span>
                </div>
              </div>
            </router-link>
          </div>
        </aside>
      </section>

      <!-- AI Recommendations -->
      <section class="sg-section">
        <div class="sg-section-header">
          <div>
            <h2 class="sg-section-title">
              <span class="accent-bar" />
              <span>AI 为你推荐</span>
              <span class="ai-pill">
                <el-icon :size="12"><MagicStick /></el-icon>
                {{ isPersonalized ? '基于你的收藏偏好' : '热度相似推荐' }}
              </span>
            </h2>
            <p class="sg-section-subtitle">
              {{
                isPersonalized
                  ? '根据你已收藏壁纸的标签与分类相似度智能排序'
                  : '登录后收藏你喜欢的作品，即可解锁专属标签相似度推荐'
              }}
            </p>
          </div>
          <el-button size="small" plain type="primary" @click="loadRecommendations">
            <el-icon><Refresh /></el-icon>
            刷新推荐
          </el-button>
        </div>

        <WallpaperSkeleton v-if="recLoading" :count="4" :cols="4" />
        <div v-else-if="recommendations.length" class="sg-wallpaper-grid">
          <WallpaperCard
            v-for="item in recommendations"
            :key="item.id"
            :wallpaper="item"
            :show-reason="true"
            @favorite-changed="loadHomeData"
          />
        </div>
        <EmptyState v-else title="暂无推荐作品" />
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import WallpaperCard from '@/components/WallpaperCard.vue'
import WallpaperSkeleton from '@/components/WallpaperSkeleton.vue'
import EmptyState from '@/components/EmptyState.vue'
import SafeImage from '@/components/SafeImage.vue'
import { useWallpaperStore } from '@/stores/wallpaper'
import { formatCount } from '@/utils/format'

const router = useRouter()
const wallpaperStore = useWallpaperStore()

const searchQuery = ref('')
const loading = ref(true)
const recLoading = ref(true)
const hotWallpapers = ref([])
const topDownloads = ref([])
const recommendations = ref([])
const isPersonalized = ref(false)
const approvedTotal = ref(0)

const quickPrompts = [
  '深蓝色极简 4K 程序员桌面壁纸',
  '青绿极光星空夜景',
  '温暖日出海洋治愈',
  '国风灯笼节日'
]

const heroBackdropUrl = computed(() => {
  const first = hotWallpapers.value[0]
  return first?.cover ? `url("${first.cover}")` : 'none'
})

async function loadHomeData() {
  loading.value = true
  try {
    await wallpaperStore.loadMeta()
    const [hotRes, rankRes] = await Promise.all([
      wallpaperStore.getWallpapers({ sort: 'favorites', page: 1, pageSize: 6 }),
      wallpaperStore.getWallpapers({ sort: 'downloads', page: 1, pageSize: 6 })
    ])
    hotWallpapers.value = hotRes.items
    approvedTotal.value = hotRes.total
    topDownloads.value = rankRes.items
  } finally {
    loading.value = false
  }
}

async function loadRecommendations() {
  recLoading.value = true
  try {
    const res = await wallpaperStore.getRecommendations(4)
    recommendations.value = res.items
    isPersonalized.value = res.personalized
  } finally {
    recLoading.value = false
  }
}

function handleHeroSearch(aiMode = false) {
  const q = searchQuery.value.trim()
  const query = {}
  if (q) query.q = q
  if (aiMode) query.ai = '1'
  router.push({ path: '/wallpapers', query })
}

function runQuickPrompt(tip) {
  searchQuery.value = tip
  handleHeroSearch(true)
}

onMounted(() => {
  loadHomeData()
  loadRecommendations()
})

watch(
  () => wallpaperStore.dataVersion,
  () => {
    loadHomeData()
    loadRecommendations()
  }
)
</script>

<style scoped>
.hero-section {
  position: relative;
  overflow: hidden;
  padding: 68px 0 56px;
  border-bottom: 1px solid var(--sg-border-subtle);
}

.hero-backdrop {
  position: absolute;
  inset: -24px;
  background-size: cover;
  background-position: center;
  filter: blur(18px) saturate(1.1);
  opacity: 0.24;
  transform: scale(1.06);
}

.hero-scrim {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(ellipse 70% 60% at 50% 30%, rgba(11, 16, 32, 0.35), rgba(11, 16, 32, 0.94) 85%),
    linear-gradient(180deg, rgba(11, 16, 32, 0.55) 0%, #0b1020 100%);
}

.hero-inner {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.hero-badge {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 14px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 500;
  color: var(--sg-gold);
  background: rgba(246, 199, 106, 0.1);
  border: 1px solid rgba(246, 199, 106, 0.32);
  margin-bottom: 22px;
}

.hero-title {
  margin: 0;
  font-size: clamp(34px, 4.2vw, 54px);
  line-height: 1.18;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: #f8fafc;
  max-width: 820px;
}

.hero-title span {
  background: linear-gradient(90deg, #f6c76a 0%, #58e0c2 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.hero-subtitle {
  margin: 18px 0 30px;
  max-width: 640px;
  font-size: 15px;
  color: var(--sg-text-secondary);
}

.hero-search-bar {
  width: 100%;
  max-width: 740px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 8px 8px 18px;
  border-radius: 16px;
  background: rgba(13, 20, 38, 0.88);
  border: 1px solid rgba(148, 163, 184, 0.24);
  box-shadow: 0 20px 48px rgba(2, 6, 18, 0.55);
  backdrop-filter: blur(16px);
  transition: border-color var(--sg-transition);
}

.hero-search-bar:focus-within {
  border-color: var(--sg-gold);
}

.search-icon {
  color: var(--sg-text-dim);
  flex-shrink: 0;
}

.hero-search-input {
  flex: 1;
  min-width: 0;
  border: none;
  outline: none;
  background: transparent;
  color: var(--sg-text-primary);
  font-size: 15px;
  padding: 10px 0;
}

.hero-search-input::placeholder {
  color: var(--sg-text-dim);
}

.hero-ai-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 10px 14px;
  border-radius: 10px;
  border: 1px solid var(--sg-cyan-border);
  background: var(--sg-cyan-soft);
  color: var(--sg-cyan);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: all var(--sg-transition);
}

.hero-ai-btn:hover {
  background: rgba(88, 224, 194, 0.22);
}

.hero-submit-btn {
  padding: 10px 22px;
  border-radius: 10px;
  border: none;
  background: linear-gradient(135deg, #f6c76a 0%, #e7b24c 100%);
  color: #0b1020;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  transition: all var(--sg-transition);
}

.hero-submit-btn:hover {
  filter: brightness(1.06);
  transform: translateY(-1px);
}

.hero-prompts {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 16px;
}

.prompt-label {
  font-size: 12px;
  color: var(--sg-text-dim);
}

.prompt-chip {
  border: 1px solid var(--sg-border);
  background: rgba(20, 29, 52, 0.56);
  color: var(--sg-text-secondary);
  border-radius: 999px;
  padding: 4px 12px;
  font-size: 12px;
  cursor: pointer;
  transition: all var(--sg-transition);
}

.prompt-chip:hover {
  border-color: var(--sg-cyan-border);
  color: var(--sg-cyan);
}

.hero-stats {
  display: inline-flex;
  align-items: center;
  gap: 24px;
  margin-top: 32px;
  padding: 10px 24px;
  border-radius: 999px;
  background: rgba(15, 22, 41, 0.6);
  border: 1px solid var(--sg-border-subtle);
}

.stat-pill {
  display: flex;
  align-items: baseline;
  gap: 7px;
}

.stat-pill .num {
  font-size: 16px;
  font-weight: 700;
  color: var(--sg-gold);
}

.stat-pill .txt {
  font-size: 12px;
  color: var(--sg-text-muted);
}

.stat-divider {
  width: 1px;
  height: 16px;
  background: var(--sg-border);
}

.home-content {
  padding-top: 32px;
}

.cat-strip {
  display: grid;
  grid-template-columns: repeat(8, minmax(0, 1fr));
  gap: 12px;
}

@media (max-width: 1360px) {
  .cat-strip {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .cat-strip {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.cat-card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px;
  border-radius: var(--sg-radius-md);
  background: var(--sg-bg-card);
  border: 1px solid var(--sg-border);
  transition: all var(--sg-transition);
}

.cat-card:hover {
  transform: translateY(-2px);
  border-color: var(--sg-gold-border);
  background: var(--sg-bg-card-hover);
}

.cat-icon-box {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  border: 1px solid transparent;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.cat-info {
  min-width: 0;
}

.cat-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--sg-text-primary);
  white-space: nowrap;
}

.cat-count {
  font-size: 11px;
  color: var(--sg-text-dim);
}

.hot-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  gap: 24px;
  align-items: start;
}

@media (max-width: 1200px) {
  .hot-layout {
    grid-template-columns: 1fr;
  }
}

.rank-panel {
  padding: 18px;
}

.rank-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--sg-border-subtle);
}

.rank-title {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 700;
  color: var(--sg-text-primary);
}

.rank-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.rank-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px;
  border-radius: var(--sg-radius-sm);
  transition: background var(--sg-transition);
}

.rank-item:hover {
  background: rgba(148, 163, 184, 0.08);
}

.rank-no {
  width: 22px;
  height: 22px;
  border-radius: 6px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
  color: var(--sg-text-muted);
  background: rgba(148, 163, 184, 0.12);
  flex-shrink: 0;
}

.rank-no.is-top-1 {
  background: #f6c76a;
  color: #0b1020;
}

.rank-no.is-top-2 {
  background: #58e0c2;
  color: #0b1020;
}

.rank-no.is-top-3 {
  background: #6aa9f8;
  color: #0b1020;
}

.rank-thumb {
  width: 78px;
  height: 44px;
  border-radius: 7px;
  overflow: hidden;
  flex-shrink: 0;
  border: 1px solid var(--sg-border);
}

.rank-info {
  flex: 1;
  min-width: 0;
}

.rank-name {
  font-size: 13px;
  font-weight: 500;
  color: var(--sg-text-primary);
}

.rank-meta {
  margin-top: 3px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  color: var(--sg-text-dim);
}

.rank-dl {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  color: var(--sg-gold);
}

.ai-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  color: var(--sg-cyan);
  background: var(--sg-cyan-soft);
  border: 1px solid var(--sg-cyan-border);
}
</style>
