<template>
  <div class="sg-wallpaper-grid" :class="{ 'sg-wallpaper-grid--3': cols === 3 }">
    <div v-for="i in count" :key="i" class="skeleton-card">
      <el-skeleton animated>
        <template #template>
          <el-skeleton-item variant="image" class="skeleton-cover" />
          <div class="skeleton-meta">
            <el-skeleton-item variant="text" style="width: 68%; height: 16px" />
            <el-skeleton-item variant="text" style="width: 42%; height: 12px; margin-top: 10px" />
          </div>
        </template>
      </el-skeleton>
    </div>
  </div>
</template>

<script setup>
defineProps({
  count: { type: Number, default: 8 },
  cols: { type: Number, default: 4 }
})
</script>

<style scoped>
.skeleton-card {
  border-radius: var(--sg-radius-lg);
  overflow: hidden;
  background: var(--sg-bg-card);
  border: 1px solid var(--sg-border);
}

.skeleton-cover {
  width: 100%;
  aspect-ratio: 16 / 9;
  height: auto !important;
  display: block;
}

.skeleton-meta {
  padding: 14px;
}
</style>
