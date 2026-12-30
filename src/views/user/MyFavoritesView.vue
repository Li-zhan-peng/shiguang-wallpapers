<template>
  <div class="my-favorites-page">
    <div class="sg-page-header">
      <div>
        <h1 class="sg-page-title">我的收藏</h1>
        <p class="sg-page-desc">已收藏的桌面灵感（共 {{ items.length }} 张），会影响首页「AI 为你推荐」偏好</p>
      </div>
      <router-link to="/wallpapers">
        <el-button type="primary" plain>继续发现壁纸</el-button>
      </router-link>
    </div>

    <WallpaperSkeleton v-if="loading" :count="6" :cols="3" />
    <div v-else-if="items.length" class="sg-wallpaper-grid sg-wallpaper-grid--3">
      <WallpaperCard
        v-for="item in items"
        :key="item.id"
        :wallpaper="item"
        :extra-time="item.favoritedAt"
        extra-time-label="收藏于"
        @favorite-changed="fetchFavorites"
      />
    </div>
    <EmptyState
      v-else
      icon="Star"
      title="还没有收藏任何壁纸"
      description="在画廊中点击星标即可收藏喜欢的桌面作品，随时回来下载。"
    >
      <router-link to="/wallpapers">
        <el-button type="primary">去逛逛壁纸广场</el-button>
      </router-link>
    </EmptyState>
  </div>
</template>

<script setup>
import { onMounted, ref, watch } from 'vue'
import WallpaperCard from '@/components/WallpaperCard.vue'
import WallpaperSkeleton from '@/components/WallpaperSkeleton.vue'
import EmptyState from '@/components/EmptyState.vue'
import { useInteractionStore } from '@/stores/interaction'
import { useWallpaperStore } from '@/stores/wallpaper'

const interactionStore = useInteractionStore()
const wallpaperStore = useWallpaperStore()

const loading = ref(true)
const items = ref([])

async function fetchFavorites() {
  loading.value = true
  try {
    const res = await interactionStore.getMyFavorites()
    items.value = res.items
  } finally {
    loading.value = false
  }
}

onMounted(fetchFavorites)
watch(() => wallpaperStore.dataVersion, fetchFavorites)
</script>
