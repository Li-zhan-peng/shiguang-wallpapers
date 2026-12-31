<script setup>
import { ref,computed } from 'vue'
import { useRoute,useRouter } from 'vue-router'
import { Menu,ArrowRight,Back,House,DataAnalysis,DocumentChecked,Picture,Collection,User,Flag,Upload,Star,Download,Setting,SwitchButton,Fold,Expand,Refresh,ChatDotRound } from '@element-plus/icons-vue'
import { useStudioStore } from '../stores/studio'
import { useMock } from '../api/request'
import { attempt,confirmAction } from '../utils/actions'
import Brand from './Brand.vue'
import Avatar from './Avatar.vue'
const props=defineProps({admin:Boolean})
const s=useStudioStore(),route=useRoute(),router=useRouter(),collapsed=ref(false)
const links=computed(()=>props.admin?[
 ['/admin/dashboard','数据看板',DataAnalysis],['/admin/reviews','审核中心',DocumentChecked],['/admin/wallpapers','壁纸管理',Picture],['/admin/categories','分类与标签',Collection],['/admin/users','用户管理',User],['/admin/comments','评论管理',ChatDotRound],['/admin/reports','举报处理',Flag]
]:[['/user/profile','个人资料',User],...(!s.isAdmin?[['/user/upload','创作者中心',Upload],['/user/works','我的作品',Picture]]:[]),['/user/favorites','我的收藏',Star],['/user/downloads','我的下载',Download]])
async function reset(){await attempt(async()=>{await confirmAction('清除本机所有演示修改并恢复初始数据？');await s.reset();router.push('/')},'演示数据已重置')}
function logout(){s.signOut();router.push('/')}
</script>
<template>
 <div class="workspace" :class="{collapsed}">
  <aside class="workspace-side">
   <div class="side-brand"><Brand /></div>
   <div class="side-label">{{admin?'管理工作台':'个人工作台'}}</div>
   <nav class="side-nav">
    <router-link v-for="[path,label,icon] in links" :key="path" :to="path" :title="label" :class="{selected:route.path===path||(path==='/user/works'&&route.path.startsWith('/user/edit'))}">
     <el-icon><component :is="icon"/></el-icon><span>{{label}}</span><b v-if="path==='/admin/reviews'&&s.db.wallpapers.some(w=>w.status==='pending')" class="side-badge">{{s.db.wallpapers.filter(w=>w.status==='pending').length}}</b>
    </router-link>
   </nav>
   <div class="side-bottom"><button @click="router.push('/')"><el-icon><Back /></el-icon><span>返回画廊</span></button><button v-if="useMock" @click="reset"><el-icon><Refresh /></el-icon><span>重置演示数据</span></button></div>
  </aside>
  <div class="workspace-main">
   <header class="workspace-top"><div class="crumb"><button class="icon-button" @click="collapsed=!collapsed" aria-label="折叠菜单"><el-icon><component :is="collapsed?Expand:Fold"/></el-icon></button><span>{{admin?'管理后台':'个人中心'}}</span><el-icon><ArrowRight /></el-icon><b>{{route.meta.title}}</b></div>
    <div class="workspace-account"><router-link to="/" class="text-link"><el-icon><House /></el-icon> 返回前台</router-link><Avatar :user="s.currentUser"/><span>{{s.currentUser?.nickname}}</span><button class="icon-button" @click="logout" title="退出登录"><el-icon><SwitchButton /></el-icon></button></div>
   </header>
   <main class="workspace-content"><slot /></main>
  </div>
 </div>
</template>