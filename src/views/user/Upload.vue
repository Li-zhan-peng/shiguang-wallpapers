<script setup>
import { computed,reactive,ref,watch } from 'vue'
import { useRoute,useRouter } from 'vue-router'
import { UploadFilled,MagicStick,Picture } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { useStudioStore } from '../../stores/studio'
import { createWallpaper,updateWallpaper } from '../../api/wallpaper'
import { tagWallpaper } from '../../api/ai'
import { attempt } from '../../utils/actions'
import { imageUrl } from '../../utils/assets'
import EmptyState from '../../components/EmptyState.vue'
const s=useStudioStore(),route=useRoute(),router=useRouter(),input=ref(),formRef=ref(),busy=ref(false),aiBusy=ref(false),drag=ref(false)
const file=ref(null),preview=ref(''),width=ref(0),height=ref(0),size=ref(0),colors=ref([]),suggestion=ref(null),fileError=ref('')
const editing=computed(()=>route.params.id? s.db.wallpapers.find(w=>w.id===Number(route.params.id)):null)
const allowed=computed(()=>!s.isAdmin&&(!route.params.id||editing.value?.authorId===s.currentUser?.id&&editing.value?.status==='rejected'))
const form=reactive({title:'',description:'',categoryId:'',tags:[],declared:false})
watch(()=>route.params.id,()=>{
 const w=editing.value
 Object.assign(form,w?{title:w.title,description:w.description,categoryId:w.categoryId,tags:[...w.tags],declared:false}:{title:'',description:'',categoryId:'',tags:[],declared:false})
 file.value=null;preview.value=w?imageUrl(w.cover):'';width.value=w?.width||0;height.value=w?.height||0;size.value=w?.fileSize||0;colors.value=w?.colors||[];suggestion.value=null;fileError.value=''
},{immediate:true})
const rules={title:[{required:true,min:2,max:40,message:'标题需要 2～40 字',trigger:'blur'}],categoryId:[{required:true,message:'请选择分类',trigger:'change'}],declared:[{validator:(_,v,cb)=>v?cb():cb(new Error('请确认原创或来源声明')),trigger:'change'}]}
function choose(f){
 fileError.value=''
 if(!f)return
 if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>20*1024*1024){fileError.value='仅支持 JPG、PNG、WebP，大小不超过 20MB';return}
 const reader=new FileReader()
 reader.onload=()=>{const img=new Image();img.onload=()=>{
  file.value=f;preview.value=String(reader.result);width.value=img.naturalWidth;height.value=img.naturalHeight;size.value=Number((f.size/1048576).toFixed(2));suggestion.value=null
  if(width.value<=height.value)fileError.value='请选择宽度大于高度的横屏图片'
  try{const canvas=document.createElement('canvas');canvas.width=24;canvas.height=14;const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,24,14);const data=ctx.getImageData(0,0,24,14).data;const bins={};for(let i=0;i<data.length;i+=4){const k=[data[i],data[i+1],data[i+2]].map(v=>Math.min(255,Math.round(v/32)*32).toString(16).padStart(2,'0')).join('');bins[k]=(bins[k]||0)+1}colors.value=Object.entries(bins).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>'#'+x[0])}catch{colors.value=['#164e70','#49c9bc','#a1e8db']}
 };img.onerror=()=>{fileError.value='无法读取图片，请重新选择'};img.src=String(reader.result)}
 reader.onerror=()=>{fileError.value='文件读取失败'};reader.readAsDataURL(f)
}
function onInput(e){choose(e.target.files?.[0]);e.target.value=''}
function drop(e){drag.value=false;choose(e.dataTransfer.files?.[0])}
async function identify(){
 aiBusy.value=true
 const result=await attempt(()=>tagWallpaper({file:file.value,wallpaperId:editing.value?.id,name:file.value?.name||form.title,colors:colors.value,width:width.value,height:height.value}))
 if(result)suggestion.value=result
 aiBusy.value=false
}
function adopt(){if(!suggestion.value)return;const a=suggestion.value;Object.assign(form,{title:a.title,categoryId:a.categoryId,tags:[...a.tags],description:a.description});ElMessage.success('已采用 AI 建议，可继续修改')}
async function submit(){
 if(busy.value||!allowed.value)return
 if(!preview.value||width.value<=height.value||fileError.value){ElMessage.warning('请先选择有效的横屏图片');return}
 try{await formRef.value.validate()}catch{return}
 busy.value=true
 const payload={...form,tags:[...form.tags],file:file.value,width:width.value,height:height.value,colors:colors.value,aiSuggestion:suggestion.value}
 const result=await attempt(()=>editing.value?s.perform(updateWallpaper,editing.value.id,payload):s.perform(createWallpaper,payload),'已提交，等待管理员审核')
 if(result)router.push('/user/works')
 busy.value=false
}
</script>
<template>
 <div><div class="page-intro"><div class="section-kicker">CREATOR STUDIO</div><h1>{{editing?'修改投稿':'创作者中心'}}</h1><p>提交横屏作品，经过审核后展示在 lumiwall 画廊。</p></div>
  <EmptyState v-if="!allowed" title="无法编辑此作品" description="仅普通用户可以投稿，且只有被驳回的作品可以修改。"/>
  <div v-else class="upload-columns">
   <section class="panel"><h2>作品信息</h2>
    <input ref="input" type="file" accept="image/jpeg,image/png,image/webp" hidden @change="onInput"/>
    <button class="drop-zone" :class="{drag}" type="button" @click="input.click()" @dragover.prevent="drag=true" @dragleave.prevent="drag=false" @drop.prevent="drop">
     <img v-if="preview" :src="preview" alt="投稿预览"/>
     <template v-else><el-icon><UploadFilled /></el-icon><b>点击选择或拖拽图片至此</b><span>JPG、PNG、WebP · 最大 20MB · 仅横屏</span></template>
    </button>
    <p v-if="preview" class="muted">图片规格 {{width}}×{{height}} · {{(width/height).toFixed(2)}}:1 · {{size}} MB</p>
    <p v-if="fileError" class="error-text">{{fileError}}</p>
    <el-form ref="formRef" :model="form" :rules="rules" label-position="top" @submit.prevent="submit">
     <el-form-item label="作品标题" prop="title"><el-input v-model="form.title" maxlength="40" show-word-limit placeholder="为作品起一个名字"/></el-form-item>
     <el-form-item label="作品简介"><el-input v-model="form.description" type="textarea" :rows="3" maxlength="300" show-word-limit/></el-form-item>
     <el-form-item label="分类" prop="categoryId"><el-select v-model="form.categoryId" placeholder="选择分类" style="width:100%"><el-option v-for="c in s.db.categories" :key="c.id" :label="c.name" :value="c.id"/></el-select></el-form-item>
     <el-form-item label="标签（最多 5 个）"><el-select v-model="form.tags" multiple filterable allow-create default-first-option :multiple-limit="5" placeholder="选择或输入标签" style="width:100%"><el-option v-for="t in s.db.tags" :key="t.id" :label="t.name" :value="t.name"/></el-select></el-form-item>
     <el-form-item prop="declared"><el-checkbox v-model="form.declared">我确认作品为原创，或已获得合法使用授权</el-checkbox></el-form-item>
     <el-button type="primary" native-type="submit" :loading="busy">提交审核</el-button><el-button @click="router.push('/user/works')">查看我的作品</el-button>
    </el-form>
   </section>
   <aside class="panel ai-panel"><div class="section-kicker">AI ASSISTANT</div><h2><el-icon class="accent"><MagicStick /></el-icon> AI 智能填充</h2><p class="muted">选择图片后，识别画面并获取标题、分类、标签和描述建议。</p><el-button :disabled="!preview||!!fileError" :loading="aiBusy" type="primary" :icon="MagicStick" @click="identify">AI 识别图片</el-button>
    <div v-if="suggestion" class="suggestion"><b>{{suggestion.title}}</b><p>{{suggestion.description}}</p><p>分类 · {{s.db.categories.find(c=>c.id===suggestion.categoryId)?.name}}</p><p>标签 · {{suggestion.tags.join(' / ')}}</p><p>风险等级 · {{suggestion.risk}}</p><div class="swatches"><span v-for="c in suggestion.colors" :key="c"><i :style="{background:c}"></i>{{c}}</span></div><el-button @click="adopt">采用建议</el-button></div>
    <p class="ai-note">AI 结果仅作建议，最终由管理员审核。</p>
   </aside>
  </div>
 </div>
</template>
