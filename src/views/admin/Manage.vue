<script setup>
import { computed,ref,reactive,watch } from 'vue'
import { useRoute,useRouter } from 'vue-router'
import { Search,Plus,Refresh } from '@element-plus/icons-vue'
import { useStudioStore } from '../../stores/studio'
import * as api from '../../api/admin'
import { attempt,confirmAction } from '../../utils/actions'
import { dateTime,statusText } from '../../utils/format'
import ArtImage from '../../components/ArtImage.vue'
import Avatar from '../../components/Avatar.vue'
import StatusBadge from '../../components/StatusBadge.vue'
import EmptyState from '../../components/EmptyState.vue'
const s=useStudioStore(),route=useRoute(),router=useRouter()
const taxonomy=ref('categories'),resource=computed(()=>route.meta.resource==='categories'?taxonomy.value:route.meta.resource)
const title=computed(()=>({categories:'分类',tags:'标签',users:'用户',wallpapers:'壁纸',reports:'举报',comments:'评论'}[resource.value]))
const keyword=ref(''),status=ref(''),category=ref(''),role=ref(''),page=ref(1),dialog=ref(false),mode=ref(''),target=ref(null),busy=ref(false),formRef=ref()
const form=reactive({name:'',username:'',nickname:'',email:'',password:'',status:'',reason:'',remark:'',offline:false})
watch([resource,keyword,status,category,role],()=>{page.value=1;dialog.value=false})
const rows=computed(()=>{
 let list=[...(s.db[resource.value]||[])]
 const q=keyword.value.trim().toLowerCase()
 if(q)list=list.filter(x=>[x.name,x.title,x.username,x.nickname,x.content,x.wallpaperTitle,s.db.wallpapers.find(w=>w.id===x.wallpaperId)?.title].filter(Boolean).join(' ').toLowerCase().includes(q))
 if(status.value)list=list.filter(x=>x.status===status.value)
 if(category.value)list=list.filter(x=>x.categoryId===Number(category.value))
 if(role.value)list=list.filter(x=>x.role===role.value)
 return list
})
const displayed=computed(()=>rows.value.slice((page.value-1)*10,page.value*10))
const wallFor=id=>s.db.wallpapers.find(w=>w.id===id)
const userFor=id=>s.db.users.find(u=>u.id===id)
const usage=x=>resource.value==='categories'?s.db.wallpapers.filter(w=>w.categoryId===x.id).length:s.db.wallpapers.filter(w=>w.tags.includes(x.name)).length
function reset(){keyword.value='';status.value='';category.value='';role.value='';page.value=1}
function open(type,row=null){
 mode.value=type;target.value=row
 Object.assign(form,{name:row?.name||'',username:row?.username||'',nickname:row?.nickname||'',email:row?.email||'',password:'',status:type==='report'? 'processed':row?.status||'',reason:'',remark:'',offline:false})
 dialog.value=true
}
const dialogTitle=computed(()=>({create:'新增'+title.value,edit:'编辑'+title.value,reset:'重置密码',offline:'下架壁纸',report:'处理举报'}[mode.value]||'操作'))
const rules=computed(()=>{
 if(['categories','tags'].includes(resource.value))return {name:[{required:true,message:'请输入名称',trigger:'blur'}]}
 if(resource.value==='users')return mode.value==='reset'?{password:[{required:true,min:6,message:'密码至少 6 位',trigger:'blur'}]}:{
 username:mode.value==='create'?[{required:true,pattern:/^[a-zA-Z0-9_]{3,20}$/,message:'使用 3～20 位字母、数字或下划线',trigger:'blur'}]:[],
 nickname:[{required:true,message:'请输入昵称',trigger:'blur'}],email:[{required:true,type:'email',message:'请输入有效邮箱',trigger:'blur'}],
 password:mode.value==='create'?[{required:true,min:6,message:'密码至少 6 位',trigger:'blur'}]:[]
 }
 return {}
})
async function save(){
 try{await formRef.value?.validate()}catch{return}
 busy.value=true
 let result
 if(mode.value==='create')result=await attempt(()=>s.perform(api.create,resource.value,{name:form.name,username:form.username,nickname:form.nickname,email:form.email,password:form.password}),'已新增')
 else {
  const payload=mode.value==='reset'?{resetPassword:form.password}:mode.value==='offline'?{status:'offline',reason:form.reason}:mode.value==='report'?{status:form.status,remark:form.remark,offline:form.offline}:{name:form.name,nickname:form.nickname,email:form.email,status:form.status}
  result=await attempt(()=>s.perform(api.update,resource.value,target.value.id,payload),'操作成功')
 }
 if(result)dialog.value=false
 busy.value=false
}
async function remove(row){await attempt(async()=>{await confirmAction('确定删除「'+(row.name||row.title||row.username||row.content?.slice(0,20))+'」？此操作无法撤销。');return s.perform(api.remove,resource.value,row.id)},'已删除');page.value=1}
async function toggleUser(row){await attempt(async()=>{await confirmAction(row.status==='active'?'确认禁用该用户？':'确认启用该用户？');return s.perform(api.update,'users',row.id,{...row,status:row.status==='active'?'disabled':'active'})},'用户状态已更新')}
async function restore(row){await attempt(async()=>{await confirmAction('确认重新上架该壁纸？');return s.perform(api.update,'wallpapers',row.id,{status:'approved'})},'已重新上架')}
</script>
<template><div>
 <div class="page-intro row-between"><div><div class="section-kicker">GALLERY MANAGEMENT</div><h1>{{route.meta.title}}</h1><p>{{resource==='categories'||resource==='tags'?'维护作品分类与检索标签。':resource==='users'?'管理画廊用户与账号状态。':resource==='reports'?'查看并处理社区举报。':resource==='comments'?'审查社区评论与违规留言。':'管理作品展示状态与内容。'}}</p></div>
 <el-button v-if="['categories','tags','users'].includes(resource)" type="primary" :icon="Plus" @click="open('create')">新增{{title}}</el-button></div>
 <div v-if="route.meta.resource==='categories'" class="tab-strip"><button v-for="[k,label] in [['categories','分类管理'],['tags','标签管理']]" :key="k" :class="{active:taxonomy===k}" @click="taxonomy=k;reset()">{{label}}</button></div>
 <section class="panel management-panel">
  <div class="management-filters">
   <el-input v-model="keyword" :prefix-icon="Search" clearable placeholder="搜索名称或标题" style="width:220px"/>
   <el-select v-if="['wallpapers','users','reports'].includes(resource)" v-model="status" clearable placeholder="全部状态" style="width:140px">
    <el-option v-for="st in resource==='users'?['active','disabled']:resource==='reports'?['pending','processed','ignored']:['pending','approved','rejected','offline']" :key="st" :label="statusText[st]||'待处理'" :value="st"/>
   </el-select>
   <el-select v-if="resource==='wallpapers'" v-model="category" clearable placeholder="全部分类" style="width:150px"><el-option v-for="c in s.db.categories" :key="c.id" :label="c.name" :value="c.id"/></el-select>
   <el-select v-if="resource==='users'" v-model="role" clearable placeholder="全部角色" style="width:130px"><el-option label="管理员" value="admin"/><el-option label="普通用户" value="user"/></el-select>
   <el-button :icon="Refresh" @click="reset">重置</el-button>
  </div>
  <el-table :data="displayed" v-if="rows.length" style="width:100%">
   <template v-if="['categories','tags'].includes(resource)">
    <el-table-column prop="name" :label="title+'名称'" min-width="180"/><el-table-column :label="resource==='categories'?'壁纸数量':'使用次数'" min-width="130"><template #default="{row}">{{usage(row)}}</template></el-table-column>
    <el-table-column label="操作" min-width="180"><template #default="{row}"><el-button link type="primary" @click="open('edit',row)">编辑</el-button><el-button link type="danger" @click="remove(row)">删除</el-button></template></el-table-column>
   </template>
   <template v-else-if="resource==='wallpapers'">
    <el-table-column label="作品" min-width="190"><template #default="{row}"><div class="table-art"><ArtImage :src="row.cover"/><span>{{row.title}}<small>{{row.authorName}}</small></span></div></template></el-table-column>
    <el-table-column prop="categoryName" label="分类" min-width="95"/><el-table-column label="状态" min-width="100"><template #default="{row}"><StatusBadge :status="row.status"/></template></el-table-column>
    <el-table-column prop="resolution" label="分辨率" min-width="120"/><el-table-column label="下载 / 收藏" min-width="110"><template #default="{row}">{{row.downloadCount}} / {{row.favoriteCount}}</template></el-table-column>
    <el-table-column label="提交 / 审核时间" min-width="160"><template #default="{row}"><small>{{dateTime(row.createdAt)}}<br/>{{dateTime(row.auditTime)}}</small></template></el-table-column>
    <el-table-column label="操作" min-width="195"><template #default="{row}"><el-button link type="primary" @click="router.push('/wallpapers/'+row.id)">查看</el-button><el-button v-if="row.status==='approved'" link type="warning" @click="open('offline',row)">下架</el-button><el-button v-if="row.status==='offline'" link type="success" @click="restore(row)">上架</el-button><el-button link type="danger" @click="remove(row)">删除</el-button></template></el-table-column>
   </template>
   <template v-else-if="resource==='users'">
    <el-table-column label="用户" min-width="155"><template #default="{row}"><div class="table-art"><Avatar :user="row"/><span>{{row.nickname}}<small>{{row.username}}</small></span></div></template></el-table-column>
    <el-table-column prop="email" label="邮箱" min-width="180"/><el-table-column label="角色" min-width="95"><template #default="{row}">{{row.role==='admin'?'管理员':'普通用户'}}</template></el-table-column>
    <el-table-column label="状态" min-width="85"><template #default="{row}"><StatusBadge :status="row.status"/></template></el-table-column>
    <el-table-column label="加入时间" min-width="150"><template #default="{row}">{{dateTime(row.createdAt)}}</template></el-table-column>
    <el-table-column label="投稿" min-width="65"><template #default="{row}">{{s.db.wallpapers.filter(w=>w.authorId===row.id).length}}</template></el-table-column>
    <el-table-column label="操作" min-width="235"><template #default="{row}"><el-button link type="primary" @click="open('edit',row)">编辑</el-button><el-button link @click="open('reset',row)">重置密码</el-button><el-button v-if="row.role!=='admin'" link type="warning" @click="toggleUser(row)">{{row.status==='active'?'禁用':'启用'}}</el-button><el-button v-if="row.role!=='admin'" link type="danger" @click="remove(row)">删除</el-button></template></el-table-column>
   </template>
   <template v-else-if="resource==='comments'">
    <el-table-column label="所属作品" min-width="180"><template #default="{row}"><div class="table-art"><ArtImage v-if="row.wallpaperCover||wallFor(row.wallpaperId)?.cover" :src="row.wallpaperCover||wallFor(row.wallpaperId)?.cover"/><span>{{row.wallpaperTitle||wallFor(row.wallpaperId)?.title||'已删除'}}</span></div></template></el-table-column>
    <el-table-column label="评论人" min-width="120"><template #default="{row}">{{row.nickname||row.username||'用户'}}</template></el-table-column>
    <el-table-column prop="content" label="评论内容" min-width="240"/>
    <el-table-column label="类型" width="88"><template #default="{row}"><el-tag size="small" :type="row.parentId?'info':'primary'">{{row.parentId?'回复':'主评论'}}</el-tag></template></el-table-column>
    <el-table-column label="时间" width="155"><template #default="{row}">{{dateTime(row.createdAt)}}</template></el-table-column>
    <el-table-column label="操作" width="130"><template #default="{row}"><el-button link type="primary" @click="router.push('/wallpapers/'+row.wallpaperId)">查看</el-button><el-button link type="danger" @click="remove(row)">删除</el-button></template></el-table-column>
   </template>
   <template v-else-if="resource==='reports'">
    <el-table-column label="被举报作品" min-width="170"><template #default="{row}"><div v-if="wallFor(row.wallpaperId)" class="table-art"><ArtImage :src="wallFor(row.wallpaperId).cover"/><span>{{wallFor(row.wallpaperId).title}}</span></div><span v-else>已删除</span></template></el-table-column>
    <el-table-column label="举报人" min-width="110"><template #default="{row}">{{userFor(row.userId)?.nickname||'已注销'}}</template></el-table-column>
    <el-table-column prop="reason" label="原因" min-width="100"/><el-table-column prop="description" label="说明" min-width="150"/>
    <el-table-column label="时间" min-width="150"><template #default="{row}">{{dateTime(row.createdAt)}}</template></el-table-column>
    <el-table-column label="状态" min-width="100"><template #default="{row}"><StatusBadge :status="row.status" :label="row.status==='pending'?'待处理':undefined"/><small>{{row.remark}}</small></template></el-table-column>
    <el-table-column label="操作" min-width="100"><template #default="{row}"><el-button v-if="row.status==='pending'" link type="primary" @click="open('report',row)">处理</el-button></template></el-table-column>
   </template>
  </el-table>
  <EmptyState v-else title="暂无匹配记录" description="尝试调整筛选条件。"><el-button @click="reset">重置筛选</el-button></EmptyState>
  <div v-if="rows.length>10" class="pagination"><el-pagination v-model:current-page="page" :page-size="10" :total="rows.length" layout="prev,pager,next" background/></div>
 </section>
 <el-dialog v-model="dialog" :title="dialogTitle" width="min(480px, 92vw)" destroy-on-close>
  <el-form ref="formRef" :model="form" :rules="rules" label-position="top" @submit.prevent="save">
   <el-form-item v-if="['categories','tags'].includes(resource)" :label="title+'名称'" prop="name"><el-input v-model="form.name" maxlength="24"/></el-form-item>
   <template v-if="resource==='users'">
    <template v-if="mode==='create'"><el-form-item label="用户名" prop="username"><el-input v-model="form.username"/></el-form-item></template>
    <template v-if="mode!=='reset'"><el-form-item label="昵称" prop="nickname"><el-input v-model="form.nickname"/></el-form-item><el-form-item label="邮箱" prop="email"><el-input v-model="form.email"/></el-form-item></template>
    <el-form-item v-if="mode==='create'||mode==='reset'" label="初始密码" prop="password"><el-input v-model="form.password" type="password" show-password/><small class="muted">演示模式仅供本机体验。</small></el-form-item>
   </template>
   <el-form-item v-if="mode==='offline'" label="下架原因"><el-input v-model="form.reason" type="textarea" maxlength="300" placeholder="可填写下架原因"/></el-form-item>
   <template v-if="mode==='report'"><el-form-item label="处理结果"><el-radio-group v-model="form.status"><el-radio value="processed">已处理</el-radio><el-radio value="ignored">忽略</el-radio></el-radio-group></el-form-item>
    <el-form-item v-if="form.status==='processed'"><el-checkbox v-model="form.offline">同时下架被举报壁纸</el-checkbox></el-form-item>
    <el-form-item label="处理备注"><el-input v-model="form.remark" type="textarea" maxlength="300"/></el-form-item></template>
   <button type="submit" hidden></button>
  </el-form>
  <template #footer><el-button @click="dialog=false">取消</el-button><el-button type="primary" :loading="busy" @click="save">确认</el-button></template>
 </el-dialog>
 </div></template>
