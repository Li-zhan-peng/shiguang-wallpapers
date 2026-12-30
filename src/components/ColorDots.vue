<template>
  <div class="color-dots" :title="colors.join(' / ')">
    <span
      v-for="(hex, idx) in displayColors"
      :key="`${hex}-${idx}`"
      class="color-dot"
      :style="{
        backgroundColor: hex,
        width: `${size}px`,
        height: `${size}px`
      }"
    />
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  colors: { type: Array, default: () => [] },
  size: { type: Number, default: 10 },
  max: { type: Number, default: 3 }
})

const displayColors = computed(() => props.colors.slice(0, props.max))
</script>

<style scoped>
.color-dots {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.color-dot {
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.28);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.35);
  flex-shrink: 0;
}
</style>
