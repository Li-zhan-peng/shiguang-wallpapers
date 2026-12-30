import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  loginApi,
  registerApi,
  fetchMeApi,
  updateProfileApi,
  changePasswordApi
} from '@/api/auth'
import { getJSON, setJSON, removeKey } from '@/utils/storage'
import { TOKEN_KEY, CURRENT_USER_KEY, resetMockDatabase } from '@/mock'
import { USE_MOCK } from '@/api/request'

export const useUserStore = defineStore('user', () => {
  const token = ref(getJSON(TOKEN_KEY, '') || '')
  const userInfo = ref(getJSON(CURRENT_USER_KEY, null))
  const initialized = ref(false)

  const isLoggedIn = computed(() => Boolean(token.value && userInfo.value))
  const isAdmin = computed(() => isLoggedIn.value && userInfo.value?.role === 'admin')
  const canUpload = computed(() => isLoggedIn.value && userInfo.value?.role === 'user')
  const displayName = computed(() => userInfo.value?.nickname || userInfo.value?.username || '游客')

  function persistSession(newToken, newUser) {
    token.value = newToken
    userInfo.value = newUser
    setJSON(TOKEN_KEY, newToken)
    setJSON(CURRENT_USER_KEY, newUser)
  }

  function clearSession() {
    token.value = ''
    userInfo.value = null
    removeKey(TOKEN_KEY)
    removeKey(CURRENT_USER_KEY)
  }

  async function init() {
    if (initialized.value) return
    initialized.value = true
    if (!token.value) return
    try {
      const me = await fetchMeApi()
      if (me) {
        userInfo.value = me
        setJSON(CURRENT_USER_KEY, me)
      }
    } catch {
      clearSession()
    }
  }

  async function login(credentials) {
    const res = await loginApi(credentials)
    persistSession(res.token, res.user)
    return res.user
  }

  async function register(payload) {
    const res = await registerApi(payload)
    persistSession(res.token, res.user)
    return res.user
  }

  async function updateProfile(payload) {
    const updated = await updateProfileApi(payload)
    userInfo.value = updated
    setJSON(CURRENT_USER_KEY, updated)
    return updated
  }

  async function changePassword(payload) {
    return changePasswordApi(payload)
  }

  function logout() {
    clearSession()
  }

  function resetDemoData() {
    if (USE_MOCK) {
      resetMockDatabase()
    }
    clearSession()
    initialized.value = false
  }

  return {
    token,
    userInfo,
    initialized,
    isLoggedIn,
    isAdmin,
    canUpload,
    displayName,
    init,
    login,
    register,
    updateProfile,
    changePassword,
    logout,
    resetDemoData
  }
})
