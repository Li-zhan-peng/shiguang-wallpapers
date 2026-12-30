<script setup>
import { computed,ref,onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Search,MagicStick,ArrowRight,TopRight,Download } from '@element-plus/icons-vue'
import { useStudioStore } from '../../stores/studio'
import { count } from '../../utils/format'
import WallCard from '../../components/WallCard.vue'
import CategoryIcon from '../../components/CategoryIcon.vue'
import ArtImage from '../../components/ArtImage.vue'
import EmptyState from '../../components/EmptyState.vue'
const s=useStudioStore(),router=useRouter(),query=ref(''),loading=ref(true)
onMounted(()=>setTimeout(()=>loading.value=false,220))
const popular=computed(()=>[...s.approved].sort((a,b)=>b.downloadCount-a.downloadCount).slice(0,8))
const recommended=computed(()=>{
 const saved=s.approved.filter(w=>s.favoriteIds.includes(w.id))
 const weights={};saved.forEach(w=>w.tags.forEach(t=>weights[t]=(weights[t]||0)+1))
 return [...s.approved].filter(w=>!s.favoriteIds.includes(w.id)).sort((a,b)=>score(b)-score(a)||b.favoriteCount-a.favoriteCount).slice(0,4)
 function score(w){return w.tags.reduce((n,t)=>n+(weights[t]||0),0)}
})
const ranking=computed(()=>[...s.approved].sort((a,b)=>b.downloadCount-a.downloadCount).slice(0,6))
const feature=computed(()=>s.approved.find(w=>w.id===1)||popular.value[0])
function search(){router.push({path:'/wallpapers',query:query.value.trim()?{q:query.value.trim(),mode:'ai'}:{}})}
</script>
<template>
 <div class="page-wrap home-page">
  <section class="hero">
   <div v-if="feature" class="hero-art"><ArtImage :src="feature.cover" eager /></div><div class="hero-shade"></div>
   <div class="hero-content">
    <div class="eyebrow"><span class="eyebrow-line"></span>桌面艺术画廊 <span class="eyebrow-divider">/</span> DESKTOP GALLERY</div>
    <h1>让每一帧灵感<br/><span>成为桌面风景</span></h1>
    <p>探索 AI 共创的光影世界，收藏属于你的桌面时刻。</p>
    <form class="hero-search" @submit.prevent="search"><el-icon><Search /></el-icon><input v-model="query" placeholder="试试：深蓝色极简 4K 程序员桌面壁纸" aria-label="搜索壁纸"/><button type="submit">探索壁纸 <el-icon><ArrowRight /></el-icon></button></form>
   </div>
   <router-link v-if="feature" :to="'/wallpapers/'+feature.id" class="hero-credit"><span class="credit-line"></span><span>画廊精选 <b>{{feature.title}}</b></span><el-icon><TopRight /></el-icon></router-link>
   <span class="hero-index">01 / 作品展</span>
  </section>
  <section class="section-block category-section">
   <div class="section-heading compact"><div><div class="section-kicker">EXPLORE COLLECTIONS</div><h2>按风格探索</h2></div><router-link class="text-link" to="/wallpapers">全部分类 <el-icon><ArrowRight /></el-icon></router-link></div>
   <div class="category-grid">
    <router-link v-for="(c,i) in s.db.categories" :key="c.id" :to="{path:'/wallpapers',query:{category:c.id}}" class="category-tile" :style="{'--tile-accent':['#70cdb2','#87adf2','#d6ba87','#64d5d1','#c4a4e6','#e7a8ba','#e7b278','#9fbe98'][i%8]}">
     <span class="category-icon-wrap"><CategoryIcon :name="c.name"/></span><span>{{c.name}}</span><el-icon class="tile-arrow"><ArrowRight /></el-icon>
    </router-link>
   </div>
  </section>
  <section class="section-block">
   <div class="section-heading"><div><div class="section-kicker">CURATED WALLPAPERS</div><h2>热门壁纸 <span class="heading-count">精选</span></h2></div><router-link class="text-link" :to="{path:'/wallpapers',query:{sort:'downloads'}}">浏览全部 <el-icon><ArrowRight /></el-icon></router-link></div>
   <div v-if="loading" class="wall-grid"><el-skeleton v-for="n in 4" :key="n" animated><template #template><el-skeleton-item variant="image" style="width:100%;height:150px"/></template></el-skeleton></div>
   <div v-else-if="popular.length" class="wall-grid"><WallCard v-for="w in popular" :key="w.id" :wall="w"/></div>
   <EmptyState v-else title="画廊暂时没有公开作品" />
  </section>
  <section class="section-block home-bottom">
   <div><div class="section-heading"><div><div class="section-kicker">FOR YOUR DESKTOP</div><h2><el-icon class="accent"><MagicStick /></el-icon> AI 为你推荐</h2></div></div>
    <div v-if="recommended.length" class="wall-grid"><WallCard v-for="w in recommended" :key="w.id" :wall="w"/></div><EmptyState v-else title="暂无推荐"/>
   </div>
   <div><div class="section-heading"><div><div class="section-kicker">DOWNLOAD CHART</div><h2>热门下载榜</h2></div></div>
    <div class="rank-list"><router-link v-for="(w,i) in ranking" :key="w.id" :to="'/wallpapers/'+w.id" class="rank-row"><b>{{String(i+1).padStart(2,'0')}}</b><ArtImage :src="w.cover"/><span>{{w.title}}<small><el-icon><Download /></el-icon> {{count(w.downloadCount)}}</small></span></router-link></div>
   </div>
  </section>
 </div>
</template>