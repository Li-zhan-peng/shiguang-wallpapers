import http, { USE_MOCK } from './request'
import { mockApi } from '@/mock'

export function aiTagWallpaperApi(payload) {
  if (USE_MOCK) return mockApi.aiTagWallpaper(payload)
  return http.post('/ai/tag-wallpaper', payload)
}

export function aiSearchWallpapersApi(query) {
  if (USE_MOCK) return mockApi.aiSearch(query)
  return http.post('/ai/search', { query })
}
