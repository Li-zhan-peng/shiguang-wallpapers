<script setup>
import { computed,ref,onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Search,MagicStick,ArrowRight,Download } from '@element-plus/icons-vue'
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
const featureSet=computed(()=>{
 const picks=[46,37,41].map(id=>s.approved.find(w=>w.id===id)).filter(Boolean)
 const rest=[...s.approved].sort((a,b)=>b.favoriteCount-a.favoriteCount).filter(w=>!picks.some(p=>p.id===w.id))
 return [...picks,...rest].slice(0,3)
})
const mainFeature=computed(()=>featureSet.value[0]||null)
const subFeatures=computed(()=>featureSet.value.slice(1,3))
const hotTags=computed(()=>s.db.tags.slice(0,5).map(t=>t.name))
const creatorCount=computed(()=>new Set(s.approved.map(w=>w.authorName).filter(Boolean)).size)
const creatorAvatars=computed(()=>{
 const seen=new Set();const colors=['#0A74DA','#7C5CFC','#F0446C','#F79009','#12B76A']
 return [...s.approved].filter(w=>{if(!w.authorName||seen.has(w.authorName))return false;seen.add(w.authorName);return true}).slice(0,4).map((w,i)=>({name:w.authorName,initial:w.authorName.slice(0,1),color:colors[i%colors.length]}))
})
const tilePalette=[['#EEF7F1','#1F8A63'],['#EEF3FB','#3975C6'],['#FAF4EA','#A06B29'],['#EAF7F8','#0B8B95'],['#F4F0FC','#7556C7'],['#FDF0F4','#C24971'],['#FDF4E9','#B76A1F'],['#F0F7EE','#528744']]
function search(){router.push({path:'/wallpapers',query:query.value.trim()?{q:query.value.trim(),mode:'ai'}:{}})}
function quickTag(t){router.push({path:'/wallpapers',query:{tags:t}})}
</script>
<template>
 <div class="page-wrap home-page">
  <section class="hero">
   <div class="hero-copy">
    <div class="hero-eyebrow"><span class="hero-dot"></span> 桌面艺术画廊 · 发现属于你的屏幕风景</div>
    <h1>把喜欢的风景，<br/><span>留在每一次亮屏。</span></h1>
    <p class="hero-lead">lumiwall，收录来自创作者的高清桌面作品。按心情、色彩或风格，找到下一张让你心动的壁纸。</p>
    <form class="hero-search" @submit.prevent="search">
     <el-icon><Search /></el-icon>
     <input v-model="query" placeholder="搜索壁纸、风格或创作者，例如：蓝色 极简 4K" aria-label="搜索壁纸"/>
     <button type="submit">搜索壁纸 <el-icon><ArrowRight /></el-icon></button>
    </form>
    <div v-if="hotTags.length" class="hero-tags"><span>热门搜索</span><button v-for="t in hotTags" :key="t" @click="quickTag(t)">{{t}}</button></div>
    <div class="hero-meta">
     <div v-if="creatorAvatars.length" class="hero-avatars">
      <span v-for="a in creatorAvatars" :key="a.name" class="hero-avatar" :style="{background:a.color}" :title="a.name">{{a.initial}}</span>
     </div>
     <span><b>{{count(s.approved.length)}}</b> 幅精选作品</span>
     <i class="meta-divider"></i>
     <span><b>{{count(creatorCount)}}</b> 位创作者</span>
     <i class="meta-divider"></i>
     <span>持续更新中</span>
    </div>
   </div>
   <div v-if="mainFeature" class="hero-stage">
    <router-link :to="'/wallpapers/'+mainFeature.id" class="hero-feature main" :aria-label="mainFeature.title">
     <ArtImage :src="mainFeature.cover" :alt="mainFeature.title" eager/>
     <span class="hero-feature-shade"></span>
     <span class="hero-chip">编辑精选 · 本周封面</span>
     <div class="hero-feature-copy">
      <h3>{{mainFeature.title}}</h3>
      <p><span class="author-dot" :style="{background:mainFeature.colors?.[0]||'#0A74DA'}">{{(mainFeature.authorName||'L').slice(0,1)}}</span>{{mainFeature.authorName}} · {{mainFeature.resolution}}</p>
     </div>
    </router-link>
    <router-link v-for="w in subFeatures" :key="w.id" :to="'/wallpapers/'+w.id" class="hero-feature sub" :aria-label="w.title">
     <ArtImage :src="w.cover" :alt="w.title"/>
     <span class="hero-feature-shade"></span>
     <span class="hero-chip small">{{w.categoryName||'编辑精选'}}</span>
     <div class="hero-feature-copy"><h3>{{w.title}}</h3><p>{{w.authorName}}</p></div>
    </router-link>
   </div>
  </section>

  <section class="section-block category-section">
   <div class="section-heading">
    <div><div class="section-kicker">EXPLORE COLLECTIONS</div><h2>按风格探索</h2></div>
    <router-link class="text-link" to="/wallpapers">全部分类 <el-icon><ArrowRight /></el-icon></router-link>
   </div>
   <div class="category-grid">
    <router-link v-for="(c,i) in s.db.categories" :key="c.id" :to="{path:'/wallpapers',query:{category:c.id}}" class="category-tile" :style="{'--tile-bg':tilePalette[i%tilePalette.length][0],'--tile-fg':tilePalette[i%tilePalette.length][1]}">
     <span class="category-icon-wrap"><CategoryIcon :name="c.name"/></span><span>{{c.name}}</span><el-icon class="tile-arrow"><ArrowRight /></el-icon>
    </router-link>
   </div>
  </section>

  <section class="section-block">
   <div class="section-heading">
    <div><div class="section-kicker">CURATED WALLPAPERS</div><h2>热门壁纸 <span class="heading-count">精选</span></h2></div>
    <router-link class="text-link" :to="{path:'/wallpapers',query:{sort:'downloads'}}">浏览全部 <el-icon><ArrowRight /></el-icon></router-link>
   </div>
   <div v-if="loading" class="wall-grid">
    <el-skeleton v-for="n in 8" :key="n" animated><template #template><el-skeleton-item variant="image" style="width:100%;height:176px;border-radius:16px"/></template></el-skeleton>
   </div>
   <div v-else-if="popular.length" class="wall-grid"><WallCard v-for="w in popular" :key="w.id" :wall="w"/></div>
   <EmptyState v-else title="画廊暂时没有公开作品" />
  </section>

  <section class="section-block">
   <div class="creator-cta">
    <div class="creator-cta-copy">
     <div class="cta-eyebrow">FOR CREATORS</div>
     <h2>你的作品，也值得被更多人看见</h2>
     <p>上传高清桌面壁纸，与志同道合的创作者分享灵感。</p>
    </div>
    <div class="creator-cta-actions">
     <router-link to="/user/upload" class="button button-ghost">创作者中心</router-link>
     <router-link to="/register" class="button button-primary">加入 lumiwall</router-link>
    </div>
   </div>
  </section>

  <section class="section-block home-bottom">
   <div>
    <div class="section-heading">
     <div><div class="section-kicker">FOR YOUR DESKTOP</div><h2><el-icon class="accent"><MagicStick /></el-icon> AI 为你推荐</h2></div>
    </div>
    <div v-if="recommended.length" class="wall-grid"><WallCard v-for="w in recommended" :key="w.id" :wall="w"/></div>
    <EmptyState v-else title="暂无推荐"/>
   </div>
   <div>
    <div class="section-heading">
     <div><div class="section-kicker">DOWNLOAD CHART</div><h2>热门下载榜</h2></div>
    </div>
    <div class="rank-list">
     <router-link v-for="(w,i) in ranking" :key="w.id" :to="'/wallpapers/'+w.id" class="rank-row">
      <b>{{String(i+1).padStart(2,'0')}}</b><ArtImage :src="w.cover"/><span>{{w.title}}<small><el-icon><Download /></el-icon> {{count(w.downloadCount)}}</small></span>
     </router-link>
    </div>
   </div>
  </section>
 </div>
</template>
