<template>
  <div class="safe-image" :class="[ratioClass]">
    <div v-if="loading && !failed" class="safe-image__skeleton"></div>
    <img
      v-if="src && !failed"
      :src="src"
      :alt="alt"
      :loading="lazy ? 'lazy' : 'eager'"
      class="safe-image__img"
      :class="{ 'is-loaded': !loading }"
      @load="onLoad"
      @error="onError"
    />
    <div v-if="!src || failed" class="safe-image__fallback">
      <el-icon :size="24"><Picture /></el-icon>
      <span>画面暂不可用</span>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  src: { type: String, default: '' },
  alt: { type: String, default: '壁纸预览' },
  lazy: { type: Boolean, default: true },
  ratioClass: { type: String, default: '' }
})

const loading = ref(true)
const failed = ref(false)

watch(
  () => props.src,
  (val) => {
    failed.value = !val
    loading.value = Boolean(val)
  }
)

function onLoad() {
  loading.value = false
  failed.value = false
}

function onError() {
  loading.value = false
  failed.value = true
}
</script>

<style scoped>
.safe-image {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #0e1629;
}

.safe-image__img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0;
  transition: opacity 0.28s ease, transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
}

.safe-image__img.is-loaded {
  opacity: 1;
}

.safe-image__skeleton {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    90deg,
    rgba(24, 34, 58, 0.9) 25%,
    rgba(39, 53, 86, 0.9) 45%,
    rgba(24, 34, 58, 0.9) 65%
  );
  background-size: 300% 100%;
  animation: sgShimmer 1.4s infinite linear;
}

@keyframes sgShimmer {
  from {
    background-position: 100% 0;
  }
  to {
    background-position: -100% 0;
  }
}

.safe-image__fallback {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: var(--sg-text-dim);
  font-size: 12px;
  background: linear-gradient(145deg, #10192d, #0b1222);
}
</style>
