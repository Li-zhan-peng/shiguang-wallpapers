<script setup>
import { computed,ref,watch } from 'vue'
import { useRoute } from 'vue-router'
import { useStudioStore } from '../../stores/studio'
import { audit } from '../../api/admin'
import { attempt,confirmAction } from '../../utils/actions'
import { dateTime,statusText } from '../../utils/format'
import ArtImage from '../../components/ArtImage.vue'
import StatusBadge from '../../components/StatusBadge.vue'
import EmptyState from '../../components/EmptyState.vue'
const s=useStudioStore(),route=useRoute(),tab=ref('pending'),page=ref(1),drawer=ref(false),selected=ref(null),reason=ref(''),busy=ref(false),history=ref(false)
const rows=computed(()=>s.db.wallpapers.filter(w=>tab.value==='all'||w.status===tab.value))
function open(w){selected.value=w.id;reason.value='';drawer.value=true}
const wall=computed(()=>s.db.wallpapers.find(w=>w.id===selected.value))
watch(()=>route.query.id,id=>{if(id){const w=s.db.wallpapers.find(x=>x.id===Number(id)&&x.status==='pending');if(w)open(w)}},{immediate:true})
function change(t){tab.value=t;page.value=1}
async function submit(status){
 if(status==='rejected'&&!reason.value.trim())return
 busy.value=true
 const result=await attempt(async()=>{await confirmAction(status==='approved'?'确认通过此作品并公开展示？':'确认驳回此作品？');return s.perform(audit,wall.value.id,{status,reason:reason.value.trim()})},status==='approved'?'审核已通过':'作品已驳回')
 if(result)drawer.value=false
 busy.value=false
}
</script>
<template><div><div class="page-intro"><div class="section-kicker">MODERATION</div><h1>审核中心</h1><p>检查投稿内容、画面规格与来源建议。</p></div>
 <div class="tab-strip"><button v-for="t in ['pending','approved','rejected','all']" :key="t" :class="{active:tab===t}" @click="change(t)">{{t==='all'?'全部':statusText[t]}}</button><button :class="{active:history}" @click="history=!history">审核记录</button></div>
 <section v-if="history" class="panel"><h2>审核记录</h2><el-table :data="s.db.audits"><el-table-column label="作品" min-width="140"><template #default="{row}">{{s.db.wallpapers.find(w=>w.id===row.wallpaperId)?.title||'已删除'}}</template></el-table-column><el-table-column label="结果"><template #default="{row}"><StatusBadge :status="row.status"/></template></el-table-column><el-table-column prop="adminName" label="审核人"/><el-table-column prop="reason" label="备注"/><el-table-column label="时间" min-width="155"><template #default="{row}">{{dateTime(row.createdAt)}}</template></el-table-column></el-table></section>
 <template v-else><div v-if="rows.length" class="record-list"><article v-for="w in rows.slice((page-1)*10,page*10)" :key="w.id" class="record-card"><ArtImage :src="w.cover"/><div class="record-body"><h3>{{w.title}} <StatusBadge :status="w.status"/></h3><p>{{w.authorName}} · {{w.categoryName}} · {{w.resolution}}</p><p>{{dateTime(w.createdAt)}} · AI 风险 {{w.aiSuggestion?.risk||'未识别'}}</p></div><el-button :type="w.status==='pending'?'primary':'default'" @click="open(w)">{{w.status==='pending'?'审核':'查看'}}</el-button></article></div><EmptyState v-else title="暂无审核作品"/>
 <div v-if="rows.length>10" class="pagination"><el-pagination v-model:current-page="page" :page-size="10" :total="rows.length" layout="prev,pager,next" background/></div></template>
 <el-drawer v-model="drawer" title="作品审核详情" size="min(560px, 95vw)"><template v-if="wall">
  <ArtImage :src="wall.cover"/><h2>{{wall.title}}</h2><p class="muted">{{wall.authorName}} · {{wall.categoryName}} · {{wall.resolution}}</p><p>{{wall.description}}</p>
  <div class="tag-line"><el-tag v-for="t in wall.tags" :key="t">{{t}}</el-tag></div>
  <div class="swatches"><span v-for="c in wall.colors" :key="c"><i :style="{background:c}"></i>{{c}}</span></div>
  <div class="suggestion"><b>AI 风险等级 · {{wall.aiSuggestion?.risk||'未识别'}}</b><p>{{wall.aiSuggestion?.description||'暂无识别说明'}}</p></div>
  <template v-if="wall.status==='pending'"><h3>审核备注 / 驳回原因</h3><div class="tag-line"><el-button v-for="r in ['版权风险','画质不足','尺寸不符','内容违规','重复投稿']" :key="r" size="small" @click="reason=r">{{r}}</el-button></div><el-input v-model="reason" type="textarea" :rows="3" maxlength="300" placeholder="驳回时必须填写原因"/>
   <div class="detail-actions"><el-button type="success" :loading="busy" @click="submit('approved')">通过</el-button><el-button type="danger" :disabled="!reason.trim()" :loading="busy" @click="submit('rejected')">驳回</el-button></div>
  </template><p v-else>审核结果 · {{statusText[wall.status]}} {{wall.rejectReason}}</p>
 </template></el-drawer>
 </div></template>