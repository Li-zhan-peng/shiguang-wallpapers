<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, Download, Flag, FullScreen, ChatDotRound, Delete, Warning } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import HeartIcon from '../../components/HeartIcon.vue'
import { useStudioStore } from '../../stores/studio'
import * as api from '../../api/wallpaper'
import { report } from '../../api/report'
import { attempt, requireLogin, saveDownload, confirmAction } from '../../utils/actions'
import { imageUrl } from '../../utils/assets'
import { count, dateTime } from '../../utils/format'
import WallCard from '../../components/WallCard.vue'
import EmptyState from '../../components/EmptyState.vue'

const s = useStudioStore(), route = useRoute(), router = useRouter()
const loading = ref(false), remote = ref(null), error = ref(false)
const dialog = ref(false), reportForm = ref({ reason: '', description: '' }), busy = ref(false), downloading = ref(false)

const comments = ref([]), commentsLoading = ref(false), commentText = ref(''), commentBusy = ref(false)
const commentPage = ref(1), commentPageSize = 8, commentTotal = ref(0), commentTotalAll = ref(0)
const replyTarget = ref(null)

const wall = computed(() => s.db.wallpapers.find((w) => w.id === Number(route.params.id)) || remote.value)
const visible = computed(() => wall.value && (wall.value.status === 'approved' || s.isAdmin || wall.value.authorId === s.currentUser?.id))
const saved = computed(() => s.favoriteIds.includes(wall.value?.id))
const similar = computed(() =>
  s.approved
    .filter((w) => w.id !== wall.value?.id)
    .map((w) => ({ w, score: (w.categoryId === wall.value?.categoryId ? 2 : 0) + w.tags.filter((t) => wall.value?.tags?.includes(t)).length }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.w)
)

async function loadComments(id, p = 1) {
  commentsLoading.value = true
  commentPage.value = p
  const res = await attempt(() => api.listComments(id, { page: p, pageSize: commentPageSize }))
  if (Array.isArray(res)) {
    comments.value = res
    commentTotal.value = res.length
    commentTotalAll.value = res.length
  } else if (res) {
    comments.value = res.items || []
    commentTotal.value = Number(res.total || 0)
    commentTotalAll.value = Number(res.totalAll ?? res.total ?? 0)
  }
  commentsLoading.value = false
}

watch(
  () => route.params.id,
  async (id) => {
    loading.value = true
    error.value = false
    remote.value = null
    comments.value = []
    replyTarget.value = null
    const w = await attempt(() => api.getWallpaper(id))
    if (w) {
      remote.value = w
      loadComments(id, 1)
    } else error.value = true
    loading.value = false
  },
  { immediate: true }
)

async function toggle() {
  if (!await requireLogin()) return
  await attempt(() => s.perform(saved.value ? api.unfavorite : api.favorite, wall.value.id), saved.value ? '已取消收藏' : '已加入收藏')
}
async function getFile() {
  if (!await requireLogin()) return
  downloading.value = true
  const result = await attempt(() => s.perform(api.download, wall.value.id))
  if (result) {
    saveDownload(imageUrl(result.url), wall.value.title, result.format)
    ElMessage.success('原图下载已开始')
  }
  downloading.value = false
}
async function openReport() {
  if (await requireLogin()) {
    reportForm.value = { reason: '', description: '' }
    dialog.value = true
  }
}
async function sendReport() {
  if (!reportForm.value.reason) return
  busy.value = true
  const r = await attempt(() => s.perform(report, wall.value.id, reportForm.value), '举报已提交')
  if (r) dialog.value = false
  busy.value = false
}

function canDeleteComment(c) {
  return s.isAdmin || c.userId === s.currentUser?.id
}
function startReply(c) {
  replyTarget.value = { id: c.id, nickname: c.nickname || c.username }
}
async function postComment() {
  if (!await requireLogin()) return
  const text = commentText.value.trim()
  if (!text) { ElMessage.warning('请输入评论内容'); return }
  commentBusy.value = true
  const payload = replyTarget.value ? { content: text, parentId: replyTarget.value.id } : { content: text }
  const created = await attempt(() => api.addComment(wall.value.id, payload), '评论已发布')
  if (created) {
    commentText.value = ''
    replyTarget.value = null
    await loadComments(wall.value.id, 1)
  }
  commentBusy.value = false
}
async function removeComment(c) {
  try { await confirmAction('确定删除这条评论吗？', '删除评论') } catch { return }
  const ok = await attempt(() => api.deleteComment(wall.value.id, c.id), '评论已删除')
  if (ok) await loadComments(wall.value.id, commentPage.value)
}
async function flagComment(c) {
  if (!await requireLogin()) return
  try {
    const { value } = await ElMessageBox.prompt('可填写补充举报说明（可选）', '举报该条评论', {
      confirmButtonText: '提交举报',
      cancelButtonText: '取消',
      inputPlaceholder: '如：广告引流、不当言论等'
    })
    await attempt(() => api.reportComment(wall.value.id, c.id, { reason: '评论违规', description: value || '' }), '评论举报已提交，管理员将尽快处理')
  } catch {
    // cancelled
  }
}
</script>
<template>
 <div class="page-wrap inner-page">
  <button class="subtle-button back-link" @click="router.back()"><el-icon><ArrowLeft /></el-icon> 返回上一页</button>
  <el-skeleton v-if="loading" animated><template #template><el-skeleton-item variant="image" style="width:100%;height:380px"/></template></el-skeleton>
  <EmptyState v-else-if="!visible||error" title="壁纸不可访问" description="作品可能已下架，或你没有查看权限。"><router-link to="/wallpapers" class="button button-gold">返回广场</router-link></EmptyState>
  <template v-else>
   <div class="detail-grid">
    <div class="detail-preview"><el-image :src="imageUrl(wall.cover)" :preview-src-list="[imageUrl(wall.original)]" preview-teleported fit="contain"><template #placeholder><div class="image-placeholder"></div></template><template #error><div class="image-fallback">画面暂不可用</div></template></el-image><span class="preview-hint"><el-icon><FullScreen /></el-icon> 点击放大原图</span></div>
    <div class="detail-side-col">
     <div class="detail-info panel">
      <div class="detail-topline"><div class="section-kicker">ARTWORK DETAILS</div><span class="detail-cat">{{wall.categoryName}}</span></div>
      <h1>{{wall.title}}</h1>
      <div class="detail-author"><span class="author-dot" :style="{background:wall.colors?.[0]||'#0A74DA'}">{{(wall.authorName||'L').slice(0,1)}}</span><div><b>{{wall.authorName}}</b><small>lumiwall 创作者</small></div></div>
      <p class="detail-desc">{{wall.description}}</p>
      <div class="tag-line"><el-tag v-for="t in wall.tags" :key="t" type="info">{{t}}</el-tag></div>
      <dl class="detail-facts"><div><dt>分辨率</dt><dd>{{wall.resolution}}</dd></div><div><dt>比例</dt><dd>{{wall.width===wall.height*16/9?'16:9':(wall.width/wall.height).toFixed(2)+':1'}}</dd></div><div><dt>格式 / 大小</dt><dd>{{wall.fileFormat}} · {{wall.fileSize}} MB</dd></div><div><dt>下载 / 收藏</dt><dd>{{count(wall.downloadCount)}} / {{count(wall.favoriteCount)}}</dd></div></dl>
      <div v-if="wall.colors?.length" class="swatches"><span v-for="c in wall.colors" :key="c"><i :style="{background:c}"></i>{{c}}</span></div>
      <div v-if="wall.status==='approved'" class="detail-actions">
       <el-button class="download-btn" type="primary" :loading="downloading" :icon="Download" @click="getFile">下载原图</el-button>
       <el-button class="favorite-btn" :class="{liked:saved}" @click="toggle"><HeartIcon :filled="saved"/> {{saved?'已收藏':'收藏'}}</el-button>
       <el-button class="report-btn" text :icon="Flag" @click="openReport">举报</el-button>
      </div>
      <p v-if="wall.status==='approved'" class="detail-tip">列表使用缩略图加速，下载直出服务器无损原图字节</p>
     </div>

     <section v-if="wall.status==='approved'" class="panel comments-panel" aria-label="评论区">
      <div class="comments-head">
       <div class="comments-title"><el-icon><ChatDotRound /></el-icon><h3>评论</h3><span class="comments-count">{{commentTotalAll}}</span></div>
       <small class="comments-hint">支持楼中楼回复 · Ctrl+Enter 发送</small>
      </div>
      <div v-if="replyTarget" class="reply-banner">
       <span>回复 <b>@{{replyTarget.nickname}}</b></span>
       <button type="button" @click="replyTarget=null">取消</button>
      </div>
      <div class="comment-composer">
       <el-input v-model="commentText" type="textarea" :rows="2" maxlength="300" show-word-limit :placeholder="replyTarget?'回复 @'+replyTarget.nickname+'…':(s.currentUser?'说说你对这张壁纸的想法…':'登录后即可发表评论')" @keydown.ctrl.enter.prevent="postComment" />
       <div class="comment-composer-bar">
        <el-button type="primary" size="small" :loading="commentBusy" @click="postComment">{{replyTarget?'发送回复':(s.currentUser?'发布评论':'登录后评论')}}</el-button>
       </div>
      </div>
      <div v-if="commentsLoading" class="comments-loading"><el-skeleton :rows="3" animated /></div>
      <div v-else-if="comments.length" class="comments-list">
       <article v-for="c in comments" :key="c.id" class="comment-item">
        <span class="comment-avatar" :style="{background:c.color||'#258b83'}">{{(c.nickname||c.username||'L').slice(0,1)}}</span>
        <div class="comment-body">
         <div class="comment-meta">
          <b>{{c.nickname||c.username}}</b>
          <span v-if="c.role==='admin'" class="comment-badge">管理员</span>
          <span v-else-if="c.userId===wall.authorId" class="comment-badge is-author">作者</span>
          <time>{{dateTime(c.createdAt)}}</time>
         </div>
         <p class="comment-text">{{c.content}}</p>
         <div class="comment-ops">
          <button type="button" @click="startReply(c)">回复</button>
          <button v-if="c.userId!==s.currentUser?.id" type="button" title="举报评论" @click="flagComment(c)"><el-icon><Warning /></el-icon>举报</button>
          <button v-if="canDeleteComment(c)" type="button" class="danger" @click="removeComment(c)"><el-icon><Delete /></el-icon>删除</button>
         </div>
         <div v-if="c.replies?.length" class="reply-list">
          <div v-for="r in c.replies" :key="r.id" class="reply-item">
           <div class="comment-meta">
            <b>{{r.nickname||r.username}}</b>
            <span v-if="r.replyToNickname" class="reply-to">回复 @{{r.replyToNickname}}</span>
            <time>{{dateTime(r.createdAt)}}</time>
           </div>
           <p class="comment-text">{{r.content}}</p>
           <div class="comment-ops">
            <button type="button" @click="startReply(r)">回复</button>
            <button v-if="r.userId!==s.currentUser?.id" type="button" @click="flagComment(r)">举报</button>
            <button v-if="canDeleteComment(r)" type="button" class="danger" @click="removeComment(r)">删除</button>
           </div>
          </div>
         </div>
        </div>
       </article>
      </div>
      <p v-else class="comments-empty">还没有评论，来做第一个留言的人吧。</p>
      <div v-if="commentTotal>commentPageSize" class="comments-pager">
       <el-pagination small :current-page="commentPage" :page-size="commentPageSize" :total="commentTotal" layout="prev, pager, next" @current-change="p=>loadComments(wall.id,p)" />
      </div>
     </section>
    </div>
   </div>
   <section class="section-block"><div class="section-heading"><div><div class="section-kicker">SIMILAR ARTWORKS</div><h2>相似推荐</h2></div></div><div v-if="similar.length" class="wall-grid"><WallCard v-for="w in similar" :key="w.id" :wall="w"/></div><EmptyState v-else title="暂无相似作品"/></section>
  </template>
  <el-dialog v-model="dialog" title="举报壁纸" width="460px"><el-form label-position="top"><el-form-item label="举报原因" required><el-select v-model="reportForm.reason" placeholder="选择原因" style="width:100%"><el-option v-for="r in ['版权风险','内容违规','画质问题','重复投稿','其他']" :key="r" :label="r" :value="r"/></el-select></el-form-item><el-form-item label="补充说明"><el-input v-model="reportForm.description" type="textarea" maxlength="300" show-word-limit/></el-form-item></el-form><template #footer><el-button @click="dialog=false">取消</el-button><el-button type="primary" :disabled="!reportForm.reason" :loading="busy" @click="sendReport">提交举报</el-button></template></el-dialog>
 </div>
</template>
