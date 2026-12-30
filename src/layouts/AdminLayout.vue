<template>
  <div class="admin-layout" :class="{ 'is-collapsed': collapsed }">
    <aside class="admin-sidebar">
      <div class="admin-brand">
        <router-link to="/admin/dashboard">
          <BrandLogo :compact="collapsed" subtitle="管理后台" />
        </router-link>
      </div>

      <el-menu
        :default-active="route.path"
        :collapse="collapsed"
        :collapse-transition="false"
        router
      >
        <el-menu-item index="/admin/dashboard">
          <el-icon><DataAnalysis /></el-icon>
          <template #title>数据看板</template>
        </el-menu-item>

        <el-menu-item index="/admin/reviews">
          <el-icon><Checked /></el-icon>
          <template #title>
            <div class="menu-badge-row">
              <span>审核中心</span>
              <span v-if="adminStore.pendingCount > 0" class="menu-count">
                {{ adminStore.pendingCount }}
              </span>
            </div>
          </template>
        </el-menu-item>

        <el-menu-item index="/admin/wallpapers">
          <el-icon><Picture /></el-icon>
          <template #title>壁纸管理</template>
        </el-menu-item>

        <el-menu-item index="/admin/categories">
          <el-icon><CollectionTag /></el-icon>
          <template #title>分类与标签</template>
        </el-menu-item>

        <el-menu-item index="/admin/users">
          <el-icon><User /></el-icon>
          <template #title>用户管理</template>
        </el-menu-item>

        <el-menu-item index="/admin/reports">
          <el-icon><Warning /></el-icon>
          <template #title>
            <div class="menu-badge-row">
              <span>举报处理</span>
              <span v-if="adminStore.pendingReportsCount > 0" class="menu-count is-danger">
                {{ adminStore.pendingReportsCount }}
              </span>
            </div>
          </template>
        </el-menu-item>
      </el-menu>

      <div class="admin-sidebar-foot">
        <button type="button" class="collapse-btn" @click="collapsed = !collapsed">
          <el-icon><Expand v-if="collapsed" /><Fold v-else /></el-icon>
          <span v-if="!collapsed">收起菜单</span>
        </button>
      </div>
    </aside>

    <div class="admin-main-wrap">
      <header class="admin-header">
        <div class="admin-header-left">
          <el-breadcrumb separator="/">
            <el-breadcrumb-item :to="{ path: '/admin/dashboard' }">管理后台</el-breadcrumb-item>
            <el-breadcrumb-item>{{ route.meta.title }}</el-breadcrumb-item>
          </el-breadcrumb>
        </div>

        <div class="admin-header-right">
          <el-button size="small" @click="handleResetDemo">
            <el-icon><RefreshRight /></el-icon>
            <span>重置数据</span>
          </el-button>
          <router-link to="/">
            <el-button size="small" type="primary" plain>
              <el-icon><Back /></el-icon>
              <span>返回前台</span>
            </el-button>
          </router-link>

          <el-dropdown trigger="click" @command="onCommand">
            <div class="admin-user">
              <span
                class="sg-avatar-circle"
                style="width: 30px; height: 30px; font-size: 13px"
                :style="{ backgroundColor: userStore.userInfo?.avatarColor || '#F6C76A' }"
              >
                {{ userStore.userInfo?.avatarText || '管' }}
              </span>
              <span class="admin-user-name">{{ userStore.displayName }}</span>
            </div>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="profile">个人资料</el-dropdown-item>
                <el-dropdown-item command="logout" divided>退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </header>

      <main class="admin-content">
        <router-view v-slot="{ Component }">
          <transition name="sg-fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </main>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import BrandLogo from '@/components/BrandLogo.vue'
import { useUserStore } from '@/stores/user'
import { useAdminStore } from '@/stores/admin'
import { useWallpaperStore } from '@/stores/wallpaper'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const adminStore = useAdminStore()
const wallpaperStore = useWallpaperStore()

const collapsed = ref(false)

async function refreshBadges() {
  try {
    await adminStore.getDashboard()
  } catch {
    // ignore transient error
  }
}

onMounted(refreshBadges)
watch(() => wallpaperStore.dataVersion, refreshBadges)

function onCommand(cmd) {
  if (cmd === 'profile') router.push('/user/profile')
  else if (cmd === 'logout') {
    userStore.logout()
    ElMessage.success('已退出登录')
    router.push('/login')
  }
}

async function handleResetDemo() {
  try {
    await ElMessageBox.confirm('确定恢复所有 Mock 演示数据到初始状态吗？', '重置演示数据', {
      type: 'warning',
      confirmButtonText: '确认重置',
      cancelButtonText: '取消'
    })
    userStore.resetDemoData()
    await wallpaperStore.loadMeta(true)
    wallpaperStore.bumpVersion()
    ElMessage.success('数据已重置，请重新登录')
    router.push('/login')
  } catch {
    // cancelled
  }
}
</script>

<style scoped>
.admin-layout {
  min-height: 100vh;
  display: flex;
}

.admin-sidebar {
  width: var(--sg-admin-sidebar);
  flex-shrink: 0;
  background: #0d1427;
  border-right: 1px solid var(--sg-border-subtle);
  display: flex;
  flex-direction: column;
  position: sticky;
  top: 0;
  height: 100vh;
  transition: width 0.2s ease;
}

.admin-layout.is-collapsed .admin-sidebar {
  width: var(--sg-admin-sidebar-collapsed);
}

.admin-brand {
  height: var(--sg-nav-height);
  display: flex;
  align-items: center;
  padding: 0 18px;
  border-bottom: 1px solid var(--sg-border-subtle);
}

.admin-layout.is-collapsed .admin-brand {
  justify-content: center;
  padding: 0;
}

.admin-sidebar :deep(.el-menu) {
  flex: 1;
  padding-top: 12px;
}

.menu-badge-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding-right: 4px;
}

.menu-count {
  min-width: 20px;
  height: 18px;
  padding: 0 6px;
  border-radius: 999px;
  font-size: 11px;
  line-height: 18px;
  text-align: center;
  font-weight: 700;
  color: #0b1020;
  background: var(--sg-gold);
}

.menu-count.is-danger {
  background: var(--sg-danger);
  color: #fff;
}

.admin-sidebar-foot {
  padding: 12px;
  border-top: 1px solid var(--sg-border-subtle);
}

.collapse-btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 9px;
  border-radius: var(--sg-radius-sm);
  border: 1px solid var(--sg-border);
  background: rgba(148, 163, 184, 0.06);
  color: var(--sg-text-muted);
  cursor: pointer;
  transition: all var(--sg-transition);
}

.collapse-btn:hover {
  color: var(--sg-text-primary);
  border-color: var(--sg-border-strong);
}

.admin-main-wrap {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.admin-header {
  height: var(--sg-nav-height);
  padding: 0 24px;
  background: var(--sg-bg-glass);
  border-bottom: 1px solid var(--sg-border-subtle);
  backdrop-filter: blur(16px);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  position: sticky;
  top: 0;
  z-index: 40;
}

.admin-header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.admin-user {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 999px;
  transition: background var(--sg-transition);
}

.admin-user:hover {
  background: rgba(148, 163, 184, 0.08);
}

.admin-user-name {
  font-size: 13px;
  font-weight: 500;
  color: var(--sg-text-primary);
}

.admin-content {
  padding: 24px;
  flex: 1;
  min-width: 0;
}
</style>
