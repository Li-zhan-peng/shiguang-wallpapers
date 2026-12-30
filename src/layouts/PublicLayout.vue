<script setup>
import { computed,ref,onMounted } from 'vue'
import { useRoute,useRouter } from 'vue-router'
import { Search,ArrowDown,User,Upload,Star,Download,Setting,SwitchButton,Refresh,Grid,MagicStick,Monitor } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { useStudioStore } from '../stores/studio'
import { useMock } from '../api/request'
import { attempt,confirmAction,requireLogin } from '../utils/actions'
import Brand from '../components/Brand.vue'
import Avatar from '../components/Avatar.vue'
const s=useStudioStore(),route=useRoute(),router=useRouter()
const user=computed(()=>s.currentUser)
onMounted(()=>{if(route.query.notice==='permission')ElMessage.warning('该页面需要管理员权限')})
async function command(c){
 if(c==='logout'){s.signOut();router.push('/');ElMessage.success('已退出登录')}
 else if(c==='reset'){await attempt(async()=>{await confirmAction('将清除本机的所有演示修改，恢复初始数据。');await s.reset();router.push('/')},'演示数据已重置')}
 else router.push(c)
}
</script>
<template>
 <div class="public-shell">
  <header class="topbar"><div class="topbar-inner">
   <Brand />
   <nav class="main-nav" aria-label="主导航">
    <router-link to="/" :class="{active:route.path==='/'}"><el-icon><Monitor /></el-icon>发现壁纸</router-link>
    <router-link :to="{path:'/wallpapers',query:{panel:'categories'}}" :class="{active:route.query.panel==='categories'}"><el-icon><Grid /></el-icon>分类</router-link>
    <router-link :to="{path:'/wallpapers',query:{mode:'ai'}}" :class="{active:route.query.mode==='ai'}"><el-icon><MagicStick /></el-icon>AI 灵感搜索</router-link>
   </nav>
   <div class="nav-actions">
    <button v-if="useMock" class="icon-button reset-icon" title="重置演示数据" aria-label="重置演示数据" @click="command('reset')"><el-icon><Refresh /></el-icon></button>
    <router-link v-if="s.isAdmin" to="/admin/dashboard" class="button button-ghost small nav-upload">管理后台</router-link>
    <router-link v-else to="/user/upload" class="button button-ghost small nav-upload">投稿作品</router-link>
    <template v-if="!user"><router-link to="/login" class="nav-login">登录</router-link><router-link to="/register" class="button button-gold small">注册账号</router-link></template>
    <template v-else>
     <el-dropdown trigger="click" @command="command"><button class="account-button"><Avatar :user="user"/><span>{{user.nickname}}</span><el-icon><ArrowDown /></el-icon></button>
      <template #dropdown><el-dropdown-menu>
       <el-dropdown-item v-if="s.isAdmin" command="/admin/dashboard" :icon="Setting">管理后台</el-dropdown-item>
       <el-dropdown-item command="/user/profile" :icon="User">个人资料</el-dropdown-item>
       <el-dropdown-item v-if="!s.isAdmin" command="/user/upload" :icon="Upload">创作者中心</el-dropdown-item>
       <el-dropdown-item command="/user/favorites" :icon="Star">我的收藏</el-dropdown-item>
       <el-dropdown-item command="/user/downloads" :icon="Download">我的下载</el-dropdown-item>
       <el-dropdown-item divided command="logout" :icon="SwitchButton">退出登录</el-dropdown-item>
      </el-dropdown-menu></template>
     </el-dropdown>
    </template>
   </div>
  </div></header>
  <main><router-view /></main>
  <footer class="site-footer"><Brand/><span class="footer-tagline">为桌面收藏每一刻灵感</span><span class="footer-note">lumiwall · 桌面艺术画廊</span></footer>
 </div>
</template>
