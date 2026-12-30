import { defineStore } from 'pinia'
import { favoriteWallpaperApi, downloadWallpaperApi } from '@/api/wallpaper'
import { submitReportApi } from '@/api/report'
import { fetchMyFavoritesApi, fetchMyDownloadsApi, fetchMyWorksApi } from '@/api/user'
import { useWallpaperStore } from './wallpaper'
import { triggerWallpaperDownload } from '@/utils/download'

export const useInteractionStore = defineStore('interaction', () => {
  const wallpaperStore = useWallpaperStore()

  async function toggleFavorite(wallpaper) {
    const targetState = !wallpaper.isFavorited
    const res = await favoriteWallpaperApi(wallpaper.id, targetState)
    wallpaper.isFavorited = res.isFavorited
    wallpaper.favoriteCount = res.favoriteCount
    wallpaperStore.bumpVersion()
    return res
  }

  async function downloadWallpaper(wallpaper) {
    const res = await downloadWallpaperApi(wallpaper.id)
    wallpaper.downloadCount = res.downloadCount
    await triggerWallpaperDownload(res.wallpaper || wallpaper)
    wallpaperStore.bumpVersion()
    return res
  }

  async function reportWallpaper(wallpaperId, payload) {
    const created = await submitReportApi(wallpaperId, payload)
    wallpaperStore.bumpVersion()
    return created
  }

  async function getMyWorks(params) {
    return fetchMyWorksApi(params)
  }

  async function getMyFavorites() {
    return fetchMyFavoritesApi()
  }

  async function getMyDownloads(params) {
    return fetchMyDownloadsApi(params)
  }

  return {
    toggleFavorite,
    downloadWallpaper,
    reportWallpaper,
    getMyWorks,
    getMyFavorites,
    getMyDownloads
  }
})
