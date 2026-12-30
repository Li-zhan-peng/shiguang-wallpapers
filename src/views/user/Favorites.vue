<script setup>
import { computed,ref } from 'vue'
import { useStudioStore } from '../../stores/studio'
import WallCard from '../../components/WallCard.vue'
import EmptyState from '../../components/EmptyState.vue'
const s=useStudioStore(),page=ref(1)
const rows=computed(()=>s.db.favorites.filter(f=>f.userId===s.currentUser?.id).map(f=>({f,w:s.approved.find(w=>w.id===f.wallpaperId)})).filter(x=>x.w).sort((a,b)=>new Date(b.f.createdAt)-new Date(a.f.createdAt)))
</script>
<template><div><div class="page-intro"><div class="section-kicker">SAVED COLLECTION</div><h1>我的收藏</h1><p>你收藏的桌面灵感都在这里。</p></div>
 <div v-if="rows.length" class="wall-grid"><WallCard v-for="x in rows.slice((page-1)*10,page*10)" :key="x.w.id" :wall="x.w" :saved-at="x.f.createdAt" show-date/></div>
 <EmptyState v-else title="收藏夹还是空的" description="去画廊寻找喜欢的作品。"><router-link to="/wallpapers" class="button button-gold">发现壁纸</router-link></EmptyState>
 <div v-if="rows.length>10" class="pagination"><el-pagination v-model:current-page="page" :page-size="10" :total="rows.length" layout="prev,pager,next" background/></div></div></template>