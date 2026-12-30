<template>
  <div class="auth-page">
    <div class="auth-art-panel">
      <div class="auth-art-bg" :style="{ backgroundImage: bgStyle }"></div>
      <div class="auth-art-scrim"></div>
      <div class="auth-art-content">
        <router-link to="/" class="auth-back-logo">
          <BrandLogo subtitle="AI DESKTOP GALLERY" />
        </router-link>
        <div class="auth-art-copy">
          <h2>光影流转，<br />收藏属于你的桌面宇宙</h2>
          <p>登录后即可上传原创 4K 横屏壁纸、体验 AI 智能识别标注、同步收藏与下载记录。</p>
        </div>
        <div class="auth-art-foot">精选本地矢量艺术图库 · 无需外链即可流畅演示</div>
      </div>
    </div>

    <div class="auth-form-panel">
      <div class="auth-card">
        <div class="auth-card-head">
          <h1>欢迎回来</h1>
          <p>登录你的「拾光壁纸」账号</p>
        </div>

        <el-form
          ref="formRef"
          :model="form"
          :rules="rules"
          label-position="top"
          @submit.prevent="handleLogin"
        >
          <el-form-item label="用户名" prop="username">
            <el-input
              v-model="form.username"
              size="large"
              placeholder="请输入用户名"
              prefix-icon="User"
              clearable
            />
          </el-form-item>

          <el-form-item label="密码" prop="password">
            <el-input
              v-model="form.password"
              type="password"
              size="large"
              placeholder="请输入密码"
              prefix-icon="Lock"
              show-password
              @keydown.enter="handleLogin"
            />
          </el-form-item>

          <el-alert
            v-if="errorMsg"
            type="error"
            :title="errorMsg"
            :closable="false"
            show-icon
            class="auth-error"
          />

          <el-button
            type="primary"
            size="large"
            class="auth-submit-btn"
            :loading="loading"
            native-type="submit"
          >
            登录
          </el-button>
        </el-form>

        <!-- Quick Demo Accounts -->
        <div class="demo-accounts">
          <div class="demo-title">演示账号快捷填充</div>
          <div class="demo-list">
            <button type="button" class="demo-chip" @click="fillAccount('admin', '123456')">
              <span class="badge is-admin">管理员</span>
              <span class="cred">admin / 123456</span>
            </button>
            <button type="button" class="demo-chip" @click="fillAccount('creator', '123456')">
              <span class="badge is-user">创作者</span>
              <span class="cred">creator / 123456</span>
            </button>
            <button type="button" class="demo-chip" @click="fillAccount('shenmo', '123456')">
              <span class="badge is-disabled">禁用演示</span>
              <span class="cred">shenmo / 123456</span>
            </button>
          </div>
        </div>

        <div class="auth-footer-link">
          还没有账号？
          <router-link to="/register" class="link-gold">立即注册</router-link>
          <span class="sep">·</span>
          <router-link to="/" class="link-muted">先逛逛画廊</router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import BrandLogo from '@/components/BrandLogo.vue'
import { useUserStore } from '@/stores/user'
import { ARTWORKS } from '@/mock/artworks'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const formRef = ref(null)
const loading = ref(false)
const errorMsg = ref('')

const form = reactive({
  username: '',
  password: ''
})

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }]
}

const bgStyle = computed(() => `url("${ARTWORKS.auroraLake}")`)

function fillAccount(username, password) {
  form.username = username
  form.password = password
  errorMsg.value = ''
}

async function handleLogin() {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  loading.value = true
  errorMsg.value = ''
  try {
    const user = await userStore.login({
      username: form.username,
      password: form.password
    })
    ElMessage.success(`欢迎回来，${user.nickname}`)
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : ''
    if (redirect && !redirect.startsWith('/login')) {
      if (redirect.startsWith('/admin') && user.role !== 'admin') {
        router.push('/')
      } else {
        router.push(redirect)
      }
    } else if (user.role === 'admin') {
      router.push('/admin/dashboard')
    } else {
      router.push('/')
    }
  } catch (err) {
    errorMsg.value = err.message || '登录失败，请重试'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.auth-page {
  min-height: 100vh;
  display: grid;
  grid-template-columns: 1.15fr 1fr;
  background: var(--sg-bg-base);
}

@media (max-width: 980px) {
  .auth-page {
    grid-template-columns: 1fr;
  }
  .auth-art-panel {
    display: none;
  }
}

.auth-art-panel {
  position: relative;
  overflow: hidden;
  border-right: 1px solid var(--sg-border-subtle);
}

.auth-art-bg {
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: center;
  transform: scale(1.03);
}

.auth-art-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(160deg, rgba(7, 13, 27, 0.72) 0%, rgba(11, 16, 32, 0.42) 50%, rgba(7, 12, 24, 0.92) 100%);
}

.auth-art-content {
  position: relative;
  z-index: 2;
  height: 100%;
  padding: 40px 48px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.auth-art-copy h2 {
  margin: 0;
  font-size: 38px;
  line-height: 1.24;
  color: #f8fafc;
}

.auth-art-copy p {
  margin: 16px 0 0;
  max-width: 440px;
  font-size: 15px;
  color: rgba(226, 232, 240, 0.85);
}

.auth-art-foot {
  font-size: 12px;
  color: rgba(203, 213, 225, 0.65);
}

.auth-form-panel {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 32px;
}

.auth-card {
  width: 100%;
  max-width: 420px;
}

.auth-card-head {
  margin-bottom: 28px;
}

.auth-card-head h1 {
  margin: 0;
  font-size: 28px;
  font-weight: 700;
  color: var(--sg-text-primary);
}

.auth-card-head p {
  margin: 8px 0 0;
  color: var(--sg-text-muted);
}

.auth-error {
  margin-bottom: 16px;
}

.auth-submit-btn {
  width: 100%;
  height: 44px;
  font-size: 15px;
  margin-top: 4px;
}

.demo-accounts {
  margin-top: 26px;
  padding: 14px;
  border-radius: var(--sg-radius-md);
  background: rgba(20, 29, 52, 0.65);
  border: 1px solid var(--sg-border);
}

.demo-title {
  font-size: 12px;
  color: var(--sg-text-muted);
  margin-bottom: 10px;
}

.demo-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.demo-chip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid var(--sg-border-subtle);
  background: rgba(11, 16, 32, 0.65);
  color: var(--sg-text-secondary);
  cursor: pointer;
  transition: all var(--sg-transition);
}

.demo-chip:hover {
  border-color: var(--sg-gold-border);
  color: var(--sg-text-primary);
}

.demo-chip .badge {
  font-size: 11px;
  font-weight: 600;
  padding: 1px 8px;
  border-radius: 999px;
}

.demo-chip .badge.is-admin {
  color: var(--sg-gold);
  background: var(--sg-gold-soft);
}

.demo-chip .badge.is-user {
  color: var(--sg-cyan);
  background: var(--sg-cyan-soft);
}

.demo-chip .badge.is-disabled {
  color: var(--sg-danger);
  background: rgba(240, 110, 122, 0.14);
}

.demo-chip .cred {
  font-family: var(--sg-font-mono);
  font-size: 12px;
}

.auth-footer-link {
  margin-top: 22px;
  text-align: center;
  font-size: 13px;
  color: var(--sg-text-muted);
}

.link-gold {
  color: var(--sg-gold);
  font-weight: 600;
}

.link-muted {
  color: var(--sg-text-secondary);
}

.sep {
  margin: 0 8px;
  color: var(--sg-text-dim);
}
</style>
