<template>
  <div class="auth-page">
    <div class="auth-art-panel">
      <div class="auth-art-bg" :style="{ backgroundImage: bgStyle }"></div>
      <div class="auth-art-scrim"></div>
      <div class="auth-art-content">
        <router-link to="/">
          <BrandLogo subtitle="AI DESKTOP GALLERY" />
        </router-link>
        <div class="auth-art-copy">
          <h2>加入拾光创作者社区</h2>
          <p>分享你镜头下或灵感绘制的高清横屏桌面作品，与热爱极简与美学的人们相遇。</p>
        </div>
        <div class="auth-art-foot">注册默认分配普通用户（创作者）角色</div>
      </div>
    </div>

    <div class="auth-form-panel">
      <div class="auth-card">
        <div class="auth-card-head">
          <h1>创建账号</h1>
          <p>几秒钟即可开启你的壁纸收藏与创作之旅</p>
        </div>

        <el-form
          ref="formRef"
          :model="form"
          :rules="rules"
          label-position="top"
          @submit.prevent="handleRegister"
        >
          <el-form-item label="用户名（登录账号）" prop="username">
            <el-input v-model="form.username" placeholder="4~20位字母、数字或下划线" />
          </el-form-item>

          <el-form-item label="昵称" prop="nickname">
            <el-input v-model="form.nickname" placeholder="展示在作品卡片上的作者名" />
          </el-form-item>

          <el-form-item label="电子邮箱" prop="email">
            <el-input v-model="form.email" placeholder="example@shiguang.art" />
          </el-form-item>

          <el-form-item label="设置密码" prop="password">
            <el-input v-model="form.password" type="password" show-password placeholder="至少 6 位字符" />
          </el-form-item>

          <el-form-item label="确认密码" prop="confirmPassword">
            <el-input v-model="form.confirmPassword" type="password" show-password placeholder="再次输入密码" />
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
            立即注册
          </el-button>
        </el-form>

        <div class="auth-footer-link">
          已有账号？
          <router-link to="/login" class="link-gold">直接登录</router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import BrandLogo from '@/components/BrandLogo.vue'
import { useUserStore } from '@/stores/user'
import { ARTWORKS } from '@/mock/artworks'

const router = useRouter()
const userStore = useUserStore()

const formRef = ref(null)
const loading = ref(false)
const errorMsg = ref('')

const bgStyle = computed(() => `url("${ARTWORKS.starryPeak}")`)

const form = reactive({
  username: '',
  nickname: '',
  email: '',
  password: '',
  confirmPassword: ''
})

const rules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { pattern: /^[a-zA-Z0-9_]{4,20}$/, message: '需为 4~20 位字母、数字或下划线', trigger: 'blur' }
  ],
  nickname: [
    { required: true, message: '请输入昵称', trigger: 'blur' },
    { min: 2, max: 16, message: '昵称长度为 2~16 个字符', trigger: 'blur' }
  ],
  email: [
    { required: true, message: '请输入邮箱地址', trigger: 'blur' },
    { type: 'email', message: '请输入正确的邮箱格式', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请设置密码', trigger: 'blur' },
    { min: 6, max: 32, message: '密码长度需为 6~32 位', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, message: '请再次输入密码', trigger: 'blur' },
    {
      validator: (_rule, val, cb) => {
        if (val !== form.password) cb(new Error('两次输入的密码不一致'))
        else cb()
      },
      trigger: 'blur'
    }
  ]
}

async function handleRegister() {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  loading.value = true
  errorMsg.value = ''
  try {
    await userStore.register({
      username: form.username,
      nickname: form.nickname,
      email: form.email,
      password: form.password
    })
    ElMessage.success('注册成功，已自动登录')
    router.push('/')
  } catch (err) {
    errorMsg.value = err.message || '注册失败'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.auth-page {
  min-height: 100vh;
  display: grid;
  grid-template-columns: 1.1fr 1fr;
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
}

.auth-art-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(160deg, rgba(7, 13, 27, 0.72) 0%, rgba(11, 16, 32, 0.48) 55%, rgba(7, 12, 24, 0.94) 100%);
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
  font-size: 36px;
  color: #f8fafc;
}

.auth-art-copy p {
  margin: 14px 0 0;
  max-width: 420px;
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
  padding: 36px 32px;
}

.auth-card {
  width: 100%;
  max-width: 430px;
}

.auth-card-head {
  margin-bottom: 22px;
}

.auth-card-head h1 {
  margin: 0;
  font-size: 26px;
  color: var(--sg-text-primary);
}

.auth-card-head p {
  margin: 6px 0 0;
  color: var(--sg-text-muted);
}

.auth-error {
  margin-bottom: 14px;
}

.auth-submit-btn {
  width: 100%;
  height: 44px;
  font-size: 15px;
  margin-top: 6px;
}

.auth-footer-link {
  margin-top: 20px;
  text-align: center;
  font-size: 13px;
  color: var(--sg-text-muted);
}

.link-gold {
  color: var(--sg-gold);
  font-weight: 600;
}
</style>
