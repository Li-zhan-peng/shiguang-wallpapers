<template>
  <div class="empty-state">
    <div class="empty-icon">
      <el-icon :size="34">
        <component :is="icon" />
      </el-icon>
    </div>
    <h4 class="empty-title">{{ title }}</h4>
    <p v-if="description" class="empty-desc">{{ description }}</p>
    <div v-if="$slots.default" class="empty-action">
      <slot />
    </div>
  </div>
</template>

<script setup>
defineProps({
  title: { type: String, default: '暂无匹配内容' },
  description: { type: String, default: '' },
  icon: { type: String, default: 'Box' }
})
</script>

<style scoped>
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 56px 24px;
  border-radius: var(--sg-radius-lg);
  background: rgba(15, 22, 41, 0.56);
  border: 1px dashed var(--sg-border-strong);
}

.empty-icon {
  width: 68px;
  height: 68px;
  border-radius: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(246, 199, 106, 0.08);
  border: 1px solid rgba(246, 199, 106, 0.22);
  color: var(--sg-gold);
  margin-bottom: 16px;
}

.empty-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: var(--sg-text-primary);
}

.empty-desc {
  margin: 8px 0 0;
  max-width: 420px;
  font-size: 13px;
  color: var(--sg-text-muted);
}

.empty-action {
  margin-top: 20px;
  display: flex;
  gap: 10px;
}
</style>
