<script setup>
import { computed,ref } from 'vue'
import { useRouter } from 'vue-router'
import { useStudioStore } from '../../stores/studio'
import { deleteWallpaper } from '../../api/wallpaper'
import { attempt,confirmAction } from '../../utils/actions'
import { dateTime,statusText } from '../../utils/format'
import ArtImage from '../../components/ArtImage.vue'
import StatusBadge from '../../components/StatusBadge.vue'
import EmptyState from '../../components/EmptyState.vue'
const s=useStudioStore(),router=useRouter(),tab=ref('all'),page=ref(1)
const all=computed(()=>s.db.wallpapers.filter(w=>w.authorId===s.currentUser?.id))
const rows=computed(()=>all.value.filter(w=>tab.value==='all'||w.status===tab.value))
function change(t){tab.value=t;page.value=1}
async function remove(w){await attempt(async()=>{await confirmAction('确定删除「'+w.title+'」？此操作无法撤销。');return s.perform(deleteWallpaper,w.id)},'作品已删除');page.value=1}
</script>
<template>
 <div><div class="page-intro row-between"><div><div class="section-kicker">MY ARTWORKS</div><h1>我的作品</h1><p>查看投稿进度与审核反馈。</p></div><el-button type="primary" @click="router.push('/user/upload')">上传壁纸</el-button></div>
  <div class="tab-strip"><button v-for="t in ['all','pending','approved','rejected','offline']" :key="t" :class="{active:tab===t}" @click="change(t)">{{t==='all'?'全部':statusText[t]}} {{all.filter(w=>t==='all'||w.status===t).length}}</button></div>
  <div v-if="rows.length" class="record-list"><article v-for="w in rows.slice((page-1)*10,page*10)" :key="w.id" class="record-card">
   <ArtImage :src="w.cover"/><div class="record-body"><h3>{{w.title}} <StatusBadge :status="w.status"/></h3><p>{{w.categoryName}} · {{dateTime(w.createdAt)}} · 下载 {{w.downloadCount}} · 收藏 {{w.favoriteCount}}</p><p v-if="w.rejectReason" class="error-text">驳回原因 · {{w.rejectReason}}</p><p v-if="w.status==='offline'">下架原因 · {{w.offlineReason||'未填写'}}</p></div>
   <div class="record-actions"><el-button @click="router.push('/wallpapers/'+w.id)">查看</el-button><el-button v-if="w.status==='rejected'" type="primary" @click="router.push('/user/edit/'+w.id)">修改后重新提交</el-button><el-button v-if="['rejected','offline'].includes(w.status)" type="danger" plain @click="remove(w)">删除</el-button></div>
  </article></div>
  <EmptyState v-else title="暂无作品" description="前往创作者中心，分享你的第一幅壁纸。"><el-button type="primary" @click="router.push('/user/upload')">上传壁纸</el-button></EmptyState>
  <div v-if="rows.length>10" class="pagination"><el-pagination v-model:current-page="page" :page-size="10" :total="rows.length" layout="prev,pager,next" background/></div>
 </div>
</template>