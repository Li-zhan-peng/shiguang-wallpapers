import { defineStore } from 'pinia'
import { ref } from 'vue'
import {
  fetchCategoriesApi,
  fetchTagsApi,
  fetchWallpapersApi,
  fetchRecommendationsApi,
  fetchWallpaperDetailApi,
  createWallpaperApi,
  updateWallpaperApi,
  deleteWallpaperApi
} from '@/api/wallpaper'

export const useWallpaperStore = defineStore('wallpaper', () => {
  const categories = ref([])
  const tags = ref([])
  const metaLoaded = ref(false)
  const dataVersion = ref(0)

  function bumpVersion() {
    dataVersion.value += 1
  }

  async function loadMeta(force = false) {
    if (metaLoaded.value && !force) return
    const [cats, tagList] = await Promise.all([fetchCategoriesApi(), fetchTagsApi()])
    categories.value = cats || []
    tags.value = tagList || []
    metaLoaded.value = true
  }

  async function getWallpapers(params) {
    return fetchWallpapersApi(params)
  }

  async function getRecommendations(limit = 4) {
    return fetchRecommendationsApi(limit)
  }

  async function getDetail(id) {
    return fetchWallpaperDetailApi(id)
  }

  async function createWallpaper(payload) {
    const created = await createWallpaperApi(payload)
    await loadMeta(true)
    bumpVersion()
    return created
  }

  async function updateWallpaper(id, payload) {
    const updated = await updateWallpaperApi(id, payload)
    await loadMeta(true)
    bumpVersion()
    return updated
  }

  async function deleteWallpaper(id) {
    const res = await deleteWallpaperApi(id)
    await loadMeta(true)
    bumpVersion()
    return res
  }

  return {
    categories,
    tags,
    metaLoaded,
    dataVersion,
    bumpVersion,
    loadMeta,
    getWallpapers,
    getRecommendations,
    getDetail,
    createWallpaper,
    updateWallpaper,
    deleteWallpaper
  }
})
