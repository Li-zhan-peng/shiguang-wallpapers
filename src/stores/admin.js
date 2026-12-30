import { defineStore } from 'pinia'
import {
  fetchDashboardApi,
  fetchReviewsApi,
  auditWallpaperApi,
  batchApproveWallpapersApi,
  fetchAdminWallpapersApi,
  createCategoryApi,
  updateCategoryApi,
  deleteCategoryApi,
  createTagApi,
  updateTagApi,
  deleteTagApi,
  fetchAdminUsersApi,
  createUserApi,
  updateUserApi,
  resetUserPasswordApi,
  deleteUserApi
} from '@/api/admin'
import { fetchReportsApi, handleReportApi } from '@/api/report'
import { useWallpaperStore } from './wallpaper'
import { ref } from 'vue'

export const useAdminStore = defineStore('admin', () => {
  const wallpaperStore = useWallpaperStore()
  const pendingCount = ref(0)
  const pendingReportsCount = ref(0)

  async function getDashboard() {
    const data = await fetchDashboardApi()
    pendingCount.value = data.stats.pendingCount
    pendingReportsCount.value = data.stats.pendingReports
    return data
  }

  async function getReviews(params) {
    const data = await fetchReviewsApi(params)
    pendingCount.value = data.counts.pending
    return data
  }

  async function auditWallpaper(id, payload) {
    const res = await auditWallpaperApi(id, payload)
    await wallpaperStore.loadMeta(true)
    wallpaperStore.bumpVersion()
    return res
  }

  async function batchApprove(ids) {
    const res = await batchApproveWallpapersApi(ids)
    await wallpaperStore.loadMeta(true)
    wallpaperStore.bumpVersion()
    return res
  }

  async function getWallpapers(params) {
    return fetchAdminWallpapersApi(params)
  }

  async function createCategory(payload) {
    const res = await createCategoryApi(payload)
    await wallpaperStore.loadMeta(true)
    wallpaperStore.bumpVersion()
    return res
  }

  async function updateCategory(id, payload) {
    const res = await updateCategoryApi(id, payload)
    await wallpaperStore.loadMeta(true)
    wallpaperStore.bumpVersion()
    return res
  }

  async function deleteCategory(id) {
    const res = await deleteCategoryApi(id)
    await wallpaperStore.loadMeta(true)
    wallpaperStore.bumpVersion()
    return res
  }

  async function createTag(payload) {
    const res = await createTagApi(payload)
    await wallpaperStore.loadMeta(true)
    wallpaperStore.bumpVersion()
    return res
  }

  async function updateTag(id, payload) {
    const res = await updateTagApi(id, payload)
    await wallpaperStore.loadMeta(true)
    wallpaperStore.bumpVersion()
    return res
  }

  async function deleteTag(id) {
    const res = await deleteTagApi(id)
    await wallpaperStore.loadMeta(true)
    wallpaperStore.bumpVersion()
    return res
  }

  async function getUsers(params) {
    return fetchAdminUsersApi(params)
  }

  async function createUser(payload) {
    return createUserApi(payload)
  }

  async function updateUser(id, payload) {
    return updateUserApi(id, payload)
  }

  async function resetUserPassword(id, pwd) {
    return resetUserPasswordApi(id, pwd)
  }

  async function deleteUser(id) {
    return deleteUserApi(id)
  }

  async function getReports(params) {
    const data = await fetchReportsApi(params)
    pendingReportsCount.value = data.counts.pending
    return data
  }

  async function handleReport(id, payload) {
    const res = await handleReportApi(id, payload)
    wallpaperStore.bumpVersion()
    return res
  }

  return {
    pendingCount,
    pendingReportsCount,
    getDashboard,
    getReviews,
    auditWallpaper,
    batchApprove,
    getWallpapers,
    createCategory,
    updateCategory,
    deleteCategory,
    createTag,
    updateTag,
    deleteTag,
    getUsers,
    createUser,
    updateUser,
    resetUserPassword,
    deleteUser,
    getReports,
    handleReport
  }
})
