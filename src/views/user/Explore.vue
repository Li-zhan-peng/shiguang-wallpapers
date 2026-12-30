<script setup>
import { computed,ref,watch } from 'vue'
import { useRoute,useRouter } from 'vue-router'
import { Search,MagicStick,Refresh } from '@element-plus/icons-vue'
import { useStudioStore } from '../../stores/studio'
import { filterWalls,parseQuery } from '../../utils/search'
import { search as aiSearch } from '../../api/ai'
import { listWallpapers } from '../../api/wallpaper'
import { useMock } from '../../api/request'
import { attempt } from '../../utils/actions'
import WallCard from '../../components/WallCard.vue'
import EmptyState from '../../components/EmptyState.vue'
import CategoryIcon from '../../components/CategoryIcon.vue'
const s=useStudioStore(),route=useRoute(),router=useRouter()
const input=ref(''),aiMode=ref(false),parsed=ref(null),busy=ref(false),page=ref(1),remoteResults=ref(null)
const colors=[['蓝色','#397cbe'],['紫色','#9c78c9'],['金色','#e4b65f'],['绿色','#59a87f'],['红色','#d67579']]
const filters=computed(()=>({q:String(route.query.q||''),category:String(route.query.category||''),color:String(route.query.color||''),tags:String(route.query.tags||'').split(',').filter(Boolean),resolution:String(route.query.resolution||''),sort:String(route.query.sort||'latest'),ai:route.query.mode==='ai'}))
const displayTags=computed(()=>{
 const selected=filters.value.tags
 const all=s.db.tags.map(t=>t.name)
 return [...new Set([...selected,...all])].slice(0,14)
})
const results=computed(()=>!useMock&&remoteResults.value?remoteResults.value:filterWalls(s.db.wallpapers,filters.value))
watch(()=>route.fullPath,async()=>{
 input.value=filters.value.q;aiMode.value=!!filters.value.ai;page.value=1
 parsed.value=filters.value.ai&&filters.value.q?parseQuery(filters.value.q,s.db.categories):null
 if(parsed.value){const q=filters.value.q;const p=await attempt(()=>aiSearch({query:q}));if(q===filters.value.q&&p)parsed.value=p}
 if(!useMock){const path=route.fullPath;busy.value=true;const data=await attempt(()=>listWallpapers({...filters.value,mode:filters.value.ai?'ai':'normal',tags:filters.value.tags.join(',')}));if(path===route.fullPath){remoteResults.value=data?.items||[];busy.value=false}}
},{immediate:true})
function change(key,value){const q={...route.query,[key]:value};Object.keys(q).forEach(k=>{if(!q[k])delete q[k]});router.push({path:'/wallpapers',query:q})}
function submit(){const q={...route.query,q:input.value.trim(),mode:aiMode.value?'ai':''};Object.keys(q).forEach(k=>{if(!q[k])delete q[k]});router.push({path:'/wallpapers',query:q})}
function mode(){aiMode.value=!aiMode.value;change('mode',aiMode.value?'ai':'')}
function reset(){input.value='';router.push('/wallpapers')}
function toggleTag(t){const tags=filters.value.tags;change('tags',(tags.includes(t)?tags.filter(x=>x!==t):[...tags,t]).join(','))}
</script>
<template>
 <div class="page-wrap inner-page">
  <div class="page-intro explore-intro">
   <div><div class="section-kicker">WALLPAPER COLLECTION</div><h1>壁纸广场</h1><p>在光影、色彩与风格之间，找到你的桌面灵感。</p></div>
   <div class="explore-total">共 <strong>{{results.length}}</strong> 件作品</div>
  </div>
  <div class="filter-panel">
   <form class="explore-search" @submit.prevent="submit"><el-icon><Search /></el-icon><input v-model="input" :placeholder="aiMode?'描述你想要的画面，例如：蓝色星空 4K':'搜索标题、作者或标签'" aria-label="搜索壁纸"/><button class="mode-button" type="button" :class="{on:aiMode}" @click="mode"><el-icon><MagicStick /></el-icon> AI 自然语言搜索</button><button class="button button-gold" type="submit">搜索</button></form>
   <div v-if="parsed" class="ai-parsed"><el-icon><MagicStick /></el-icon><b>AI 已理解</b><el-tag v-if="parsed.color">{{parsed.color}}</el-tag><el-tag v-if="parsed.category">{{parsed.category}}</el-tag><el-tag v-if="parsed.minResolution">最低 {{parsed.minResolution}}px</el-tag><el-tag v-for="k in parsed.keywords" :key="k">{{k}}</el-tag><span v-if="!parsed.color&&!parsed.category&&!parsed.minResolution&&!parsed.keywords.length">按关键词匹配</span></div>
   <div class="filter-row"><b>分类</b><div class="filter-options"><button :class="{chosen:!filters.category}" @click="change('category','')">全部</button><button v-for="c in s.db.categories" :key="c.id" :class="{chosen:filters.category===String(c.id)}" @click="change('category',c.id)">{{c.name}}</button></div></div>
   <div class="filter-row"><b>主色</b><div class="filter-options"><button :class="{chosen:!filters.color}" @click="change('color','')">全部</button><button v-for="[name,hex] in colors" :key="name" :class="{chosen:filters.color===name}" @click="change('color',name)"><span class="color-dot" :style="{background:hex}"></span>{{name}}</button></div></div>
   <div class="filter-row"><b>标签</b><div class="filter-options"><button v-for="t in displayTags" :key="t" :class="{chosen:filters.tags.includes(t)}" @click="toggleTag(t)">{{t}}</button></div></div>
   <div class="filter-row"><b>分辨率</b><div class="filter-options"><button :class="{chosen:!filters.resolution}" @click="change('resolution','')">全部</button><button v-for="r in [1920,2560,3840]" :key="r" :class="{chosen:filters.resolution===String(r)}" @click="change('resolution',r)">{{r}}×{{r*9/16}}</button></div></div>
  </div>
  <div class="results-heading"><h2>探索结果 <span class="heading-count">{{results.length}} 张</span></h2><div class="inline-actions"><el-select :model-value="filters.sort" @change="change('sort',$event)" style="width:140px"><el-option label="最新发布" value="latest"/><el-option label="下载最多" value="downloads"/><el-option label="收藏最多" value="favorites"/></el-select><button class="subtle-button" @click="reset"><el-icon><Refresh /></el-icon>重置筛选</button></div></div>
  <div v-if="busy" class="wall-grid"><el-skeleton v-for="n in 4" :key="n" animated><template #template><el-skeleton-item variant="image" style="width:100%;height:150px"/></template></el-skeleton></div>
  <div v-else-if="results.length" class="wall-grid"><WallCard v-for="w in results.slice((page-1)*12,page*12)" :key="w.id" :wall="w"/></div>
  <EmptyState v-else title="没有找到匹配的壁纸" description="试试减少筛选条件，或换一个搜索词。"><el-button @click="reset">重置筛选</el-button></EmptyState>
  <div v-if="results.length>12" class="pagination"><el-pagination v-model:current-page="page" :page-size="12" :total="results.length" layout="prev, pager, next" background /></div>
 </div>
</template>
