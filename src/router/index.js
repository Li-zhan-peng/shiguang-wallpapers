import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '@/stores/user'

const UserLayout = () => import('@/layouts/UserLayout.vue')
const UserCenterLayout = () => import('@/layouts/UserCenterLayout.vue')
const AdminLayout = () => import('@/layouts/AdminLayout.vue')

const routes = [
  {
    path: '/',
    component: UserLayout,
    children: [
      {
        path: '',
        name: 'Home',
        component: () => import('@/views/user/HomeView.vue'),
        meta: { title: '发现壁纸' }
      },
      {
        path: 'wallpapers',
        name: 'Wallpapers',
        component: () => import('@/views/user/WallpapersView.vue'),
        meta: { title: '壁纸广场' }
      },
      {
        path: 'wallpapers/:id',
        name: 'WallpaperDetail',
        component: () => import('@/views/user/WallpaperDetailView.vue'),
        meta: { title: '壁纸详情' }
      },
      {
        path: 'user',
        component: UserCenterLayout,
        meta: { requiresAuth: true },
        redirect: '/user/profile',
        children: [
          {
            path: 'profile',
            name: 'UserProfile',
            component: () => import('@/views/user/ProfileView.vue'),
            meta: { title: '个人资料', requiresAuth: true }
          },
          {
            path: 'upload',
            name: 'UserUpload',
            component: () => import('@/views/user/UploadView.vue'),
            meta: { title: '上传壁纸', requiresAuth: true }
          },
          {
            path: 'works',
            name: 'UserWorks',
            component: () => import('@/views/user/MyWorksView.vue'),
            meta: { title: '我的作品', requiresAuth: true }
          },
          {
            path: 'favorites',
            name: 'UserFavorites',
            component: () => import('@/views/user/MyFavoritesView.vue'),
            meta: { title: '我的收藏', requiresAuth: true }
          },
          {
            path: 'downloads',
            name: 'UserDownloads',
            component: () => import('@/views/user/MyDownloadsView.vue'),
            meta: { title: '我的下载', requiresAuth: true }
          }
        ]
      }
    ]
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/user/LoginView.vue'),
    meta: { title: '登录' }
  },
  {
    path: '/register',
    name: 'Register',
    component: () => import('@/views/user/RegisterView.vue'),
    meta: { title: '注册账号' }
  },
  {
    path: '/admin',
    component: AdminLayout,
    meta: { requiresAuth: true, requiresAdmin: true },
    redirect: '/admin/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'AdminDashboard',
        component: () => import('@/views/admin/DashboardView.vue'),
        meta: { title: '数据看板', requiresAuth: true, requiresAdmin: true }
      },
      {
        path: 'reviews',
        name: 'AdminReviews',
        component: () => import('@/views/admin/ReviewsView.vue'),
        meta: { title: '审核中心', requiresAuth: true, requiresAdmin: true }
      },
      {
        path: 'wallpapers',
        name: 'AdminWallpapers',
        component: () => import('@/views/admin/WallpapersManageView.vue'),
        meta: { title: '壁纸管理', requiresAuth: true, requiresAdmin: true }
      },
      {
        path: 'categories',
        name: 'AdminCategories',
        component: () => import('@/views/admin/CategoriesView.vue'),
        meta: { title: '分类与标签管理', requiresAuth: true, requiresAdmin: true }
      },
      {
        path: 'users',
        name: 'AdminUsers',
        component: () => import('@/views/admin/UsersView.vue'),
        meta: { title: '用户管理', requiresAuth: true, requiresAdmin: true }
      },
      {
        path: 'reports',
        name: 'AdminReports',
        component: () => import('@/views/admin/ReportsView.vue'),
        meta: { title: '举报处理', requiresAuth: true, requiresAdmin: true }
      }
    ]
  },
  {
    path: '/403',
    name: 'Forbidden',
    component: () => import('@/views/ForbiddenView.vue'),
    meta: { title: '无权限访问' }
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/'
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    return { top: 0 }
  }
})

router.beforeEach(async (to) => {
  const userStore = useUserStore()
  if (!userStore.initialized) {
    await userStore.init()
  }

  document.title = to.meta.title
    ? `${to.meta.title} · 拾光壁纸`
    : '拾光壁纸 · AI 原创桌面壁纸共创平台'

  if (to.meta.requiresAuth && !userStore.isLoggedIn) {
    return {
      path: '/login',
      query: { redirect: to.fullPath }
    }
  }

  if (to.meta.requiresAdmin && !userStore.isAdmin) {
    return { path: '/403' }
  }

  return true
})

export default router
