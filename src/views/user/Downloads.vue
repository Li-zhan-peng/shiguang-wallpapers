<script setup>
import { computed,ref } from 'vue'
import { useRouter } from 'vue-router'
import { useStudioStore } from '../../stores/studio'
import { download } from '../../api/wallpaper'
import { attempt,saveDownload } from '../../utils/actions'
import { imageUrl } from '../../utils/assets'
import { dateTime } from '../../utils/format'
import ArtImage from '../../components/ArtImage.vue'
import EmptyState from '../../components/EmptyState.vue'
const s=useStudioStore(),router=useRouter(),page=ref(1),busy=ref(false)
const rows=computed(()=>s.db.downloads.filter(d=>d.userId===s.currentUser?.id).map(d=>({d,w:s.db.wallpapers.find(w=>w.id===d.wallpaperId)})).filter(x=>x.w).sort((a,b)=>new Date(b.d.createdAt)-new Date(a.d.createdAt)))
async function again(w){busy.value=true;const r=await attempt(()=>s.perform(download,w.id));if(r)saveDownload(imageUrl(r.url),w.title,r.format);busy.value=false}
</script>
<template><div><div class="page-intro"><div class="section-kicker">DOWNLOAD HISTORY</div><h1>我的下载</h1><p>按时间查看下载记录，随时重新下载。</p></div>
 <div v-if="rows.length" class="record-list"><article v-for="x in rows.slice((page-1)*10,page*10)" :key="x.d.id" class="record-card"><ArtImage :src="x.w.cover"/><div class="record-body"><h3>{{x.w.title}}</h3><p>{{x.w.resolution}} · {{x.w.fileSize}} MB · {{dateTime(x.d.createdAt)}}</p></div><div class="record-actions"><el-button :disabled="x.w.status!=='approved'" @click="router.push('/wallpapers/'+x.w.id)">查看详情</el-button><el-button type="primary" :loading="busy" :disabled="x.w.status!=='approved'" @click="again(x.w)">再次下载</el-button></div></article></div>
 <EmptyState v-else title="暂无下载记录" description="下载壁纸后，记录会显示在这里。"><router-link to="/wallpapers" class="button button-gold">前往广场</router-link></EmptyState>
 <div v-if="rows.length>10" class="pagination"><el-pagination v-model:current-page="page" :page-size="10" :total="rows.length" layout="prev,pager,next" background/></div></div></template>