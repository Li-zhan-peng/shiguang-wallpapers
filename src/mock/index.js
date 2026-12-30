import { createSeedDatabase } from './seed'
import { getJSON, setJSON, removeKey } from '@/utils/storage'
import { COLOR_PALETTE_OPTIONS, matchWallpaperColor } from '@/utils/format'

const DB_KEY = 'shiguang_wallpaper_mock_db_v1'
const TOKEN_KEY = 'shiguang_auth_token'
const CURRENT_USER_KEY = 'shiguang_current_user'

function loadDB() {
  const cached = getJSON(DB_KEY)
  if (cached && Array.isArray(cached.wallpapers) && Array.isArray(cached.users)) {
    return cached
  }
  const seed = createSeedDatabase()
  setJSON(DB_KEY, seed)
  return seed
}

function saveDB(db) {
  setJSON(DB_KEY, db)
}

export function resetMockDatabase() {
  const seed = createSeedDatabase()
  setJSON(DB_KEY, seed)
  return seed
}

function delay(min = 180, max = 360) {
  const ms = Math.floor(Math.random() * (max - min)) + min
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function makeError(message, code = 400) {
  const err = new Error(message)
  err.code = code
  return err
}

function sanitizeUser(u) {
  if (!u) return null
  const { password, ...safe } = u
  return safe
}

function getCurrentUserFromStorage(db) {
  const stored = getJSON(CURRENT_USER_KEY)
  if (!stored || !stored.id) return null
  const fresh = db.users.find((u) => u.id === stored.id)
  return fresh || null
}

function enrichWallpaper(w, db, currentUserId) {
  const isFavorited = currentUserId
    ? db.favorites.some((f) => f.userId === currentUserId && f.wallpaperId === w.id)
    : false
  const cat = db.categories.find((c) => c.id === w.categoryId)
  const author = db.users.find((u) => u.id === w.authorId)
  return {
    ...w,
    categoryName: cat ? cat.name : w.categoryName,
    authorName: author ? author.nickname : w.authorName,
    authorAvatar: author ? author.avatarColor : w.authorAvatar,
    isFavorited
  }
}

function parseAiQuery(queryText, db) {
  const raw = String(queryText || '').trim()
  const lower = raw.toLowerCase()
  const parsed = {
    raw,
    keywords: [],
    colors: [],
    colorHexes: [],
    categories: [],
    categoryIds: [],
    minResolution: null,
    minWidth: 0
  }
  if (!raw) return parsed

  // Resolution detection
  if (/4k|3840|超清|uhd/.test(lower)) {
    parsed.minResolution = '3840×2160'
    parsed.minWidth = 3840
  } else if (/2k|2560|qhd/.test(lower)) {
    parsed.minResolution = '2560×1440'
    parsed.minWidth = 2560
  } else if (/1080|fhd|全高清/.test(lower)) {
    parsed.minResolution = '1920×1080'
    parsed.minWidth = 1920
  }

  // Color detection
  COLOR_PALETTE_OPTIONS.forEach((opt) => {
    if (opt.aliases.some((a) => lower.includes(a))) {
      parsed.colors.push(opt.label)
      parsed.colorHexes.push(opt.hex)
    }
  })

  // Category detection
  const catAlias = {
    1: ['自然', '风光', '风景', '山', '雪山', '海', '极光', '森林', '湖'],
    2: ['城市', '建筑', '夜景', '天际线', '桥', '都市', '街景'],
    3: ['极简', '留白', '简约', '干净', '克制', '日蚀', '沙丘'],
    4: ['科技', '程序员', '编程', '代码', '未来', '极客', '机械', '太空', '宇宙'],
    5: ['抽象', '玻璃', '流体', '棱镜', '光影', '波纹', '艺术'],
    6: ['动漫', '插画', '二次元', '列车', '云端', '治愈', '国风', '水墨'],
    7: ['节日', '春节', '新年', '元宵', '灯笼', '孔明灯', '庆典'],
    8: ['动物', '鲸', '蓝鲸', '鹿', '锦鲤', '生灵']
  }
  db.categories.forEach((c) => {
    const aliases = catAlias[c.id] || [c.name]
    if (lower.includes(c.name) || aliases.some((a) => lower.includes(a))) {
      parsed.categories.push(c.name)
      parsed.categoryIds.push(c.id)
    }
  })

  // Extract meaningful tokens/tags
  db.tags.forEach((t) => {
    if (lower.includes(t.name.toLowerCase())) {
      parsed.keywords.push(t.name)
    }
  })

  const extraWords = ['桌面', '壁纸', '背景', '程序员', '极客', '护眼', '暗色', '深色', '夜间', '氛围', '治愈', '科幻', '夜景', '海洋', '星空', '日出', '夕阳', '山峰', '森林', '极光', '国风']
  extraWords.forEach((w) => {
    if (lower.includes(w) && !parsed.keywords.includes(w)) {
      parsed.keywords.push(w)
    }
  })

  if (!parsed.keywords.length && !parsed.colors.length && !parsed.categories.length && !parsed.minResolution) {
    parsed.keywords = raw.split(/\s+/).filter(Boolean).slice(0, 4)
  }

  return parsed
}

export const mockApi = {
  // ===== Auth =====
  async login({ username, password }) {
    await delay(260, 420)
    const db = loadDB()
    const uname = String(username || '').trim()
    const user = db.users.find((u) => u.username === uname)
    if (!user || user.password !== String(password || '')) {
      throw makeError('用户名或密码错误，请核对后重试', 401)
    }
    if (user.status === 'disabled') {
      throw makeError('该账号已被管理员禁用，暂时无法登录', 403)
    }
    const token = `sg_mock_${user.id}_${Date.now()}`
    setJSON(TOKEN_KEY, token)
    setJSON(CURRENT_USER_KEY, sanitizeUser(user))
    return { token, user: sanitizeUser(user) }
  },

  async register({ username, nickname, email, password }) {
    await delay(280, 450)
    const db = loadDB()
    const uname = String(username || '').trim()
    if (db.users.some((u) => u.username.toLowerCase() === uname.toLowerCase())) {
      throw makeError('该用户名已被占用，请更换其他用户名', 409)
    }
    if (db.users.some((u) => u.email.toLowerCase() === String(email || '').trim().toLowerCase())) {
      throw makeError('该邮箱已被注册', 409)
    }
    const palette = ['#58E0C2', '#6AA9F8', '#F6C76A', '#F59E56', '#8B7AE8', '#45D49C']
    const newUser = {
      id: db.nextIds.user++,
      username: uname,
      nickname: String(nickname || uname).trim(),
      email: String(email || '').trim(),
      password: String(password || ''),
      role: 'user',
      status: 'active',
      avatarColor: palette[newUserIdSeed(db.users.length) % palette.length],
      avatarText: String(nickname || uname).trim().slice(0, 1).toUpperCase(),
      bio: '热爱桌面美学的拾光创作者。',
      createdAt: new Date().toISOString()
    }
    db.users.push(newUser)
    saveDB(db)
    const token = `sg_mock_${newUser.id}_${Date.now()}`
    setJSON(TOKEN_KEY, token)
    setJSON(CURRENT_USER_KEY, sanitizeUser(newUser))
    return { token, user: sanitizeUser(newUser) }
  },

  async me() {
    await delay(120, 220)
    const db = loadDB()
    const user = getCurrentUserFromStorage(db)
    if (!user) throw makeError('未登录', 401)
    if (user.status === 'disabled') {
      removeKey(TOKEN_KEY)
      removeKey(CURRENT_USER_KEY)
      throw makeError('该账号已被禁用', 403)
    }
    setJSON(CURRENT_USER_KEY, sanitizeUser(user))
    return sanitizeUser(user)
  },

  async updateProfile(payload) {
    await delay(220, 340)
    const db = loadDB()
    const user = getCurrentUserFromStorage(db)
    if (!user) throw makeError('请先登录', 401)
    if (payload.nickname !== undefined) user.nickname = String(payload.nickname).trim()
    if (payload.email !== undefined) user.email = String(payload.email).trim()
    if (payload.bio !== undefined) user.bio = String(payload.bio).trim()
    if (payload.avatarColor !== undefined) user.avatarColor = payload.avatarColor
    if (payload.avatarText !== undefined) user.avatarText = String(payload.avatarText).trim().slice(0, 2) || user.nickname.slice(0, 1)
    saveDB(db)
    const safe = sanitizeUser(user)
    setJSON(CURRENT_USER_KEY, safe)
    return safe
  },

  async changePassword({ oldPassword, newPassword }) {
    await delay(220, 360)
    const db = loadDB()
    const user = getCurrentUserFromStorage(db)
    if (!user) throw makeError('请先登录', 401)
    if (user.password !== String(oldPassword || '')) {
      throw makeError('当前旧密码输入不正确', 400)
    }
    user.password = String(newPassword || '')
    saveDB(db)
    return { updated: true }
  },

  // ===== Meta (Public) =====
  async getCategories() {
    await delay(80, 160)
    const db = loadDB()
    return db.categories.map((c) => ({
      ...c,
      approvedCount: db.wallpapers.filter((w) => w.categoryId === c.id && w.status === 'approved').length,
      totalCount: db.wallpapers.filter((w) => w.categoryId === c.id).length
    }))
  },

  async getTags() {
    await delay(80, 160)
    const db = loadDB()
    return db.tags.map((t) => ({
      ...t,
      usageCount: db.wallpapers.filter((w) => w.tags.includes(t.name)).length
    }))
  },

  // ===== Public Wallpapers =====
  async getWallpapers(params = {}) {
    await delay(180, 320)
    const db = loadDB()
    const currentUser = getCurrentUserFromStorage(db)
    const currentUserId = currentUser ? currentUser.id : null

    const {
      q = '',
      categoryId = '',
      color = '',
      tags = [],
      resolution = '',
      sort = 'latest',
      page = 1,
      pageSize = 12,
      aiMode = false
    } = params

    let list = db.wallpapers.filter((w) => w.status === 'approved')
    let aiParsed = null

    if (aiMode && q && String(q).trim()) {
      aiParsed = parseAiQuery(q, db)
      list = list
        .map((w) => {
          let score = 0
          const hay = `${w.title} ${w.description} ${w.categoryName} ${w.tags.join(' ')}`.toLowerCase()
          if (aiParsed.raw && hay.includes(aiParsed.raw.toLowerCase())) score += 8
          aiParsed.keywords.forEach((kw) => {
            if (kw === '程序员' || kw === '极客') {
              if (w.tags.includes('编程') || w.categoryId === 4 || hay.includes('极简')) score += 4
            } else if (hay.includes(kw.toLowerCase())) {
              score += 3
            }
          })
          aiParsed.colorHexes.forEach((hex) => {
            if (matchWallpaperColor(w.colors, hex)) score += 4
          })
          if (aiParsed.categoryIds.includes(w.categoryId)) score += 4
          if (aiParsed.minWidth && w.width >= aiParsed.minWidth) score += 2
          return { w, score }
        })
        .filter((item) => item.score > 0 && (!aiParsed.minWidth || item.w.width >= aiParsed.minWidth))
        .sort((a, b) => b.score - a.score || b.w.downloadCount - a.w.downloadCount)
        .map((item) => item.w)
    } else if (q && String(q).trim()) {
      const kw = String(q).trim().toLowerCase()
      list = list.filter((w) => {
        const hay = `${w.title} ${w.description} ${w.categoryName} ${w.tags.join(' ')} ${w.authorName}`.toLowerCase()
        return hay.includes(kw)
      })
    }

    if (categoryId) {
      const cid = Number(categoryId)
      list = list.filter((w) => w.categoryId === cid)
    }

    if (color) {
      const opt = COLOR_PALETTE_OPTIONS.find((c) => c.key === color || c.hex === color)
      const targetHex = opt ? opt.hex : color
      list = list.filter((w) => matchWallpaperColor(w.colors, targetHex))
    }

    const tagArr = Array.isArray(tags) ? tags.filter(Boolean) : String(tags || '').split(',').filter(Boolean)
    if (tagArr.length) {
      list = list.filter((w) => tagArr.every((t) => w.tags.includes(t)))
    }

    if (resolution) {
      const minW = Number(String(resolution).split(/[×x]/i)[0]) || 0
      if (minW) list = list.filter((w) => w.width >= minW)
    }

    if (!(aiMode && q)) {
      if (sort === 'downloads') {
        list.sort((a, b) => b.downloadCount - a.downloadCount)
      } else if (sort === 'favorites') {
        list.sort((a, b) => b.favoriteCount - a.favoriteCount)
      } else {
        list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      }
    }

    const total = list.length
    const p = Math.max(1, Number(page) || 1)
    const ps = Math.max(1, Number(pageSize) || 12)
    const start = (p - 1) * ps
    const items = list.slice(start, start + ps).map((w) => enrichWallpaper(w, db, currentUserId))

    return { items, total, page: p, pageSize: ps, aiParsed }
  },

  async getRecommendations(limit = 4) {
    await delay(140, 260)
    const db = loadDB()
    const currentUser = getCurrentUserFromStorage(db)
    const currentUserId = currentUser ? currentUser.id : null
    const approved = db.wallpapers.filter((w) => w.status === 'approved')

    const favIds = currentUserId
      ? db.favorites.filter((f) => f.userId === currentUserId).map((f) => f.wallpaperId)
      : []

    const tagWeights = {}
    const catWeights = {}
    favIds.forEach((fid) => {
      const fw = approved.find((w) => w.id === fid)
      if (!fw) return
      catWeights[fw.categoryId] = (catWeights[fw.categoryId] || 0) + 2
      fw.tags.forEach((t) => {
        tagWeights[t] = (tagWeights[t] || 0) + 1
      })
    })

    const hasPreference = Object.keys(tagWeights).length > 0
    const ranked = approved
      .map((w) => {
        let score = 0
        if (hasPreference) {
          if (favIds.includes(w.id)) score -= 3 // prioritize fresh discoveries
          score += catWeights[w.categoryId] || 0
          w.tags.forEach((t) => {
            score += (tagWeights[t] || 0) * 1.6
          })
          score += w.favoriteCount / 500
        } else {
          score = w.favoriteCount * 0.7 + w.downloadCount * 0.3
        }
        return { w, score }
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((r) => ({
        ...enrichWallpaper(r.w, db, currentUserId),
        recommendReason: hasPreference
          ? `与你收藏偏好相似 · 匹配「${r.w.tags.find((t) => tagWeights[t]) || r.w.categoryName}」`
          : `社区高口碑精选 · ${r.w.categoryName}`
      }))

    return { items: ranked, personalized: hasPreference }
  },

  async getWallpaperDetail(id) {
    await delay(160, 280)
    const db = loadDB()
    const currentUser = getCurrentUserFromStorage(db)
    const currentUserId = currentUser ? currentUser.id : null
    const target = db.wallpapers.find((w) => w.id === Number(id))
    if (!target) throw makeError('未找到该壁纸作品', 404)

    const isOwner = currentUser && currentUser.id === target.authorId
    const isAdmin = currentUser && currentUser.role === 'admin'
    if (target.status !== 'approved' && !isOwner && !isAdmin) {
      throw makeError('该壁纸暂未公开或已下架', 403)
    }

    const similar = db.wallpapers
      .filter((w) => w.status === 'approved' && w.id !== target.id)
      .map((w) => {
        let score = w.categoryId === target.categoryId ? 3 : 0
        w.tags.forEach((t) => {
          if (target.tags.includes(t)) score += 2
        })
        return { w, score }
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score || b.w.downloadCount - a.w.downloadCount)
      .slice(0, 4)
      .map((item) => enrichWallpaper(item.w, db, currentUserId))

    return {
      wallpaper: enrichWallpaper(target, db, currentUserId),
      similar
    }
  },

  // ===== User Wallpaper Actions =====
  async createWallpaper(payload) {
    await delay(300, 480)
    const db = loadDB()
    const user = getCurrentUserFromStorage(db)
    if (!user) throw makeError('请先登录后再上传壁纸', 401)
    if (user.role !== 'user') throw makeError('仅普通用户（创作者）角色可上传壁纸', 403)
    if (payload.height >= payload.width) throw makeError('仅支持横屏壁纸，请上传宽大于高的图片', 400)

    const cat = db.categories.find((c) => c.id === Number(payload.categoryId))
    if (!cat) throw makeError('请选择有效的壁纸分类', 400)

    const tags = Array.isArray(payload.tags) ? payload.tags.slice(0, 5) : []
    tags.forEach((t) => {
      if (!db.tags.some((existing) => existing.name === t)) {
        db.tags.push({ id: db.nextIds.tag++, name: t })
      }
    })

    const created = {
      id: db.nextIds.wallpaper++,
      title: String(payload.title || '').trim(),
      description: String(payload.description || '').trim(),
      cover: payload.cover,
      original: payload.original || payload.cover,
      width: Number(payload.width) || 1920,
      height: Number(payload.height) || 1080,
      resolution: `${payload.width || 1920}×${payload.height || 1080}`,
      colors: Array.isArray(payload.colors) && payload.colors.length ? payload.colors : ['#0B1A33', '#58E0C2', '#F6C76A'],
      categoryId: cat.id,
      categoryName: cat.name,
      tags,
      authorId: user.id,
      authorName: user.nickname,
      authorAvatar: user.avatarColor,
      fileSize: Number(payload.fileSize) || 1024000,
      fileFormat: String(payload.fileFormat || 'PNG').toUpperCase(),
      status: 'pending',
      rejectReason: '',
      auditRemark: '',
      auditTime: '',
      auditorName: '',
      downloadCount: 0,
      favoriteCount: 0,
      createdAt: new Date().toISOString(),
      aiSuggestion: payload.aiSuggestion || {
        title: String(payload.title || '').trim(),
        tags,
        riskLevel: 'low',
        summary: '已提交基础画质与尺寸校验，等待管理员复核。'
      }
    }

    db.wallpapers.unshift(created)
    saveDB(db)
    return enrichWallpaper(created, db, user.id)
  },

  async updateWallpaper(id, payload) {
    await delay(260, 420)
    const db = loadDB()
    const user = getCurrentUserFromStorage(db)
    if (!user) throw makeError('请先登录', 401)
    const target = db.wallpapers.find((w) => w.id === Number(id))
    if (!target) throw makeError('未找到该壁纸', 404)
    if (target.authorId !== user.id && user.role !== 'admin') {
      throw makeError('无权修改该壁纸', 403)
    }

    const cat = db.categories.find((c) => c.id === Number(payload.categoryId || target.categoryId))
    if (payload.title !== undefined) target.title = String(payload.title).trim()
    if (payload.description !== undefined) target.description = String(payload.description).trim()
    if (cat) {
      target.categoryId = cat.id
      target.categoryName = cat.name
    }
    if (Array.isArray(payload.tags)) {
      target.tags = payload.tags.slice(0, 5)
      target.tags.forEach((t) => {
        if (!db.tags.some((ex) => ex.name === t)) {
          db.tags.push({ id: db.nextIds.tag++, name: t })
        }
      })
    }
    if (payload.cover) {
      target.cover = payload.cover
      target.original = payload.original || payload.cover
      target.width = Number(payload.width) || target.width
      target.height = Number(payload.height) || target.height
      target.resolution = `${target.width}×${target.height}`
      target.fileSize = Number(payload.fileSize) || target.fileSize
      target.fileFormat = String(payload.fileFormat || target.fileFormat).toUpperCase()
    }
    if (Array.isArray(payload.colors) && payload.colors.length) {
      target.colors = payload.colors
    }
    if (payload.aiSuggestion) {
      target.aiSuggestion = payload.aiSuggestion
    }
    if (user.role === 'user' || payload.resubmit) {
      target.status = 'pending'
      target.rejectReason = ''
      target.createdAt = new Date().toISOString()
    }

    saveDB(db)
    return enrichWallpaper(target, db, user.id)
  },

  async deleteWallpaper(id) {
    await delay(200, 340)
    const db = loadDB()
    const user = getCurrentUserFromStorage(db)
    if (!user) throw makeError('请先登录', 401)
    const idx = db.wallpapers.findIndex((w) => w.id === Number(id))
    if (idx === -1) throw makeError('壁纸不存在', 404)
    const target = db.wallpapers[idx]
    if (target.authorId !== user.id && user.role !== 'admin') {
      throw makeError('无权删除该壁纸', 403)
    }
    db.wallpapers.splice(idx, 1)
    db.favorites = db.favorites.filter((f) => f.wallpaperId !== target.id)
    db.downloads = db.downloads.filter((d) => d.wallpaperId !== target.id)
    saveDB(db)
    return { deleted: true }
  },

  // ===== Interactions =====
  async toggleFavorite(wallpaperId, shouldFavorite) {
    await delay(140, 260)
    const db = loadDB()
    const user = getCurrentUserFromStorage(db)
    if (!user) throw makeError('请先登录后再收藏壁纸', 401)
    const w = db.wallpapers.find((item) => item.id === Number(wallpaperId))
    if (!w) throw makeError('壁纸不存在', 404)

    const existingIdx = db.favorites.findIndex((f) => f.userId === user.id && f.wallpaperId === w.id)
    if (shouldFavorite && existingIdx === -1) {
      db.favorites.unshift({
        id: db.nextIds.favorite++,
        userId: user.id,
        wallpaperId: w.id,
        createdAt: new Date().toISOString()
      })
      w.favoriteCount += 1
    } else if (!shouldFavorite && existingIdx !== -1) {
      db.favorites.splice(existingIdx, 1)
      w.favoriteCount = Math.max(0, w.favoriteCount - 1)
    }
    saveDB(db)
    return { isFavorited: shouldFavorite, favoriteCount: w.favoriteCount }
  },

  async recordDownload(wallpaperId) {
    await delay(160, 280)
    const db = loadDB()
    const user = getCurrentUserFromStorage(db)
    if (!user) throw makeError('请先登录后再下载原图', 401)
    const w = db.wallpapers.find((item) => item.id === Number(wallpaperId))
    if (!w) throw makeError('壁纸不存在', 404)

    w.downloadCount += 1
    db.downloads.unshift({
      id: db.nextIds.download++,
      userId: user.id,
      wallpaperId: w.id,
      createdAt: new Date().toISOString()
    })
    saveDB(db)
    return { downloadCount: w.downloadCount, wallpaper: enrichWallpaper(w, db, user.id) }
  },

  async submitReport({ wallpaperId, reason, detail }) {
    await delay(220, 360)
    const db = loadDB()
    const user = getCurrentUserFromStorage(db)
    if (!user) throw makeError('请先登录后再提交举报', 401)
    const w = db.wallpapers.find((item) => item.id === Number(wallpaperId))
    if (!w) throw makeError('壁纸不存在', 404)

    const created = {
      id: db.nextIds.report++,
      wallpaperId: w.id,
      wallpaperTitle: w.title,
      wallpaperCover: w.cover,
      reporterId: user.id,
      reporterName: user.nickname,
      reason: String(reason || '其他问题'),
      detail: String(detail || '').trim(),
      status: 'pending',
      handleRemark: '',
      handledAt: '',
      createdAt: new Date().toISOString()
    }
    db.reports.unshift(created)
    saveDB(db)
    return created
  },

  // ===== User Center =====
  async getMyWorks({ status = 'all' } = {}) {
    await delay(160, 280)
    const db = loadDB()
    const user = getCurrentUserFromStorage(db)
    if (!user) throw makeError('请先登录', 401)
    const allMine = db.wallpapers.filter((w) => w.authorId === user.id)
    const counts = {
      all: allMine.length,
      pending: allMine.filter((w) => w.status === 'pending').length,
      approved: allMine.filter((w) => w.status === 'approved').length,
      rejected: allMine.filter((w) => w.status === 'rejected').length,
      offline: allMine.filter((w) => w.status === 'offline').length
    }
    const items = (status && status !== 'all' ? allMine.filter((w) => w.status === status) : allMine)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((w) => enrichWallpaper(w, db, user.id))
    return { items, counts }
  },

  async getMyFavorites() {
    await delay(160, 280)
    const db = loadDB()
    const user = getCurrentUserFromStorage(db)
    if (!user) throw makeError('请先登录', 401)
    const items = db.favorites
      .filter((f) => f.userId === user.id)
      .map((f) => {
        const w = db.wallpapers.find((item) => item.id === f.wallpaperId)
        if (!w) return null
        return { ...enrichWallpaper(w, db, user.id), favoritedAt: f.createdAt }
      })
      .filter(Boolean)
    return { items, total: items.length }
  },

  async getMyDownloads({ page = 1, pageSize = 10 } = {}) {
    await delay(160, 280)
    const db = loadDB()
    const user = getCurrentUserFromStorage(db)
    if (!user) throw makeError('请先登录', 401)
    const records = db.downloads
      .filter((d) => d.userId === user.id)
      .map((d) => {
        const w = db.wallpapers.find((item) => item.id === d.wallpaperId)
        if (!w) return null
        return {
          recordId: d.id,
          downloadedAt: d.createdAt,
          wallpaper: enrichWallpaper(w, db, user.id)
        }
      })
      .filter(Boolean)
    const total = records.length
    const p = Math.max(1, Number(page) || 1)
    const ps = Math.max(1, Number(pageSize) || 10)
    return { items: records.slice((p - 1) * ps, p * ps), total, page: p, pageSize: ps }
  },

  // ===== AI Mock =====
  async aiTagWallpaper({ fileName = '', width = 1920, height = 1080 }) {
    await delay(900, 1250)
    const db = loadDB()
    const lower = String(fileName || '').toLowerCase()
    const suggestions = [
      {
        title: '深蓝星辉 · 极简山峦',
        categoryName: '自然风光',
        tags: ['星空', '蓝色', '极简', '治愈'],
        colors: ['#0B1A33', '#2563EB', '#F6C76A'],
        description: 'AI 识别到开阔的低饱和深蓝背景与柔和光影层次，构图安静舒适，适合作为日常宽屏桌面壁纸。',
        riskLevel: 'low',
        summary: '未检测到水印、Logo 或敏感元素，画面清晰度良好。'
      },
      {
        title: '极客光影 · 数字秩序',
        categoryName: '科技未来',
        tags: ['编程', '蓝色', '几何', '极简'],
        colors: ['#070D1B', '#58E0C2', '#6AA9F8'],
        description: 'AI 识别到规整的几何线条与暗色科技质感，具备高对比度与低视觉干扰特性，非常适配开发与设计场景。',
        riskLevel: 'low',
        summary: '画面规整无文字遮挡，推荐归类至科技未来。'
      },
      {
        title: '暮光云海 · 暖金诗意',
        categoryName: '抽象艺术',
        tags: ['暖金', '治愈', '日出', '插画'],
        colors: ['#284A73', '#F6C76A', '#F59E56'],
        description: 'AI 识别到冷暖交融的过渡色调与柔和视觉焦点，层次丰富且具有电影氛围感。',
        riskLevel: 'medium',
        summary: '色彩表现丰富，建议人工审核确认原创来源与画质压缩比。'
      }
    ]
    let picked = suggestions[0]
    if (/code|tech|cyber|grid|mech|科技|编程|未来/.test(lower)) picked = suggestions[1]
    else if (/sun|gold|warm|cloud|city|夕阳|云|暖/.test(lower)) picked = suggestions[2]
    else if (width >= 3840) picked = suggestions[0]

    const cat = db.categories.find((c) => c.name === picked.categoryName) || db.categories[0]
    const tags = [...picked.tags]
    if (width >= 3840 && !tags.includes('4K')) tags.push('4K')

    return {
      title: picked.title,
      categoryId: cat.id,
      categoryName: cat.name,
      tags: tags.slice(0, 5),
      colors: picked.colors,
      description: picked.description,
      riskLevel: picked.riskLevel,
      summary: `${picked.summary}（分辨率 ${width}×${height}）`
    }
  },

  async aiSearch(query) {
    return mockApi.getWallpapers({ q: query, aiMode: true, page: 1, pageSize: 24 })
  },

  // ===== Admin Dashboard =====
  async getDashboard() {
    await delay(180, 320)
    const db = loadDB()
    const totalDownloads = db.wallpapers.reduce((sum, w) => sum + (w.downloadCount || 0), 0)
    const totalFavorites = db.wallpapers.reduce((sum, w) => sum + (w.favoriteCount || 0), 0)
    const stats = {
      userCount: db.users.length,
      wallpaperCount: db.wallpapers.length,
      pendingCount: db.wallpapers.filter((w) => w.status === 'pending').length,
      approvedCount: db.wallpapers.filter((w) => w.status === 'approved').length,
      totalDownloads,
      totalFavorites,
      pendingReports: db.reports.filter((r) => r.status === 'pending').length
    }

    const categoryDistribution = db.categories.map((c) => ({
      name: c.name,
      value: db.wallpapers.filter((w) => w.categoryId === c.id).length,
      color: c.color
    }))

    const topDownloaded = [...db.wallpapers]
      .filter((w) => w.status === 'approved')
      .sort((a, b) => b.downloadCount - a.downloadCount)
      .slice(0, 8)
      .map((w) => ({ id: w.id, title: w.title, downloadCount: w.downloadCount }))

    const pendingList = db.wallpapers
      .filter((w) => w.status === 'pending')
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 6)

    const tagStats = db.tags
      .map((t) => ({ name: t.name, count: db.wallpapers.filter((w) => w.tags.includes(t.name)).length }))
      .filter((t) => t.count > 0)
      .sort((a, b) => b.count - a.count)

    // Adjust today's count dynamically with live data
    const trend = db.dailyBaseline.map((item, idx) => {
      if (idx === db.dailyBaseline.length - 1) {
        const extraPending = Math.max(0, stats.pendingCount - 4)
        const extraApproved = Math.max(0, stats.approvedCount - 16)
        return {
          ...item,
          uploaded: item.uploaded + extraPending,
          approved: item.approved + extraApproved
        }
      }
      return item
    })

    return { stats, trend, categoryDistribution, topDownloaded, pendingList, tagStats }
  },

  // ===== Admin Reviews =====
  async getReviews({ status = 'pending' } = {}) {
    await delay(160, 280)
    const db = loadDB()
    const counts = {
      pending: db.wallpapers.filter((w) => w.status === 'pending').length,
      approved: db.wallpapers.filter((w) => w.status === 'approved').length,
      rejected: db.wallpapers.filter((w) => w.status === 'rejected').length,
      all: db.wallpapers.length
    }
    const items = (status === 'all' ? db.wallpapers : db.wallpapers.filter((w) => w.status === status))
      .slice()
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    return { items, counts, logs: db.reviewLogs.slice(0, 20) }
  },

  async auditWallpaper(id, { status, reason = '', remark = '' }) {
    await delay(220, 380)
    const db = loadDB()
    const admin = getCurrentUserFromStorage(db)
    if (!admin || admin.role !== 'admin') throw makeError('需要管理员权限', 403)
    const w = db.wallpapers.find((item) => item.id === Number(id))
    if (!w) throw makeError('壁纸不存在', 404)
    if (status === 'rejected' && !String(reason || '').trim()) {
      throw makeError('驳回时必须填写驳回原因', 400)
    }

    w.status = status
    w.auditTime = new Date().toISOString()
    w.auditorName = admin.nickname
    if (status === 'rejected') {
      w.rejectReason = String(reason).trim()
      w.auditRemark = String(remark || reason).trim()
    } else if (status === 'approved') {
      w.rejectReason = ''
      w.auditRemark = String(remark || '审核通过，已上线展示。').trim()
    } else if (status === 'offline') {
      w.auditRemark = String(reason || remark || '管理员手动下架。').trim()
    }

    db.reviewLogs.unshift({
      id: db.nextIds.reviewLog++,
      wallpaperId: w.id,
      wallpaperTitle: w.title,
      action: status,
      remark: status === 'rejected' ? w.rejectReason : w.auditRemark,
      auditorName: admin.nickname,
      createdAt: w.auditTime
    })
    saveDB(db)
    return w
  },

  async batchApproveWallpapers(ids = []) {
    await delay(260, 440)
    const db = loadDB()
    const admin = getCurrentUserFromStorage(db)
    if (!admin || admin.role !== 'admin') throw makeError('需要管理员权限', 403)
    const now = new Date().toISOString()
    let count = 0
    ids.forEach((id) => {
      const w = db.wallpapers.find((item) => item.id === Number(id))
      if (w && w.status === 'pending') {
        w.status = 'approved'
        w.rejectReason = ''
        w.auditRemark = '批量审核通过'
        w.auditTime = now
        w.auditorName = admin.nickname
        db.reviewLogs.unshift({
          id: db.nextIds.reviewLog++,
          wallpaperId: w.id,
          wallpaperTitle: w.title,
          action: 'approved',
          remark: '批量审核通过',
          auditorName: admin.nickname,
          createdAt: now
        })
        count += 1
      }
    })
    saveDB(db)
    return { count }
  },

  // ===== Admin Wallpapers =====
  async getAdminWallpapers({ q = '', status = '', categoryId = '', page = 1, pageSize = 10 } = {}) {
    await delay(160, 280)
    const db = loadDB()
    let list = [...db.wallpapers]
    if (q && String(q).trim()) {
      const kw = String(q).trim().toLowerCase()
      list = list.filter((w) => `${w.title} ${w.authorName}`.toLowerCase().includes(kw))
    }
    if (status) list = list.filter((w) => w.status === status)
    if (categoryId) list = list.filter((w) => w.categoryId === Number(categoryId))
    list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    const total = list.length
    const p = Math.max(1, Number(page) || 1)
    const ps = Math.max(1, Number(pageSize) || 10)
    return { items: list.slice((p - 1) * ps, p * ps), total, page: p, pageSize: ps }
  },

  // ===== Admin Categories =====
  async createCategory(payload) {
    await delay(180, 300)
    const db = loadDB()
    const name = String(payload.name || '').trim()
    if (!name) throw makeError('分类名称不能为空', 400)
    if (db.categories.some((c) => c.name === name)) throw makeError('分类名称已存在', 409)
    const created = {
      id: db.nextIds.category++,
      name,
      slug: String(payload.slug || `cat-${Date.now()}`).trim(),
      color: payload.color || '#58E0C2',
      icon: payload.icon || 'CollectionTag',
      description: String(payload.description || '').trim()
    }
    db.categories.push(created)
    saveDB(db)
    return created
  },

  async updateCategory(id, payload) {
    await delay(180, 300)
    const db = loadDB()
    const target = db.categories.find((c) => c.id === Number(id))
    if (!target) throw makeError('分类不存在', 404)
    const name = String(payload.name || '').trim()
    if (!name) throw makeError('分类名称不能为空', 400)
    if (db.categories.some((c) => c.name === name && c.id !== target.id)) {
      throw makeError('分类名称已被其他分类使用', 409)
    }
    target.name = name
    if (payload.color) target.color = payload.color
    if (payload.description !== undefined) target.description = String(payload.description).trim()
    db.wallpapers.forEach((w) => {
      if (w.categoryId === target.id) w.categoryName = target.name
    })
    saveDB(db)
    return target
  },

  async deleteCategory(id) {
    await delay(180, 300)
    const db = loadDB()
    const idx = db.categories.findIndex((c) => c.id === Number(id))
    if (idx === -1) throw makeError('分类不存在', 404)
    const count = db.wallpapers.filter((w) => w.categoryId === Number(id)).length
    if (count > 0) {
      throw makeError(`该分类下还有 ${count} 张壁纸，无法删除`, 400)
    }
    db.categories.splice(idx, 1)
    saveDB(db)
    return { deleted: true }
  },

  // ===== Admin Tags =====
  async createTag(payload) {
    await delay(160, 260)
    const db = loadDB()
    const name = String(payload.name || '').trim()
    if (!name) throw makeError('标签名称不能为空', 400)
    if (db.tags.some((t) => t.name === name)) throw makeError('该标签已存在', 409)
    const created = { id: db.nextIds.tag++, name }
    db.tags.push(created)
    saveDB(db)
    return created
  },

  async updateTag(id, payload) {
    await delay(160, 260)
    const db = loadDB()
    const target = db.tags.find((t) => t.id === Number(id))
    if (!target) throw makeError('标签不存在', 404)
    const newName = String(payload.name || '').trim()
    if (!newName) throw makeError('标签名称不能为空', 400)
    if (db.tags.some((t) => t.name === newName && t.id !== target.id)) {
      throw makeError('标签名已存在', 409)
    }
    const oldName = target.name
    target.name = newName
    db.wallpapers.forEach((w) => {
      w.tags = w.tags.map((t) => (t === oldName ? newName : t))
    })
    saveDB(db)
    return target
  },

  async deleteTag(id) {
    await delay(160, 260)
    const db = loadDB()
    const idx = db.tags.findIndex((t) => t.id === Number(id))
    if (idx === -1) throw makeError('标签不存在', 404)
    const target = db.tags[idx]
    db.wallpapers.forEach((w) => {
      w.tags = w.tags.filter((t) => t !== target.name)
    })
    db.tags.splice(idx, 1)
    saveDB(db)
    return { deleted: true }
  },

  // ===== Admin Users =====
  async getAdminUsers({ q = '', role = '', status = '', page = 1, pageSize = 10 } = {}) {
    await delay(160, 280)
    const db = loadDB()
    let list = db.users.map((u) => ({
      ...sanitizeUser(u),
      uploadCount: db.wallpapers.filter((w) => w.authorId === u.id).length
    }))
    if (q && String(q).trim()) {
      const kw = String(q).trim().toLowerCase()
      list = list.filter((u) => `${u.username} ${u.nickname} ${u.email}`.toLowerCase().includes(kw))
    }
    if (role) list = list.filter((u) => u.role === role)
    if (status) list = list.filter((u) => u.status === status)
    const total = list.length
    const p = Math.max(1, Number(page) || 1)
    const ps = Math.max(1, Number(pageSize) || 10)
    return { items: list.slice((p - 1) * ps, p * ps), total, page: p, pageSize: ps }
  },

  async createUser(payload) {
    await delay(200, 340)
    const db = loadDB()
    const uname = String(payload.username || '').trim()
    if (!uname) throw makeError('用户名不能为空', 400)
    if (db.users.some((u) => u.username.toLowerCase() === uname.toLowerCase())) {
      throw makeError('用户名已存在', 409)
    }
    const created = {
      id: db.nextIds.user++,
      username: uname,
      nickname: String(payload.nickname || uname).trim(),
      email: String(payload.email || '').trim(),
      password: String(payload.password || '123456'),
      role: payload.role === 'admin' ? 'admin' : 'user',
      status: payload.status === 'disabled' ? 'disabled' : 'active',
      avatarColor: payload.avatarColor || '#6AA9F8',
      avatarText: String(payload.nickname || uname).trim().slice(0, 1).toUpperCase(),
      bio: String(payload.bio || '').trim(),
      createdAt: new Date().toISOString()
    }
    db.users.push(created)
    saveDB(db)
    return sanitizeUser(created)
  },

  async updateUser(id, payload) {
    await delay(200, 340)
    const db = loadDB()
    const target = db.users.find((u) => u.id === Number(id))
    if (!target) throw makeError('用户不存在', 404)
    if (target.username === 'admin') {
      if (payload.status === 'disabled') throw makeError('禁止禁用超级管理员账号 admin', 400)
      if (payload.role && payload.role !== 'admin') throw makeError('禁止降级超级管理员账号 admin', 400)
    }
    if (payload.nickname !== undefined) target.nickname = String(payload.nickname).trim()
    if (payload.email !== undefined) target.email = String(payload.email).trim()
    if (payload.role !== undefined) target.role = payload.role
    if (payload.status !== undefined) target.status = payload.status
    if (payload.bio !== undefined) target.bio = String(payload.bio).trim()
    saveDB(db)
    return sanitizeUser(target)
  },

  async resetUserPassword(id, newPassword = '123456') {
    await delay(180, 300)
    const db = loadDB()
    const target = db.users.find((u) => u.id === Number(id))
    if (!target) throw makeError('用户不存在', 404)
    target.password = String(newPassword || '123456')
    saveDB(db)
    return { reset: true }
  },

  async deleteUser(id) {
    await delay(180, 300)
    const db = loadDB()
    const idx = db.users.findIndex((u) => u.id === Number(id))
    if (idx === -1) throw makeError('用户不存在', 404)
    const target = db.users[idx]
    if (target.username === 'admin') throw makeError('禁止删除超级管理员账号 admin', 400)
    const works = db.wallpapers.filter((w) => w.authorId === target.id).length
    if (works > 0) {
      throw makeError(`该用户名下还有 ${works} 张关联壁纸作品，请先处理关联数据`, 400)
    }
    db.users.splice(idx, 1)
    saveDB(db)
    return { deleted: true }
  },

  // ===== Admin Reports =====
  async getReports({ status = '' } = {}) {
    await delay(160, 280)
    const db = loadDB()
    const counts = {
      all: db.reports.length,
      pending: db.reports.filter((r) => r.status === 'pending').length,
      resolved: db.reports.filter((r) => r.status === 'resolved').length,
      ignored: db.reports.filter((r) => r.status === 'ignored').length
    }
    const items = (status && status !== 'all' ? db.reports.filter((r) => r.status === status) : db.reports)
      .slice()
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    return { items, counts }
  },

  async handleReport(id, { action, remark = '' }) {
    await delay(200, 340)
    const db = loadDB()
    const admin = getCurrentUserFromStorage(db)
    if (!admin || admin.role !== 'admin') throw makeError('需要管理员权限', 403)
    const target = db.reports.find((r) => r.id === Number(id))
    if (!target) throw makeError('举报记录不存在', 404)
    const now = new Date().toISOString()

    if (action === 'offline') {
      target.status = 'resolved'
      target.handleRemark = String(remark || '举报核实，已下架涉事壁纸。').trim()
      const w = db.wallpapers.find((item) => item.id === target.wallpaperId)
      if (w) {
        w.status = 'offline'
        w.auditRemark = target.handleRemark
        w.auditTime = now
        w.auditorName = admin.nickname
        db.reviewLogs.unshift({
          id: db.nextIds.reviewLog++,
          wallpaperId: w.id,
          wallpaperTitle: w.title,
          action: 'offline',
          remark: `举报处理下架：${target.handleRemark}`,
          auditorName: admin.nickname,
          createdAt: now
        })
      }
    } else if (action === 'ignore') {
      target.status = 'ignored'
      target.handleRemark = String(remark || '经核验暂无违规，予以忽略。').trim()
    } else {
      target.status = 'resolved'
      target.handleRemark = String(remark || '已处理完毕。').trim()
    }
    target.handledAt = now
    saveDB(db)
    return target
  }
}

function newUserIdSeed(len) {
  return len + 1
}

export { TOKEN_KEY, CURRENT_USER_KEY }
