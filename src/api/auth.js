import http, { USE_MOCK } from './request'
import { mockApi } from '@/mock'

export function loginApi(payload) {
  if (USE_MOCK) return mockApi.login(payload)
  return http.post('/auth/login', payload)
}

export function registerApi(payload) {
  if (USE_MOCK) return mockApi.register(payload)
  return http.post('/auth/register', payload)
}

export function fetchMeApi() {
  if (USE_MOCK) return mockApi.me()
  return http.get('/auth/me')
}

export function updateProfileApi(payload) {
  if (USE_MOCK) return mockApi.updateProfile(payload)
  return http.put('/user/profile', payload)
}

export function changePasswordApi(payload) {
  if (USE_MOCK) return mockApi.changePassword(payload)
  return http.put('/user/password', payload)
}
