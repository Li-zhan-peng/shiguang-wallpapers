<template>
  <div class="dashboard-page">
    <div class="sg-page-header">
      <div>
        <h1 class="sg-page-title">数据看板</h1>
        <p class="sg-page-desc">实时汇总平台作品、审核积压与用户互动趋势（随 Mock 操作即时刷新）</p>
      </div>
      <el-button size="small" plain type="primary" @click="loadData">
        <el-icon><Refresh /></el-icon>
        刷新数据
      </el-button>
    </div>

    <!-- KPI Cards -->
    <div class="kpi-grid">
      <div v-for="card in kpiCards" :key="card.label" class="kpi-card sg-panel">
        <div class="kpi-top">
          <span class="kpi-label">{{ card.label }}</span>
          <span class="kpi-icon" :style="{ color: card.color, backgroundColor: `${card.color}1A` }">
            <el-icon :size="18"><component :is="card.icon" /></el-icon>
          </span>
        </div>
        <div class="kpi-value sg-tabular">{{ card.value }}</div>
        <div class="kpi-sub">{{ card.sub }}</div>
      </div>
    </div>

    <!-- Charts Row 1 -->
    <div class="charts-row">
      <div class="sg-panel chart-card chart-card--wide">
        <div class="chart-head">
          <h3>近 7 天上传 / 审核通过趋势</h3>
          <span class="chart-note">动态统计</span>
        </div>
        <div ref="trendChartRef" class="chart-box"></div>
      </div>

      <div class="sg-panel chart-card">
        <div class="chart-head">
          <h3>各分类壁纸数量分布</h3>
          <span class="chart-note">{{ data?.stats?.wallpaperCount || 0 }} 张总计</span>
        </div>
        <div ref="categoryChartRef" class="chart-box"></div>
      </div>
    </div>

    <!-- Charts Row 2 -->
    <div class="charts-row">
      <div class="sg-panel chart-card chart-card--wide">
        <div class="chart-head">
          <h3>下载量 TOP 8 壁纸</h3>
          <span class="chart-note">已审核通过</span>
        </div>
        <div ref="topChartRef" class="chart-box chart-box--tall"></div>
      </div>

      <div class="side-stack">
        <!-- Pending Shortcut List -->
        <div class="sg-panel">
          <div class="chart-head">
            <h3>待审核壁纸</h3>
            <router-link to="/admin/reviews" class="sg-more-link">
              全部审核
              <el-icon><ArrowRight /></el-icon>
            </router-link>
          </div>
          <div v-if="data?.pendingList?.length" class="pending-list">
            <div v-for="item in data.pendingList" :key="item.id" class="pending-item">
              <div class="pending-thumb">
                <SafeImage :src="item.cover" :alt="item.title" />
              </div>
              <div class="pending-info">
                <div class="pending-title sg-ellipsis">{{ item.title }}</div>
                <div class="pending-meta">{{ item.authorName }} · {{ item.categoryName }}</div>
              </div>
              <el-button size="small" type="primary" plain @click="$router.push(`/admin/reviews?focus=${item.id}`)">
                去审核
              </el-button>
            </div>
          </div>
          <div v-else class="mini-empty">当前没有待审核作品</div>
        </div>

        <!-- Hot Tags Cloud -->
        <div class="sg-panel">
          <div class="chart-head">
            <h3>热门标签</h3>
            <router-link to="/admin/categories?tab=tags" class="sg-more-link">管理标签</router-link>
          </div>
          <div class="tag-cloud">
            <span
              v-for="t in data?.tagStats || []"
              :key="t.name"
              class="cloud-tag"
            >
              # {{ t.name }}
              <em class="sg-tabular">{{ t.count }}</em>
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as echarts from 'echarts'
import SafeImage from '@/components/SafeImage.vue'
import { useAdminStore } from '@/stores/admin'
import { useWallpaperStore } from '@/stores/wallpaper'
import { formatCount } from '@/utils/format'

const adminStore = useAdminStore()
const wallpaperStore = useWallpaperStore()

const data = ref(null)
const trendChartRef = ref(null)
const categoryChartRef = ref(null)
const topChartRef = ref(null)

let trendChart = null
let categoryChart = null
let topChart = null
let resizeObserver = null

const kpiCards = computed(() => {
  const s = data.value?.stats || {}
  return [
    { label: '用户总数', value: s.userCount ?? 0, sub: '含管理员与创作者', icon: 'User', color: '#6AA9F8' },
    { label: '壁纸总数', value: s.wallpaperCount ?? 0, sub: '全状态作品汇总', icon: 'Picture', color: '#58E0C2' },
    { label: '待审核数', value: s.pendingCount ?? 0, sub: '建议及时处理积压', icon: 'Clock', color: '#F6C76A' },
    { label: '已通过数', value: s.approvedCount ?? 0, sub: '前台画廊公开展示', icon: 'CircleCheck', color: '#45D49C' },
    { label: '下载总次数', value: formatCount(s.totalDownloads ?? 0), sub: '累计原图下载热度', icon: 'Download', color: '#F59E56' },
    { label: '收藏总次数', value: formatCount(s.totalFavorites ?? 0), sub: '社区审美认可度', icon: 'Star', color: '#8B7AE8' }
  ]
})

function ensureChart(el, instance) {
  if (!el) return null
  if (el.clientWidth === 0 || el.clientHeight === 0) return null
  return instance || echarts.init(el)
}

function renderCharts() {
  if (!data.value) return

  // 1. Trend Chart
  trendChart = ensureChart(trendChartRef.value, trendChart)
  if (trendChart) {
    const trend = data.value.trend || []
    trendChart.setOption({
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        backgroundColor: '#121a30',
        borderColor: 'rgba(148,163,184,0.28)',
        textStyle: { color: '#f1f5f9' }
      },
      legend: {
        top: 0,
        right: 0,
        textStyle: { color: '#94a3b8', fontSize: 12 }
      },
      grid: { left: 36, right: 16, top: 36, bottom: 26 },
      xAxis: {
        type: 'category',
        data: trend.map((i) => i.date),
        axisLine: { lineStyle: { color: 'rgba(148,163,184,0.2)' } },
        axisLabel: { color: '#8b9bb4' }
      },
      yAxis: {
        type: 'value',
        minInterval: 1,
        splitLine: { lineStyle: { color: 'rgba(148,163,184,0.08)' } },
        axisLabel: { color: '#8b9bb4' }
      },
      series: [
        {
          name: '新增上传',
          type: 'line',
          smooth: true,
          data: trend.map((i) => i.uploaded),
          itemStyle: { color: '#F6C76A' },
          lineStyle: { width: 3 },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(246,199,106,0.28)' },
              { offset: 1, color: 'rgba(246,199,106,0.02)' }
            ])
          }
        },
        {
          name: '审核通过',
          type: 'bar',
          barWidth: 16,
          data: trend.map((i) => i.approved),
          itemStyle: { color: '#58E0C2', borderRadius: [6, 6, 0, 0] }
        }
      ]
    })
  }

  // 2. Category Donut
  categoryChart = ensureChart(categoryChartRef.value, categoryChart)
  if (categoryChart) {
    const dist = (data.value.categoryDistribution || []).filter((i) => i.value > 0)
    categoryChart.setOption({
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'item',
        backgroundColor: '#121a30',
        borderColor: 'rgba(148,163,184,0.28)',
        textStyle: { color: '#f1f5f9' }
      },
      legend: {
        bottom: 0,
        icon: 'circle',
        itemWidth: 8,
        itemHeight: 8,
        textStyle: { color: '#94a3b8', fontSize: 11 }
      },
      series: [
        {
          type: 'pie',
          radius: ['46%', '72%'],
          center: ['50%', '43%'],
          avoidLabelOverlap: true,
          itemStyle: { borderColor: '#121a30', borderWidth: 2 },
          label: { show: false },
          data: dist.map((i) => ({
            name: i.name,
            value: i.value,
            itemStyle: { color: i.color }
          }))
        }
      ]
    })
  }

  // 3. Top Downloaded Bar
  topChart = ensureChart(topChartRef.value, topChart)
  if (topChart) {
    const tops = [...(data.value.topDownloaded || [])].reverse()
    topChart.setOption({
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: '#121a30',
        borderColor: 'rgba(148,163,184,0.28)',
        textStyle: { color: '#f1f5f9' }
      },
      grid: { left: 140, right: 28, top: 14, bottom: 24 },
      xAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: 'rgba(148,163,184,0.08)' } },
        axisLabel: { color: '#8b9bb4' }
      },
      yAxis: {
        type: 'category',
        data: tops.map((i) => (i.title.length > 10 ? `${i.title.slice(0, 10)}…` : i.title)),
        axisLine: { lineStyle: { color: 'rgba(148,163,184,0.18)' } },
        axisLabel: { color: '#c4cfde', fontSize: 12 }
      },
      series: [
        {
          name: '下载量',
          type: 'bar',
          barWidth: 16,
          data: tops.map((i) => i.downloadCount),
          itemStyle: {
            borderRadius: [0, 6, 6, 0],
            color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
              { offset: 0, color: '#2563EB' },
              { offset: 0.6, color: '#58E0C2' },
              { offset: 1, color: '#F6C76A' }
            ])
          },
          label: { show: true, position: 'right', color: '#94a3b8', fontSize: 11 }
        }
      ]
    })
  }
}

function handleResize() {
  trendChart?.resize()
  categoryChart?.resize()
  topChart?.resize()
}

async function loadData() {
  data.value = await adminStore.getDashboard()
  await nextTick()
  renderCharts()
}

onMounted(async () => {
  await loadData()
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      if (!trendChart || !categoryChart || !topChart) renderCharts()
      handleResize()
    })
    if (trendChartRef.value) resizeObserver.observe(trendChartRef.value)
    if (categoryChartRef.value) resizeObserver.observe(categoryChartRef.value)
    if (topChartRef.value) resizeObserver.observe(topChartRef.value)
  }
  window.addEventListener('resize', handleResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
  resizeObserver?.disconnect()
  trendChart?.dispose()
  categoryChart?.dispose()
  topChart?.dispose()
  trendChart = null
  categoryChart = null
  topChart = null
})

watch(() => wallpaperStore.dataVersion, loadData)
</script>

<style scoped>
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 20px;
}

@media (max-width: 1420px) {
  .kpi-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 820px) {
  .kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.kpi-card {
  padding: 16px;
}

.kpi-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.kpi-label {
  font-size: 12px;
  color: var(--sg-text-muted);
}

.kpi-icon {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.kpi-value {
  margin-top: 10px;
  font-size: 26px;
  font-weight: 800;
  color: var(--sg-text-primary);
  line-height: 1.1;
}

.kpi-sub {
  margin-top: 6px;
  font-size: 11px;
  color: var(--sg-text-dim);
}

.charts-row {
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr);
  gap: 18px;
  margin-bottom: 18px;
}

@media (max-width: 1200px) {
  .charts-row {
    grid-template-columns: 1fr;
  }
}

.chart-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
}

.chart-head h3 {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: var(--sg-text-primary);
}

.chart-note {
  font-size: 12px;
  color: var(--sg-text-dim);
}

.chart-box {
  width: 100%;
  height: 280px;
}

.chart-box--tall {
  height: 330px;
}

.side-stack {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.pending-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.pending-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px;
  border-radius: 8px;
  background: rgba(10, 15, 29, 0.5);
  border: 1px solid var(--sg-border-subtle);
}

.pending-thumb {
  width: 72px;
  height: 40px;
  border-radius: 6px;
  overflow: hidden;
  flex-shrink: 0;
}

.pending-info {
  flex: 1;
  min-width: 0;
}

.pending-title {
  font-size: 13px;
  font-weight: 500;
  color: var(--sg-text-primary);
}

.pending-meta {
  font-size: 11px;
  color: var(--sg-text-dim);
}

.mini-empty {
  padding: 20px;
  text-align: center;
  font-size: 13px;
  color: var(--sg-text-dim);
}

.tag-cloud {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.cloud-tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 12px;
  color: var(--sg-text-secondary);
  background: rgba(148, 163, 184, 0.08);
  border: 1px solid var(--sg-border);
}

.cloud-tag em {
  font-style: normal;
  font-size: 11px;
  color: var(--sg-gold);
}
</style>
