import http, { USE_MOCK } from './request'
import { mockApi } from '@/mock'

export function submitReportApi(wallpaperId, payload) {
  if (USE_MOCK) return mockApi.submitReport({ wallpaperId, ...payload })
  return http.post(`/wallpapers/${wallpaperId}/report`, payload)
}

export function fetchReportsApi(params) {
  if (USE_MOCK) return mockApi.getReports(params)
  return http.get('/admin/reports', { params })
}

export function handleReportApi(id, payload) {
  if (USE_MOCK) return mockApi.handleReport(id, payload)
  return http.put(`/admin/reports/${id}`, payload)
}
