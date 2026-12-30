<script setup>
import { computed,reactive,ref,watch } from 'vue'
import { useRoute,useRouter } from 'vue-router'
import { User,Lock,Message,ArrowRight } from '@element-plus/icons-vue'
import { useStudioStore } from '../../stores/studio'
import { attempt } from '../../utils/actions'
import ArtImage from '../../components/ArtImage.vue'
import authArt from '../../assets/wallpapers/02.svg'
const s=useStudioStore(),route=useRoute(),router=useRouter(),formRef=ref(),busy=ref(false)
const register=computed(()=>route.path==='/register')
const form=reactive({username:'',nickname:'',email:'',password:'',confirm:''})
const rules={
 username:[{required:true,message:'请输入用户名',trigger:'blur'},{pattern:/^[a-zA-Z0-9_]{3,20}$/,message:'使用 3～20 位字母、数字或下划线',trigger:'blur'}],
 nickname:[{required:true,message:'请输入昵称',trigger:'blur'}],
 email:[{required:true,message:'请输入邮箱',trigger:'blur'},{type:'email',message:'邮箱格式不正确',trigger:'blur'}],
 password:[{required:true,message:'请输入密码',trigger:'blur'},{min:6,message:'密码至少 6 位',trigger:'blur'}],
 confirm:[{validator:(_,v,cb)=>v&&v===form.password?cb():cb(new Error('两次密码必须一致')),trigger:'blur'}]
}
watch(register,()=>{form.password='';form.confirm='';formRef.value?.clearValidate()})
function fill(name){form.username=name;form.password='123456';formRef.value?.clearValidate()}
async function submit(){
 if(busy.value)return
 try{await formRef.value.validate()}catch{return}
 busy.value=true
 if(register.value){
  const result=await attempt(()=>s.register({...form}),'注册成功，请登录')
  if(result)router.push({path:'/login',query:route.query})
 }else{
  const user=await attempt(()=>s.signIn({username:form.username,password:form.password}),'登录成功')
  if(user){const redirect=String(route.query.redirect||'');const safe=redirect.startsWith('/')&&!redirect.startsWith('//')&&!redirect.startsWith('/login')&&!redirect.startsWith('/register')&&(!redirect.startsWith('/admin')||user.role==='admin');router.push(safe?redirect:user.role==='admin'?'/admin/dashboard':'/')}
 }
 busy.value=false
}
</script>
<template>
 <div class="page-wrap auth-wrap"><div class="auth-card">
  <div class="auth-art">
   <ArtImage :src="authArt" eager/><div class="auth-art-shade"></div>
   <div class="auth-art-top"><span class="auth-art-logo">lumiwall</span><span class="auth-art-tag">LUMIWALL GALLERY</span></div>
   <div class="auth-art-copy"><div class="eyebrow">CURATED FOR YOUR DESKTOP</div><h2>收藏光影，<br/>装点桌面。</h2><p>与创作者一起，让灵感留在屏幕上。</p></div>
   <div class="auth-art-chips"><span>高清画廊</span><span>创作者社区</span><span>每日灵感</span></div>
  </div>
   <div class="auth-form"><div class="section-kicker">{{register?'CREATE ACCOUNT':'WELCOME BACK'}}</div><h1>{{register?'创建账号':'登录 lumiwall'}}</h1><p class="muted">{{register?'加入画廊，分享你的桌面作品。':'欢迎回来，继续探索你的桌面画廊。'}}</p>
   <el-form ref="formRef" :model="form" :rules="rules" label-position="top" @submit.prevent="submit">
    <el-form-item label="用户名" prop="username"><el-input v-model="form.username" :prefix-icon="User" placeholder="请输入用户名" autocomplete="username"/></el-form-item>
    <template v-if="register"><el-form-item label="昵称" prop="nickname"><el-input v-model="form.nickname" maxlength="20" placeholder="展示给其他创作者的名字"/></el-form-item><el-form-item label="邮箱" prop="email"><el-input v-model="form.email" :prefix-icon="Message" placeholder="name@example.com"/></el-form-item></template>
    <el-form-item label="密码" prop="password"><el-input v-model="form.password" type="password" show-password :prefix-icon="Lock" placeholder="至少 6 位" :autocomplete="register?'new-password':'current-password'"/></el-form-item>
    <el-form-item v-if="register" label="确认密码" prop="confirm"><el-input v-model="form.confirm" type="password" show-password placeholder="再次输入密码"/></el-form-item>
    <el-button class="auth-submit" type="primary" native-type="submit" :loading="busy">{{register?'注册账号':'登录画廊'}} <el-icon><ArrowRight /></el-icon></el-button>
   </el-form>
   <p class="auth-switch">{{register?'已有账号？':'还没有账号？'}} <router-link :to="{path:register?'/login':'/register',query:route.query}">{{register?'去登录':'创建账号'}}</router-link></p>
   <div v-if="!register" class="demo-box"><b>演示账号</b><p>点击填充账号，密码均为 123456</p><div><el-button size="small" @click="fill('creator')">普通用户 creator</el-button><el-button size="small" @click="fill('admin')">管理员 admin</el-button></div></div>
  </div>
 </div></div>
</template>
