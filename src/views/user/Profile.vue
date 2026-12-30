<script setup>
import { reactive,ref,watch } from 'vue'
import { useStudioStore } from '../../stores/studio'
import * as api from '../../api/user'
import { attempt } from '../../utils/actions'
import { dateTime } from '../../utils/format'
import Avatar from '../../components/Avatar.vue'
const s=useStudioStore(),form=reactive({nickname:'',email:'',bio:'',color:''}),pass=reactive({oldPassword:'',newPassword:'',confirm:''}),f=ref(),p=ref(),busy=ref(false),pwBusy=ref(false)
watch(()=>s.currentUser,u=>{if(u)Object.assign(form,{nickname:u.nickname,email:u.email,bio:u.bio||'',color:u.color||'#258b83'})},{immediate:true})
const rules={nickname:[{required:true,message:'请输入昵称',trigger:'blur'}],email:[{required:true,type:'email',message:'请输入有效邮箱',trigger:'blur'}]}
const passRules={oldPassword:[{required:true,message:'请输入旧密码',trigger:'blur'}],newPassword:[{required:true,min:6,message:'新密码至少 6 位',trigger:'blur'}],confirm:[{validator:(_,v,cb)=>v&&v===pass.newPassword?cb():cb(new Error('两次密码必须一致')),trigger:'blur'}]}
async function save(){try{await f.value.validate()}catch{return}busy.value=true;await attempt(()=>s.perform(api.profile,{...form}),'个人资料已保存');busy.value=false}
async function changePass(){try{await p.value.validate()}catch{return}pwBusy.value=true;const ok=await attempt(()=>s.perform(api.password,{...pass}),'密码已修改');if(ok)Object.assign(pass,{oldPassword:'',newPassword:'',confirm:''});pwBusy.value=false}
</script>
<template>
 <div><div class="page-intro"><div class="section-kicker">PERSONAL PROFILE</div><h1>个人资料</h1><p>管理你的画廊身份与账号安全。</p></div>
  <div class="profile-banner panel"><Avatar :user="{nickname:form.nickname,color:form.color}" :size="70"/><div><h2>{{s.currentUser?.nickname}}</h2><p class="muted">{{s.currentUser?.username}} · {{s.isAdmin?'管理员':'创作者'}} · 加入于 {{dateTime(s.currentUser?.createdAt)}}</p></div></div>
  <div class="profile-columns"><section class="panel"><h2>基本资料</h2><el-form ref="f" :model="form" :rules="rules" label-position="top" @submit.prevent="save">
   <el-form-item label="昵称" prop="nickname"><el-input v-model="form.nickname" maxlength="20"/></el-form-item>
   <el-form-item label="邮箱" prop="email"><el-input v-model="form.email"/></el-form-item>
   <el-form-item label="简介"><el-input v-model="form.bio" type="textarea" maxlength="200" show-word-limit/></el-form-item>
   <el-form-item label="头像颜色"><el-color-picker v-model="form.color"/></el-form-item><el-button type="primary" native-type="submit" :loading="busy">保存资料</el-button>
  </el-form></section>
  <section class="panel"><h2>修改密码</h2><el-form ref="p" :model="pass" :rules="passRules" label-position="top" @submit.prevent="changePass">
   <el-form-item v-for="[key,label] in [['oldPassword','旧密码'],['newPassword','新密码'],['confirm','确认新密码']]" :key="key" :label="label" :prop="key"><el-input v-model="pass[key]" type="password" show-password autocomplete="new-password"/></el-form-item>
   <el-button type="primary" native-type="submit" :loading="pwBusy">更新密码</el-button>
  </el-form></section></div>
 </div>
</template>