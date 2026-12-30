import axios from 'axios'
import { ElMessage } from 'element-plus'
import { getJSON, removeKey } from '@/utils/storage'

export const USE_MOCK = String(import.meta.env.VITE_USE_MOCK ?? 'true').toLowerCase() !== 'false'
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api'
const TOKEN_KEY = 'shiguang_auth_token'

const http = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json'
  }
})

http.interceptors.request.use(
  (config) => {
    const token = getJSON(TOKEN_KEY)
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

http.interceptors.response.use(
  (response) => {
    const payload = response.data
    if (payload && typeof payload === 'object' && 'code' in payload) {
      if (payload.code === 200) {
        return payload.data
      }
      const msg = payload.message || '请求处理失败'
      if (payload.code === 401) {
        removeKey(TOKEN_KEY)
      }
      ElMessage.error(msg)
      const err = new Error(msg)
      err.code = payload.code
      return Promise.reject(err)
    }
    return payload
  },
  (error) => {
    const msg =
      error?.response?.data?.message ||
      error?.message ||
      '网络异常，请稍后重试'
    ElMessage.error(msg)
    return Promise.reject(error)
  }
)

export default http
