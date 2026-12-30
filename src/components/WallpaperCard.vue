<template>
  <article class="wp-card" @click="goDetail">
    <div class="wp-cover">
      <SafeImage :src="wallpaper.cover" :alt="wallpaper.title" />

      <div class="wp-top-badges">
        <span class="sg-res-badge" :class="resTier.cls">{{ resTier.label }}</span>
        <span v-if="showReason && wallpaper.recommendReason" class="wp-reason-chip">
          <el-icon :size="11"><MagicStick /></el-icon>
          AI 匹配
        </span>
      </div>

      <div class="wp-hover-overlay">
        <div class="wp-hover-top">
          <span class="wp-resolution-pill">{{ wallpaper.resolution }}</span>
          <button
            class="wp-fav-btn"
            :class="{ 'is-active': wallpaper.isFavorited }"
            type="button"
            :title="wallpaper.isFavorited ? '取消收藏' : '收藏壁纸'"
            @click.stop="onToggleFavorite"
          >
            <el-icon :size="16">
              <StarFilled v-if="wallpaper.isFavorited" />
              <Star v-else />
            </el-icon>
          </button>
        </div>
        <div class="wp-hover-bottom">
          <span class="wp-hover-stat">
            <el-icon :size="13"><Download /></el-icon>
            {{ formatCount(wallpaper.downloadCount) }} 下载
          </span>
          <span class="wp-hover-cta">
            查看详情
            <el-icon :size="12"><ArrowRight /></el-icon>
          </span>
        </div>
      </div>
    </div>

    <div class="wp-body">
      <div class="wp-title-row">
        <h3 class="wp-title sg-ellipsis">{{ wallpaper.title }}</h3>
        <ColorDots :colors="wallpaper.colors" :size="9" />
      </div>

      <p v-if="showReason && wallpaper.recommendReason" class="wp-reason-text sg-ellipsis">
        {{ wallpaper.recommendReason }}
      </p>

      <div class="wp-meta-row">
        <div class="wp-author">
          <span
            class="sg-avatar-circle"
            style="width: 20px; height: 20px; font-size: 10px"
            :style="{ backgroundColor: wallpaper.authorAvatar || '#58E0C2' }"
          >
            {{ (wallpaper.authorName || '创').slice(0, 1) }}
          </span>
          <span class="sg-ellipsis">{{ wallpaper.authorName }}</span>
        </div>
        <div class="wp-stats sg-tabular">
          <span class="wp-stat">
            <el-icon :size="12"><Download /></el-icon>
            {{ formatCount(wallpaper.downloadCount) }}
          </span>
          <span class="wp-stat" :class="{ 'is-fav': wallpaper.isFavorited }">
            <el-icon :size="12">
              <StarFilled v-if="wallpaper.isFavorited" />
              <Star v-else />
            </el-icon>
            {{ formatCount(wallpaper.favoriteCount) }}
          </span>
        </div>
      </div>

      <div v-if="extraTime" class="wp-extra-time">
        {{ extraTimeLabel }}：{{ formatDate(extraTime) }}
      </div>
    </div>
  </article>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import SafeImage from './SafeImage.vue'
import ColorDots from './ColorDots.vue'
import { formatCount, formatDate, getResolutionTier } from '@/utils/format'
import { useUserStore } from '@/stores/user'
import { useInteractionStore } from '@/stores/interaction'

const props = defineProps({
  wallpaper: { type: Object, required: true },
  showReason: { type: Boolean, default: false },
  extraTime: { type: String, default: '' },
  extraTimeLabel: { type: String, default: '收藏于' }
})

const emit = defineEmits(['favorite-changed'])

const router = useRouter()
const userStore = useUserStore()
const interactionStore = useInteractionStore()

const resTier = computed(() => getResolutionTier(props.wallpaper.width, props.wallpaper.height))

function goDetail() {
  router.push(`/wallpapers/${props.wallpaper.id}`)
}

async function onToggleFavorite() {
  if (!userStore.isLoggedIn) {
    ElMessage.warning('请先登录后再收藏壁纸')
    router.push({ path: '/login', query: { redirect: router.currentRoute.value.fullPath } })
    return
  }
  try {
    const res = await interactionStore.toggleFavorite(props.wallpaper)
    ElMessage.success(res.isFavorited ? '已加入我的收藏' : '已取消收藏')
    emit('favorite-changed', res)
  } catch (err) {
    ElMessage.error(err.message || '操作失败')
  }
}
</script>

<style scoped>
.wp-card {
  border-radius: var(--sg-radius-lg);
  overflow: hidden;
  background: var(--sg-bg-card);
  border: 1px solid var(--sg-border);
  cursor: pointer;
  transition: transform var(--sg-transition), border-color var(--sg-transition), box-shadow var(--sg-transition);
  display: flex;
  flex-direction: column;
}

.wp-card:hover {
  transform: translateY(-4px);
  border-color: rgba(246, 199, 106, 0.34);
  box-shadow: var(--sg-shadow-md);
}

.wp-cover {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  background: #0d1527;
}

.wp-card:hover :deep(.safe-image__img) {
  transform: scale(1.06);
}

.wp-top-badges {
  position: absolute;
  top: 10px;
  left: 10px;
  display: flex;
  align-items: center;
  gap: 6px;
  z-index: 2;
}

.wp-reason-chip {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 7px;
  border-radius: 5px;
  font-size: 11px;
  font-weight: 600;
  color: var(--sg-cyan);
  background: rgba(11, 16, 32, 0.78);
  border: 1px solid rgba(88, 224, 194, 0.42);
  backdrop-filter: blur(8px);
}

.wp-hover-overlay {
  position: absolute;
  inset: 0;
  z-index: 3;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 12px;
  background: linear-gradient(
    180deg,
    rgba(6, 10, 20, 0.46) 0%,
    rgba(6, 10, 20, 0.08) 45%,
    rgba(6, 10, 20, 0.78) 100%
  );
  opacity: 0;
  transition: opacity var(--sg-transition);
}

.wp-card:hover .wp-hover-overlay {
  opacity: 1;
}

.wp-hover-top,
.wp-hover-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.wp-resolution-pill {
  padding: 3px 8px;
  border-radius: 6px;
  font-size: 11px;
  font-family: var(--sg-font-mono);
  color: #f8fafc;
  background: rgba(11, 16, 32, 0.75);
  border: 1px solid rgba(255, 255, 255, 0.16);
}

.wp-fav-btn {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.24);
  background: rgba(11, 16, 32, 0.72);
  color: #f1f5f9;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all var(--sg-transition);
}

.wp-fav-btn:hover {
  border-color: var(--sg-gold);
  color: var(--sg-gold);
  transform: scale(1.08);
}

.wp-fav-btn.is-active {
  background: rgba(246, 199, 106, 0.22);
  border-color: var(--sg-gold);
  color: var(--sg-gold);
}

.wp-hover-stat {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: #e2e8f0;
}

.wp-hover-cta {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  font-size: 12px;
  font-weight: 600;
  color: var(--sg-gold);
}

.wp-body {
  padding: 13px 14px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.wp-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.wp-title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--sg-text-primary);
  flex: 1;
}

.wp-reason-text {
  margin: -2px 0 0;
  font-size: 12px;
  color: var(--sg-cyan);
}

.wp-meta-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  color: var(--sg-text-muted);
}

.wp-author {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  flex: 1;
}

.wp-stats {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.wp-stat {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}

.wp-stat.is-fav {
  color: var(--sg-gold);
}

.wp-extra-time {
  font-size: 11px;
  color: var(--sg-text-dim);
  padding-top: 6px;
  border-top: 1px solid var(--sg-border-subtle);
}
</style>
