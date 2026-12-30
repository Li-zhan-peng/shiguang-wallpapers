<script setup>
import { computed,ref,watch } from 'vue'
import { useRoute,useRouter } from 'vue-router'
import { ArrowLeft,Download,Star,Flag,FullScreen } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import HeartIcon from '../../components/HeartIcon.vue'
import { useStudioStore } from '../../stores/studio'
import * as api from '../../api/wallpaper'
import { report } from '../../api/report'
import { attempt,requireLogin,saveDownload } from '../../utils/actions'
import { imageUrl } from '../../utils/assets'
import { count } from '../../utils/format'
import WallCard from '../../components/WallCard.vue'
import EmptyState from '../../components/EmptyState.vue'
import ArtImage from '../../components/ArtImage.vue'
const s=useStudioStore(),route=useRoute(),router=useRouter(),loading=ref(false),remote=ref(null),error=ref(false)
const dialog=ref(false),reportForm=ref({reason:'',description:''}),busy=ref(false),downloading=ref(false)
const wall=computed(()=>s.db.wallpapers.find(w=>w.id===Number(route.params.id))||remote.value)
const visible=computed(()=>wall.value&&(wall.value.status==='approved'||s.isAdmin||wall.value.authorId===s.currentUser?.id))
const saved=computed(()=>s.favoriteIds.includes(wall.value?.id))
const similar=computed(()=>s.approved.filter(w=>w.id!==wall.value?.id).map(w=>({w,score:(w.categoryId===wall.value?.categoryId?2:0)+w.tags.filter(t=>wall.value?.tags?.includes(t)).length})).sort((a,b)=>b.score-a.score).slice(0,4).map(x=>x.w))
watch(()=>route.params.id,async id=>{loading.value=true;error.value=false;remote.value=null;const w=await attempt(()=>api.getWallpaper(id));if(w)remote.value=w;else error.value=true;loading.value=false},{immediate:true})
async function toggle(){if(!await requireLogin())return;await attempt(()=>s.perform(saved.value?api.unfavorite:api.favorite,wall.value.id),saved.value?'已取消收藏':'已加入收藏')}
async function getFile(){if(!await requireLogin())return;downloading.value=true;const result=await attempt(()=>s.perform(api.download,wall.value.id));if(result){saveDownload(imageUrl(result.url),wall.value.title,result.format);ElMessage.success('下载已开始')}downloading.value=false}
async function openReport(){if(await requireLogin()){reportForm.value={reason:'',description:''};dialog.value=true}}
async function sendReport(){if(!reportForm.value.reason)return;busy.value=true;const r=await attempt(()=>s.perform(report,wall.value.id,reportForm.value),'举报已提交');if(r)dialog.value=false;busy.value=false}
</script>
<template>
 <div class="page-wrap inner-page">
  <button class="subtle-button back-link" @click="router.back()"><el-icon><ArrowLeft /></el-icon> 返回上一页</button>
  <el-skeleton v-if="loading" animated><template #template><el-skeleton-item variant="image" style="width:100%;height:380px"/></template></el-skeleton>
  <EmptyState v-else-if="!visible||error" title="壁纸不可访问" description="作品可能已下架，或你没有查看权限。"><router-link to="/wallpapers" class="button button-gold">返回广场</router-link></EmptyState>
  <template v-else>
   <div class="detail-grid">
    <div class="detail-preview"><el-image :src="imageUrl(wall.cover)" :preview-src-list="[imageUrl(wall.original)]" preview-teleported fit="contain"><template #placeholder><div class="image-placeholder"></div></template><template #error><div class="image-fallback">画面暂不可用</div></template></el-image><span class="preview-hint"><el-icon><FullScreen /></el-icon> 点击放大</span></div>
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
     <p v-if="wall.status==='approved'" class="detail-tip">作品仅供个人桌面使用，请尊重创作者版权</p>
    </div>
   </div>
   <section class="section-block"><div class="section-heading"><div><div class="section-kicker">SIMILAR ARTWORKS</div><h2>相似推荐</h2></div></div><div v-if="similar.length" class="wall-grid"><WallCard v-for="w in similar" :key="w.id" :wall="w"/></div><EmptyState v-else title="暂无相似作品"/></section>
  </template>
  <el-dialog v-model="dialog" title="举报壁纸" width="460px"><el-form label-position="top"><el-form-item label="举报原因" required><el-select v-model="reportForm.reason" placeholder="选择原因" style="width:100%"><el-option v-for="r in ['版权风险','内容违规','画质问题','重复投稿','其他']" :key="r" :label="r" :value="r"/></el-select></el-form-item><el-form-item label="补充说明"><el-input v-model="reportForm.description" type="textarea" maxlength="300" show-word-limit/></el-form-item></el-form><template #footer><el-button @click="dialog=false">取消</el-button><el-button type="primary" :disabled="!reportForm.reason" :loading="busy" @click="sendReport">提交举报</el-button></template></el-dialog>
 </div>
</template>
