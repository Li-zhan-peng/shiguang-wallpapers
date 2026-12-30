function sanitizeFileName(name) {
  return String(name || 'wallpaper')
    .replace(/[\\/:*?"<>|]+/g, '_')
    .trim()
    .slice(0, 60)
}

export async function triggerWallpaperDownload(wallpaper) {
  if (!wallpaper) return false
  const src = wallpaper.original || wallpaper.cover
  if (!src) return false

  const baseName = sanitizeFileName(wallpaper.title)
  const format = String(wallpaper.fileFormat || 'SVG').toLowerCase()
  const ext = ['png', 'jpg', 'jpeg', 'webp', 'svg'].includes(format) ? format : 'png'

  try {
    const link = document.createElement('a')
    link.href = src
    link.download = `${baseName}_${wallpaper.resolution || '4K'}.${src.startsWith('data:image/svg+xml') ? 'svg' : ext}`
    link.rel = 'noopener noreferrer'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    return true
  } catch {
    return false
  }
}

export function readImageMetadata(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('读取图片文件失败'))
    reader.onload = () => {
      const dataUrl = String(reader.result || '')
      const img = new Image()
      img.onerror = () => reject(new Error('无法解析该图片内容'))
      img.onload = () => {
        resolve({
          dataUrl,
          width: img.naturalWidth,
          height: img.naturalHeight
        })
      }
      img.src = dataUrl
    }
    reader.readAsDataURL(file)
  })
}
