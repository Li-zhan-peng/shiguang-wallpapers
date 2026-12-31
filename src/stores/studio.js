import { defineStore } from 'pinia'
import { watch } from 'vue'
import { makeSeed } from '../mock/seed'
import { useMock } from '../api/request'
import { loadImages, clearImages } from '../utils/assets'
import * as auth from '../api/auth'
import * as wall from '../api/wallpaper'
import * as userApi from '../api/user'
import * as admin from '../api/admin'

const KEY = 'shiguang-studio-v1'
const empty = () => ({
  users: [],
  wallpapers: [],
  categories: [],
  tags: [],
  favorites: [],
  downloads: [],
  reports: [],
  audits: [],
  comments: [],
  notifications: [],
  unreadCount: 0,
  session: null
})

export const useStudioStore = defineStore('studio', {
  state: () => ({ db: empty(), ready: false, offlineError: '' }),
  getters: {
    currentUser: (s) => s.db.users.find((u) => u.id === s.db.session?.userId) || s.db.session?.user || null,
    isAdmin() {
      return this.currentUser?.role === 'admin'
    },
    approved: (s) => s.db.wallpapers.filter((w) => w.status === 'approved'),
    favoriteIds() {
      return this.db.favorites.filter((f) => f.userId === this.currentUser?.id).map((f) => f.wallpaperId)
    }
  },
  actions: {
    async initialize() {
      if (this.ready && !this.offlineError) return
      this.offlineError = ''
      if (useMock) {
        try {
          const saved = JSON.parse(localStorage.getItem(KEY))
          this.db = saved?.users && saved?.wallpapers ? { ...empty(), ...saved } : makeSeed()
        } catch {
          this.db = makeSeed()
        }
        for (const w of this.db.wallpapers) {
          if (w.id <= 24 && w.cover && !w.cover.startsWith('asset:') && !w.cover.startsWith('art:')) {
            w.cover = 'art:' + String(w.id).padStart(2, '0')
            w.original = w.cover
          }
        }
        await loadImages()
        watch(
          () => this.db,
          () => {
            try {
              localStorage.setItem(KEY, JSON.stringify(this.db))
            } catch (e) {
              console.error('演示数据保存失败', e)
            }
          },
          { deep: true, flush: 'sync' }
        )
        localStorage.setItem(KEY, JSON.stringify(this.db))
      } else {
        const token = localStorage.getItem('shiguang-token')
        if (token) {
          try {
            const user = await auth.me()
            this.db.session = { user, token }
          } catch {
            localStorage.removeItem('shiguang-token')
          }
        }
        await this.refresh()
      }
      this.ready = true
    },

    async refresh() {
      if (useMock) return
      try {
        const data = await wall.listWallpapers({})
        this.offlineError = ''
        this.db.wallpapers = data.items || data
        this.db.categories = data.categories || []
        this.db.tags = data.tags || []
        if (this.currentUser) {
          const [works, favorites, downloads, notifData] = await Promise.all([
            userApi.works(),
            userApi.favorites(),
            userApi.downloads(),
            userApi.notifications().catch(() => ({ items: [], unreadCount: 0 }))
          ])
          this.db.wallpapers = [
            ...new Map(
              [
                ...this.db.wallpapers,
                ...works,
                ...favorites.map((f) => f.wallpaper).filter(Boolean),
                ...downloads.map((f) => f.wallpaper).filter(Boolean)
              ].map((w) => [w.id, w])
            ).values()
          ]
          this.db.favorites = favorites
          this.db.downloads = downloads
          this.db.notifications = notifData?.items || []
          this.db.unreadCount = Number(notifData?.unreadCount || 0)
        }
        if (this.isAdmin) {
          const [dashboard, wallpapers, categories, tags, users, reports, audits, comments] = await Promise.all([
            admin.dashboard(),
            admin.list('wallpapers'),
            admin.list('categories'),
            admin.list('tags'),
            admin.list('users'),
            admin.list('reports'),
            admin.auditLog(),
            admin.list('comments').catch(() => [])
          ])
          Object.assign(this.db, { wallpapers, categories, tags, users, reports, audits, comments, ...dashboard })
        }
      } catch (e) {
        this.offlineError = e?.message || '无法连接后端服务，请确认后端已启动'
        throw e
      }
    },

    async loadNotifications() {
      if (!this.currentUser) return
      try {
        const res = await userApi.notifications()
        this.db.notifications = res?.items || []
        this.db.unreadCount = Number(res?.unreadCount || 0)
      } catch {
        // ignore transient poll error
      }
    },

    async markNotificationsRead() {
      if (!this.currentUser) return
      await userApi.markNotificationsRead()
      this.db.notifications = (this.db.notifications || []).map((n) => ({ ...n, isRead: true }))
      this.db.unreadCount = 0
    },

    async signIn(data) {
      const result = await auth.login(data)
      this.db.session = { userId: result.user.id, user: result.user, token: result.token }
      localStorage.setItem('shiguang-token', result.token)
      await this.refresh()
      return result.user
    },

    signOut() {
      this.db.session = null
      localStorage.removeItem('shiguang-token')
      if (!useMock) {
        this.db = empty()
        this.refresh().catch(console.error)
      }
    },

    async register(data) {
      return auth.register(data)
    },

    async perform(fn, ...args) {
      const result = await fn(...args)
      if (!useMock && fn === userApi.profile && this.db.session) this.db.session.user = result
      await this.refresh()
      return result
    },

    async reset() {
      if (!useMock) return
      this.db = makeSeed()
      localStorage.removeItem('shiguang-token')
      await clearImages()
      localStorage.setItem(KEY, JSON.stringify(this.db))
    }
  }
})
