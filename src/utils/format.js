export function formatFileSize(bytes) {
  if (!bytes || Number.isNaN(bytes)) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  let val = Number(bytes)
  let idx = 0
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024
    idx += 1
  }
  return `${val >= 10 || idx === 0 ? val.toFixed(0) : val.toFixed(1)} ${units[idx]}`
}

export function formatCount(num) {
  const n = Number(num || 0)
  if (n >= 10000) return `${(n / 10000).toFixed(1)}w`
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`
  return String(n)
}

export function formatDateTime(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return String(iso)
  const pad = (v) => String(v).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function formatDate(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return String(iso)
  const pad = (v) => String(v).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function getResolutionTier(width, height) {
  const w = Number(width || 0)
  const h = Number(height || 0)
  if (w >= 3840 || h >= 2160) return { label: '4K', cls: 'is-4k' }
  if (w >= 2560 || h >= 1440) return { label: '2K', cls: 'is-2k' }
  return { label: '1080P', cls: 'is-fhd' }
}

export function getAspectRatioText(width, height) {
  const w = Number(width || 16)
  const h = Number(height || 9)
  const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b))
  const d = gcd(Math.round(w), Math.round(h))
  const rw = Math.round(w / d)
  const rh = Math.round(h / d)
  if (rw > 32) return `${(w / h).toFixed(2)}:1`
  return `${rw}:${rh}`
}

export const COLOR_PALETTE_OPTIONS = [
  { key: 'blue', label: '深蓝', hex: '#2563EB', aliases: ['蓝', '深蓝', '湛蓝', '青蓝', '海', 'sky', 'blue'] },
  { key: 'cyan', label: '青绿', hex: '#58E0C2', aliases: ['青', '青绿', '薄荷', '极光', '碧', 'cyan', 'teal'] },
  { key: 'gold', label: '暖金', hex: '#F6C76A', aliases: ['金', '暖金', '黄', '琥珀', '日出', '夕阳', 'gold', 'amber'] },
  { key: 'orange', label: '晚霞橙', hex: '#F59E56', aliases: ['橙', '暖橙', '夕阳', '日落', '晚霞', '红橙', 'orange'] },
  { key: 'green', label: '森绿', hex: '#34A876', aliases: ['绿', '森绿', '草绿', '翠', '森林', '竹', 'green'] },
  { key: 'dark', label: '玄黑', hex: '#1E293B', aliases: ['黑', '深色', '暗色', '炭黑', '夜', '夜景', 'dark', 'black'] },
  { key: 'red', label: '绯红', hex: '#E05A6D', aliases: ['红', '绯红', '朱红', '喜庆', '节日', '灯笼', 'red'] },
  { key: 'purple', label: '暮紫', hex: '#8B7AE8', aliases: ['紫', '暮紫', '薰衣草', '紫罗兰', '赛博', 'purple'] },
  { key: 'white', label: '云白', hex: '#CBD5E1', aliases: ['白', '浅灰', '雪', '云', '极简', '留白', 'white'] }
]

export function hexDistance(hexA, hexB) {
  const parse = (h) => {
    const clean = String(h || '#000000').replace('#', '')
    const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16)
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255]
  }
  const [r1, g1, b1] = parse(hexA)
  const [r2, g2, b2] = parse(hexB)
  return Math.sqrt((r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2)
}

export function matchWallpaperColor(colors, targetHex) {
  if (!Array.isArray(colors) || !targetHex) return false
  return colors.some((c) => hexDistance(c, targetHex) < 115)
}

export const STATUS_META = {
  approved: { label: '已通过', type: 'success', color: '#45D49C' },
  pending: { label: '待审核', type: 'warning', color: '#F6C76A' },
  rejected: { label: '已驳回', type: 'danger', color: '#F06E7A' },
  offline: { label: '已下架', type: 'info', color: '#8B9BB4' }
}

export const RISK_META = {
  low: { label: '低风险', color: '#45D49C', bg: 'rgba(69, 212, 156, 0.14)' },
  medium: { label: '中风险', color: '#F6C76A', bg: 'rgba(246, 199, 106, 0.15)' },
  high: { label: '高风险', color: '#F06E7A', bg: 'rgba(240, 110, 122, 0.15)' }
}

export const REPORT_STATUS_META = {
  pending: { label: '待处理', color: '#F6C76A' },
  resolved: { label: '已处理', color: '#45D49C' },
  ignored: { label: '已忽略', color: '#8B9BB4' }
}
