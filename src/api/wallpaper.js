import http, { USE_MOCK } from './request'
import { mockApi } from '@/mock'

export function fetchCategoriesApi() {
  if (USE_MOCK) return mockApi.getCategories()
  return http.get('/categories')
}

export function fetchTagsApi() {
  if (USE_MOCK) return mockApi.getTags()
  return http.get('/tags')
}

export function fetchWallpapersApi(params) {
  if (USE_MOCK) return mockApi.getWallpapers(params)
  return http.get('/wallpapers', { params })
}

export function fetchRecommendationsApi(limit = 4) {
  if (USE_MOCK) return mockApi.getRecommendations(limit)
  return http.get('/wallpapers/recommendations', { params: { limit } })
}

export function fetchWallpaperDetailApi(id) {
  if (USE_MOCK) return mockApi.getWallpaperDetail(id)
  return http.get(`/wallpapers/${id}`)
}

export function createWallpaperApi(payload) {
  if (USE_MOCK) return mockApi.createWallpaper(payload)
  return http.post('/wallpapers', payload)
}

export function updateWallpaperApi(id, payload) {
  if (USE_MOCK) return mockApi.updateWallpaper(id, payload)
  return http.put(`/wallpapers/${id}`, payload)
}

export function deleteWallpaperApi(id) {
  if (USE_MOCK) return mockApi.deleteWallpaper(id)
  return http.delete(`/wallpapers/${id}`)
}

export function favoriteWallpaperApi(id, shouldFavorite) {
  if (USE_MOCK) return mockApi.toggleFavorite(id, shouldFavorite)
  return shouldFavorite
    ? http.post(`/wallpapers/${id}/favorite`)
    : http.delete(`/wallpapers/${id}/favorite`)
}

export function downloadWallpaperApi(id) {
  if (USE_MOCK) return mockApi.recordDownload(id)
  return http.post(`/wallpapers/${id}/download`)
}
