import { createRouter, createWebHistory } from 'vue-router'
import { useStudioStore } from '../stores/studio'
import PublicLayout from '../layouts/PublicLayout.vue'
import UserLayout from '../layouts/UserLayout.vue'
import AdminLayout from '../layouts/AdminLayout.vue'

const routes = [
  {
    path: '/',
    component: PublicLayout,
    children: [
      { path: '', component: () => import('../views/user/Home.vue'), meta: { title: '发现壁纸' } },
      { path: 'wallpapers', component: () => import('../views/user/Explore.vue'), meta: { title: '壁纸广场' } },
      { path: 'wallpapers/:id', component: () => import('../views/user/Detail.vue'), meta: { title: '壁纸详情' } },
      { path: 'login', component: () => import('../views/user/Auth.vue'), meta: { title: '登录' } },
      { path: 'register', component: () => import('../views/user/Auth.vue'), meta: { title: '注册' } }
    ]
  },
  {
    path: '/user',
    component: UserLayout,
    meta: { auth: true },
    children: [
      { path: '', redirect: '/user/profile' },
      ...[
        ['profile', '个人资料', () => import('../views/user/Profile.vue')],
        ['upload', '创作者中心', () => import('../views/user/Upload.vue')],
        ['works', '我的作品', () => import('../views/user/Works.vue')],
        ['favorites', '我的收藏', () => import('../views/user/Favorites.vue')],
        ['downloads', '我的下载', () => import('../views/user/Downloads.vue')]
      ].map(([path, title, component]) => ({ path, component, meta: { title } })),
      { path: 'edit/:id', component: () => import('../views/user/Upload.vue'), meta: { title: '修改投稿' } }
    ]
  },
  {
    path: '/admin',
    component: AdminLayout,
    meta: { admin: true },
    children: [
      { path: '', redirect: '/admin/dashboard' },
      { path: 'dashboard', component: () => import('../views/admin/Dashboard.vue'), meta: { title: '数据看板' } },
      { path: 'reviews', component: () => import('../views/admin/Reviews.vue'), meta: { title: '审核中心' } },
      ...[
        ['wallpapers', '壁纸管理'],
        ['categories', '分类与标签'],
        ['users', '用户管理'],
        ['reports', '举报处理'],
        ['comments', '评论管理']
      ].map(([path, title]) => ({
        path,
        component: () => import('../views/admin/Manage.vue'),
        meta: { title, resource: path }
      }))
    ]
  },
  {
    path: '/:pathMatch(.*)*',
    component: PublicLayout,
    children: [{ path: '', component: () => import('../views/user/NotFound.vue'), meta: { title: '页面不存在' } }]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, saved) {
    return saved || { top: 0 }
  }
})

router.beforeEach((to) => {
  const s = useStudioStore()
  if ((to.meta.auth || to.meta.admin) && !s.currentUser) return { path: '/login', query: { redirect: to.fullPath } }
  if (to.meta.admin && !s.isAdmin) return { path: '/', query: { notice: 'permission' } }
  if (to.path === '/user/upload' && s.isAdmin) return '/admin/dashboard'
})

router.afterEach((to) => {
  document.title = to.meta.title ? to.meta.title + ' · lumiwall' : 'lumiwall · 桌面艺术画廊'
})

export default router
