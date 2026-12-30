<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { User,Picture,Clock,DocumentChecked,Download,Star } from '@element-plus/icons-vue'
import { useStudioStore } from '../../stores/studio'
import { count,shortDate } from '../../utils/format'
import StudioChart from '../../components/StudioChart.vue'
import ArtImage from '../../components/ArtImage.vue'
import EmptyState from '../../components/EmptyState.vue'
const s=useStudioStore(),router=useRouter()
const metrics=computed(()=>[
 ['用户总数',s.db.users.length,User],['壁纸总数',s.db.wallpapers.length,Picture],['待审核',s.db.wallpapers.filter(w=>w.status==='pending').length,Clock],
 ['已通过',s.approved.length,DocumentChecked],['下载总次数',s.db.wallpapers.reduce((n,w)=>n+w.downloadCount,0),Download],['收藏总次数',s.db.wallpapers.reduce((n,w)=>n+w.favoriteCount,0),Star]
])
const base={textStyle:{color:'#aab5c9',fontFamily:'system-ui'},tooltip:{trigger:'axis',backgroundColor:'#182237',borderColor:'#33415b',textStyle:{color:'#e6edf8'}},grid:{left:45,right:20,top:35,bottom:35},color:['#58e0c2','#f6c76a']}
const axis={axisLine:{lineStyle:{color:'#354158'}},axisLabel:{color:'#aab5c9'},splitLine:{lineStyle:{color:'#263249'}}}
const trend=computed(()=>{
 const dates=Array.from({length:7},(_,i)=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-6+i);return d})
 const day=val=>new Date(val).toDateString()
 return {...base,legend:{textStyle:{color:'#aab5c9'},top:0},xAxis:{type:'category',data:dates.map(d=>shortDate(d)),...axis},yAxis:{type:'value',...axis,minInterval:1},series:[
 {name:'上传',type:'line',smooth:true,areaStyle:{opacity:.12},data:dates.map(d=>s.db.wallpapers.filter(w=>day(w.createdAt)===day(d)).length)},
 {name:'通过',type:'line',smooth:true,data:dates.map(d=>s.db.wallpapers.filter(w=>w.status==='approved'&&day(w.auditTime||w.createdAt)===day(d)).length)}]}
})
const categories=computed(()=>({...base,tooltip:{trigger:'item'},legend:{type:'scroll',bottom:0,textStyle:{color:'#aab5c9'}},color:['#58e0c2','#f6c76a','#719be2','#a78acb','#e99b85','#78ab9a','#c7a672','#7890ad'],series:[{type:'pie',radius:['43%','68%'],center:['50%','43%'],label:{color:'#c9d4e5'},data:s.db.categories.map(c=>({name:c.name,value:s.db.wallpapers.filter(w=>w.categoryId===c.id).length}))}]}))
const top=computed(()=>{const list=[...s.db.wallpapers].sort((a,b)=>b.downloadCount-a.downloadCount).slice(0,6).reverse();return {...base,grid:{left:85,right:25,top:15,bottom:28},xAxis:{type:'value',...axis},yAxis:{type:'category',data:list.map(w=>w.title),...axis},series:[{type:'bar',data:list.map(w=>w.downloadCount),itemStyle:{color:'#58e0c2',borderRadius:[0,5,5,0]},barMaxWidth:18}]}})
const pending=computed(()=>s.db.wallpapers.filter(w=>w.status==='pending').slice(0,5))
const tags=computed(()=>s.db.tags.map(t=>({...t,n:s.approved.filter(w=>w.tags.includes(t.name)).length})).sort((a,b)=>b.n-a.n).slice(0,10))
</script>
<template><div><div class="page-intro"><div class="section-kicker">GALLERY OVERVIEW</div><h1>数据看板</h1><p>掌握画廊作品、创作者与审核动态。</p></div>
 <div class="metric-grid"><div v-for="[label,value,icon] in metrics" :key="label" class="metric-card"><span class="metric-icon"><el-icon><component :is="icon"/></el-icon></span><span>{{label}}</span><strong>{{count(value)}}</strong></div></div>
 <div class="chart-grid"><section class="panel"><h2>近 7 天投稿趋势</h2><StudioChart :option="trend"/></section><section class="panel"><h2>分类分布</h2><StudioChart :option="categories"/></section><section class="panel"><h2>下载量 Top 6</h2><StudioChart :option="top"/></section>
 <section class="panel"><h2>热门标签</h2><div class="tag-cloud"><el-tag v-for="t in tags" :key="t.id" size="large">{{t.name}} · {{t.n}}</el-tag></div></section></div>
 <section class="panel dashboard-pending"><div class="row-between"><h2>待审核壁纸</h2><router-link class="text-link" to="/admin/reviews">进入审核中心</router-link></div>
 <div v-if="pending.length" class="record-list"><article v-for="w in pending" :key="w.id" class="record-card"><ArtImage :src="w.cover"/><div class="record-body"><h3>{{w.title}}</h3><p>{{w.authorName}} · {{w.resolution}}</p></div><el-button @click="router.push({path:'/admin/reviews',query:{id:w.id}})">去审核</el-button></article></div>
 <EmptyState v-else title="没有待审核作品"/></section>
 </div></template>