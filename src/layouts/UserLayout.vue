<template>
  <div class="user-layout">
    <header class="sg-header">
      <div class="sg-container sg-header-inner">
        <div class="sg-header-left">
          <router-link to="/" class="sg-logo-link">
            <BrandLogo subtitle="AI DESKTOP GALLERY" />
          </router-link>

          <nav class="sg-nav">
            <router-link to="/" class="sg-nav-item" exact-active-class="is-active">发现壁纸</router-link>
            <router-link to="/wallpapers" class="sg-nav-item" :class="{ 'is-active': isWallpapersPage }">壁纸广场</router-link>
            <router-link
              to="/wallpapers?ai=1"
              class="sg-nav-item sg-nav-ai"
            >
              <el-icon :size="14"><MagicStick /></el-icon>
              <span>AI 灵感搜索</span>
            </router-link>
            <router-link to="/wallpapers?sort=downloads" class="sg-nav-item">热门榜</router-link>
          </nav>
        </div>

        <div class="sg-header-right">
          <router-link v-if="userStore.canUpload" to="/user/upload">
            <el-button type="primary" plain size="default">
              <el-icon><Upload /></el-icon>
              <span>发布壁纸</span>
            </el-button>
          </router-link>

          <router-link v-if="userStore.isAdmin" to="/admin/dashboard">
            <el-button class="sg-btn-cyan" size="default">
              <el-icon><DataAnalysis /></el-icon>
              <span>管理后台</span>
            </el-button>
          </router-link>

          <template v-if="userStore.isLoggedIn">
            <el-dropdown trigger="click" @command="handleCommand">
              <button type="button" class="sg-user-pill">
                <span
                  class="sg-avatar-circle"
                  style="width: 30px; height: 30px; font-size: 13px"
                  :style="{ backgroundColor: userStore.userInfo?.avatarColor || '#58E0C2' }"
                >
                  {{ userStore.userInfo?.avatarText || userStore.displayName.slice(0, 1) }}
                </span>
                <span class="sg-user-name sg-ellipsis">{{ userStore.displayName }}</span>
                <el-icon :size="12"><ArrowDown /></el-icon>
              </button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="profile">
                    <el-icon><User /></el-icon>个人资料
                  </el-dropdown-item>
                  <el-dropdown-item v-if="userStore.canUpload" command="upload">
                    <el-icon><Upload /></el-icon>创作者上传
                  </el-dropdown-item>
                  <el-dropdown-item command="works">
                    <el-icon><Picture /></el-icon>我的作品
                  </el-dropdown-item>
                  <el-dropdown-item command="favorites">
                    <el-icon><Star /></el-icon>我的收藏
                  </el-dropdown-item>
                  <el-dropdown-item command="downloads">
                    <el-icon><Download /></el-icon>我的下载
                  </el-dropdown-item>
                  <el-dropdown-item v-if="userStore.isAdmin" command="admin" divided>
                    <el-icon><Setting /></el-icon>进入管理后台
                  </el-dropdown-item>
                  <el-dropdown-item command="reset" divided>
                    <el-icon><RefreshRight /></el-icon>重置演示数据
                  </el-dropdown-item>
                  <el-dropdown-item command="logout">
                    <el-icon><SwitchButton /></el-icon>退出登录
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </template>

          <template v-else>
            <router-link to="/login">
              <el-button size="default">登录</el-button>
            </router-link>
            <router-link to="/register">
              <el-button type="primary" size="default">注册</el-button>
            </router-link>
          </template>
        </div>
      </div>
    </header>

    <main class="sg-main">
      <router-view v-slot="{ Component }">
        <transition name="sg-fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </main>

    <footer class="sg-footer">
      <div class="sg-container sg-footer-inner">
        <div class="sg-footer-brand">
          <BrandLogo />
          <p>AI 原创桌面壁纸共创平台 · 纯前端演示版（本地 Mock + localStorage 持久化）</p>
        </div>
        <div class="sg-footer-actions">
          <span class="sg-mock-pill">
            <span class="dot" />
            {{ USE_MOCK ? 'Mock 演示模式' : '真实后端模式' }}
          </span>
          <el-button v-if="USE_MOCK" size="small" text @click="handleResetDemo">
            <el-icon><RefreshRight /></el-icon>
            重置演示数据
          </el-button>
        </div>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import BrandLogo from '@/components/BrandLogo.vue'
import { useUserStore } from '@/stores/user'
import { useWallpaperStore } from '@/stores/wallpaper'
import { USE_MOCK } from '@/api/request'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const wallpaperStore = useWallpaperStore()

const isWallpapersPage = computed(() => route.path === '/wallpapers' && !route.query.ai && route.query.sort !== 'downloads')

function handleCommand(cmd) {
  if (cmd === 'profile') router.push('/user/profile')
  else if (cmd === 'upload') router.push('/user/upload')
  else if (cmd === 'works') router.push('/user/works')
  else if (cmd === 'favorites') router.push('/user/favorites')
  else if (cmd === 'downloads') router.push('/user/downloads')
  else if (cmd === 'admin') router.push('/admin/dashboard')
  else if (cmd === 'reset') handleResetDemo()
  else if (cmd === 'logout') {
    userStore.logout()
    ElMessage.success('已退出登录')
    if (route.meta.requiresAuth) router.push('/')
  }
}

async function handleResetDemo() {
  try {
    await ElMessageBox.confirm(
      '将清空当前本地修改（包括上传、收藏、审核、用户等），并恢复到初始演示数据，是否继续？',
      '重置演示数据',
      { type: 'warning', confirmButtonText: '确认重置', cancelButtonText: '取消' }
    )
    userStore.resetDemoData()
    await wallpaperStore.loadMeta(true)
    wallpaperStore.bumpVersion()
    ElMessage.success('演示数据已恢复为初始状态')
    router.push('/')
  } catch {
    // cancelled
  }
}
</script>

<style scoped>
.user-layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.sg-header {
  position: sticky;
  top: 0;
  z-index: 100;
  height: var(--sg-nav-height);
  background: var(--sg-bg-glass);
  border-bottom: 1px solid var(--sg-border-subtle);
  backdrop-filter: blur(18px);
}

.sg-header-inner {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
}

.sg-header-left {
  display: flex;
  align-items: center;
  gap: 32px;
  min-width: 0;
}

.sg-logo-link {
  flex-shrink: 0;
}

.sg-nav {
  display: flex;
  align-items: center;
  gap: 6px;
}

.sg-nav-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 7px 14px;
  border-radius: var(--sg-radius-pill);
  font-size: 14px;
  font-weight: 500;
  color: var(--sg-text-muted);
  transition: all var(--sg-transition);
  white-space: nowrap;
}

.sg-nav-item:hover {
  color: var(--sg-text-primary);
  background: rgba(148, 163, 184, 0.08);
}

.sg-nav-item.is-active {
  color: var(--sg-gold);
  background: var(--sg-gold-soft);
}

.sg-nav-ai {
  color: var(--sg-cyan);
}

.sg-nav-ai:hover {
  color: var(--sg-cyan-hover);
  background: var(--sg-cyan-soft);
}

.sg-header-right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.sg-user-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 4px 10px 4px 5px;
  border-radius: var(--sg-radius-pill);
  border: 1px solid var(--sg-border);
  background: rgba(20, 29, 52, 0.72);
  color: var(--sg-text-primary);
  cursor: pointer;
  transition: border-color var(--sg-transition);
}

.sg-user-pill:hover {
  border-color: var(--sg-gold-border);
}

.sg-user-name {
  max-width: 100px;
  font-size: 13px;
  font-weight: 500;
}

.sg-main {
  flex: 1;
  width: 100%;
}

.sg-footer {
  margin-top: 52px;
  border-top: 1px solid var(--sg-border-subtle);
  background: rgba(7, 11, 22, 0.72);
  padding: 26px 0;
}

.sg-footer-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
}

.sg-footer-brand p {
  margin: 8px 0 0;
  font-size: 12px;
  color: var(--sg-text-dim);
}

.sg-footer-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.sg-mock-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 12px;
  color: var(--sg-cyan);
  background: var(--sg-cyan-soft);
  border: 1px solid var(--sg-cyan-border);
}

.sg-mock-pill .dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--sg-cyan);
}
</style>
