<script setup>
import { computed } from 'vue'
import { Download, Star } from '@element-plus/icons-vue'
import { useStudioStore } from '../stores/studio'
import { favorite,unfavorite } from '../api/wallpaper'
import { attempt,requireLogin } from '../utils/actions'
import { count,shortDate } from '../utils/format'
import ArtImage from './ArtImage.vue'
import HeartIcon from './HeartIcon.vue'
const props=defineProps({wall:{type:Object,required:true},savedAt:String,showDate:Boolean})
const store=useStudioStore()
const saved=computed(()=>store.favoriteIds.includes(props.wall.id))
const authorInitial=computed(()=>(props.wall.authorName||'L').slice(0,1))
const authorColor=computed(()=>props.wall.colors?.[0]||'#0A74DA')
async function toggle(){if(!await requireLogin())return;await attempt(()=>store.perform(saved.value?unfavorite:favorite,props.wall.id),saved.value?'已取消收藏':'已加入收藏')}
</script>
<template>
 <article class="wall-card">
  <div class="wall-cover">
   <router-link :to="'/wallpapers/'+wall.id" :aria-label="wall.title"><ArtImage :src="wall.cover" :alt="wall.title" /></router-link>
   <span class="wall-cover-shade"></span>
   <span class="quality">{{wall.width>=3840?'4K':wall.width>=2560?'2K':'HD'}}</span>
   <button class="save-button" :class="{selected:saved}" :aria-label="saved?'取消收藏':'收藏'" @click="toggle"><HeartIcon :filled="saved" /></button>
  </div>
  <div class="wall-info">
   <div class="wall-title-row">
    <router-link class="wall-title" :to="'/wallpapers/'+wall.id">{{wall.title}}</router-link>
    <div class="wall-stats">
     <span><el-icon><Download /></el-icon>{{count(wall.downloadCount)}}</span>
     <span><el-icon><Star /></el-icon>{{count(wall.favoriteCount)}}</span>
    </div>
   </div>
   <div class="wall-meta">
    <span class="author-dot" :style="{background:authorColor}">{{authorInitial}}</span>
    <span class="author-name">{{wall.authorName}}</span>
    <template v-if="showDate"><span class="saved-date">{{shortDate(savedAt)}}</span></template>
    <template v-else-if="wall.categoryName"><i class="meta-dot">·</i><span class="meta-cat">{{wall.categoryName}}</span></template>
   </div>
  </div>
 </article>
</template>
