<template>
  <span class="status-badge" :style="badgeStyle">
    <span class="status-dot" :style="{ backgroundColor: meta.color }" />
    <span>{{ meta.label }}</span>
  </span>
</template>

<script setup>
import { computed } from 'vue'
import { STATUS_META, REPORT_STATUS_META } from '@/utils/format'

const props = defineProps({
  status: { type: String, required: true },
  kind: { type: String, default: 'wallpaper' }
})

const meta = computed(() => {
  const dict = props.kind === 'report' ? REPORT_STATUS_META : STATUS_META
  return dict[props.status] || { label: props.status, color: '#8B9BB4' }
})

const badgeStyle = computed(() => ({
  color: meta.value.color,
  borderColor: `${meta.value.color}44`,
  backgroundColor: `${meta.value.color}16`
}))
</script>

<style scoped>
.status-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 500;
  border: 1px solid transparent;
  white-space: nowrap;
}

.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}
</style>
