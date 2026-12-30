import http, { USE_MOCK } from './request'
import { mockApi } from '@/mock'

export function fetchDashboardApi() {
  if (USE_MOCK) return mockApi.getDashboard()
  return http.get('/admin/dashboard')
}

export function fetchReviewsApi(params) {
  if (USE_MOCK) return mockApi.getReviews(params)
  return http.get('/admin/reviews', { params })
}

export function auditWallpaperApi(id, payload) {
  if (USE_MOCK) return mockApi.auditWallpaper(id, payload)
  return http.put(`/admin/wallpapers/${id}/audit`, payload)
}

export function batchApproveWallpapersApi(ids) {
  if (USE_MOCK) return mockApi.batchApproveWallpapers(ids)
  return http.put('/admin/wallpapers/batch-approve', { ids })
}

export function fetchAdminWallpapersApi(params) {
  if (USE_MOCK) return mockApi.getAdminWallpapers(params)
  return http.get('/admin/wallpapers', { params })
}

export function createCategoryApi(payload) {
  if (USE_MOCK) return mockApi.createCategory(payload)
  return http.post('/admin/categories', payload)
}

export function updateCategoryApi(id, payload) {
  if (USE_MOCK) return mockApi.updateCategory(id, payload)
  return http.put(`/admin/categories/${id}`, payload)
}

export function deleteCategoryApi(id) {
  if (USE_MOCK) return mockApi.deleteCategory(id)
  return http.delete(`/admin/categories/${id}`)
}

export function createTagApi(payload) {
  if (USE_MOCK) return mockApi.createTag(payload)
  return http.post('/admin/tags', payload)
}

export function updateTagApi(id, payload) {
  if (USE_MOCK) return mockApi.updateTag(id, payload)
  return http.put(`/admin/tags/${id}`, payload)
}

export function deleteTagApi(id) {
  if (USE_MOCK) return mockApi.deleteTag(id)
  return http.delete(`/admin/tags/${id}`)
}

export function fetchAdminUsersApi(params) {
  if (USE_MOCK) return mockApi.getAdminUsers(params)
  return http.get('/admin/users', { params })
}

export function createUserApi(payload) {
  if (USE_MOCK) return mockApi.createUser(payload)
  return http.post('/admin/users', payload)
}

export function updateUserApi(id, payload) {
  if (USE_MOCK) return mockApi.updateUser(id, payload)
  return http.put(`/admin/users/${id}`, payload)
}

export function resetUserPasswordApi(id, newPassword) {
  if (USE_MOCK) return mockApi.resetUserPassword(id, newPassword)
  return http.put(`/admin/users/${id}/password`, { newPassword })
}

export function deleteUserApi(id) {
  if (USE_MOCK) return mockApi.deleteUser(id)
  return http.delete(`/admin/users/${id}`)
}
