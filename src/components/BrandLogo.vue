<template>
  <div class="brand-logo" :class="{ 'is-compact': compact }">
    <div class="brand-mark">
      <img :src="logoUrl" alt="拾光壁纸 Logo" />
    </div>
    <div v-if="!compact" class="brand-text">
      <span class="brand-title">拾光壁纸</span>
      <span v-if="subtitle" class="brand-sub">{{ subtitle }}</span>
    </div>
  </div>
</template>

<script setup>
import logoUrl from '@/assets/logo.svg'

defineProps({
  compact: { type: Boolean, default: false },
  subtitle: { type: String, default: '' }
})
</script>

<style scoped>
.brand-logo {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  user-select: none;
}

.brand-mark {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  overflow: hidden;
  flex-shrink: 0;
  box-shadow: 0 4px 14px rgba(246, 199, 106, 0.16);
}

.brand-mark img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.brand-text {
  display: flex;
  flex-direction: column;
  line-height: 1.15;
}

.brand-title {
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: var(--sg-text-primary);
}

.brand-sub {
  font-size: 11px;
  color: var(--sg-gold);
  letter-spacing: 0.06em;
  margin-top: 2px;
}
</style>
