import http, { USE_MOCK } from './request'
import { mockApi } from '@/mock'

export function fetchMyWorksApi(params) {
  if (USE_MOCK) return mockApi.getMyWorks(params)
  return http.get('/user/works', { params })
}

export function fetchMyFavoritesApi() {
  if (USE_MOCK) return mockApi.getMyFavorites()
  return http.get('/user/favorites')
}

export function fetchMyDownloadsApi(params) {
  if (USE_MOCK) return mockApi.getMyDownloads(params)
  return http.get('/user/downloads', { params })
}
