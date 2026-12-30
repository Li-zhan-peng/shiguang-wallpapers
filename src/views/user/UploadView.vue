<template>
  <div class="upload-page">
    <div class="sg-page-header">
      <div>
        <h1 class="sg-page-title">创作者上传</h1>
        <p class="sg-page-desc">提交原创横屏壁纸作品，经管理员审核通过后将展示在拾光画廊</p>
      </div>
      <router-link to="/user/works">
        <el-button>查看我的作品</el-button>
      </router-link>
    </div>

    <el-alert
      v-if="!userStore.canUpload"
      type="warning"
      show-icon
      :closable="false"
      class="role-alert"
      title="当前登录为管理员账号"
      description="按平台权限规则，仅普通用户（创作者）角色可上传壁纸。请使用 creator / 123456 登录后体验投稿流程。"
    />

    <WallpaperForm
      :categories="wallpaperStore.categories"
      :tags="wallpaperStore.tags"
      :submitting="submitting"
      :disabled="!userStore.canUpload"
      submit-text="提交审核"
      @submit="handleSubmit"
    />
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import WallpaperForm from '@/components/WallpaperForm.vue'
import { useUserStore } from '@/stores/user'
import { useWallpaperStore } from '@/stores/wallpaper'

const router = useRouter()
const userStore = useUserStore()
const wallpaperStore = useWallpaperStore()

const submitting = ref(false)

onMounted(() => {
  wallpaperStore.loadMeta()
})

async function handleSubmit(payload) {
  submitting.value = true
  try {
    await wallpaperStore.createWallpaper(payload)
    ElMessage.success('已提交，等待管理员审核')
    router.push('/user/works')
  } catch (err) {
    ElMessage.error(err.message || '提交失败')
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.role-alert {
  margin-bottom: 18px;
}
</style>
