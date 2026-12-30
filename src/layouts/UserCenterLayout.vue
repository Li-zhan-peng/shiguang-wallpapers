<template>
  <div class="sg-container uc-wrap">
    <aside class="uc-sidebar sg-glass-card">
      <div class="uc-profile-mini">
        <span
          class="sg-avatar-circle"
          style="width: 52px; height: 52px; font-size: 20px"
          :style="{ backgroundColor: userStore.userInfo?.avatarColor || '#58E0C2' }"
        >
          {{ userStore.userInfo?.avatarText || userStore.displayName.slice(0, 1) }}
        </span>
        <div class="uc-user-meta">
          <div class="uc-name sg-ellipsis">{{ userStore.displayName }}</div>
          <div class="uc-role-tag">
            {{ userStore.isAdmin ? '平台管理员' : '认证创作者' }}
          </div>
        </div>
      </div>

      <nav class="uc-nav">
        <router-link
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="uc-nav-link"
          active-class="is-active"
        >
          <el-icon :size="17"><component :is="item.icon" /></el-icon>
          <span>{{ item.label }}</span>
        </router-link>
      </nav>
    </aside>

    <section class="uc-content">
      <router-view v-slot="{ Component }">
        <transition name="sg-fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </section>
  </div>
</template>

<script setup>
import { useUserStore } from '@/stores/user'

const userStore = useUserStore()

const navItems = [
  { to: '/user/profile', label: '个人资料', icon: 'User' },
  { to: '/user/upload', label: '创作者上传', icon: 'Upload' },
  { to: '/user/works', label: '我的作品', icon: 'Picture' },
  { to: '/user/favorites', label: '我的收藏', icon: 'Star' },
  { to: '/user/downloads', label: '我的下载', icon: 'Download' }
]
</script>

<style scoped>
.uc-wrap {
  padding-top: 28px;
  padding-bottom: 32px;
  display: grid;
  grid-template-columns: 236px minmax(0, 1fr);
  gap: 24px;
  align-items: start;
}

@media (max-width: 1024px) {
  .uc-wrap {
    grid-template-columns: 1fr;
  }
}

.uc-sidebar {
  padding: 20px 14px;
  position: sticky;
  top: calc(var(--sg-nav-height) + 20px);
}

.uc-profile-mini {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 4px 8px 18px;
  margin-bottom: 12px;
  border-bottom: 1px solid var(--sg-border-subtle);
}

.uc-user-meta {
  min-width: 0;
}

.uc-name {
  font-size: 15px;
  font-weight: 700;
  color: var(--sg-text-primary);
}

.uc-role-tag {
  margin-top: 3px;
  display: inline-flex;
  padding: 1px 8px;
  border-radius: 999px;
  font-size: 11px;
  color: var(--sg-cyan);
  background: var(--sg-cyan-soft);
}

.uc-nav {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.uc-nav-link {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  border-radius: var(--sg-radius-sm);
  font-size: 14px;
  color: var(--sg-text-muted);
  transition: all var(--sg-transition);
}

.uc-nav-link:hover {
  color: var(--sg-text-primary);
  background: rgba(148, 163, 184, 0.08);
}

.uc-nav-link.is-active {
  color: var(--sg-gold);
  font-weight: 600;
  background: linear-gradient(90deg, rgba(246, 199, 106, 0.16), rgba(246, 199, 106, 0.04));
}

.uc-content {
  min-width: 0;
}
</style>
