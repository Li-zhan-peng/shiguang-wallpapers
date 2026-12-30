<template>
  <div class="profile-page">
    <div class="sg-page-header">
      <div>
        <h1 class="sg-page-title">个人资料</h1>
        <p class="sg-page-desc">管理你的创作者形象信息与登录密码</p>
      </div>
    </div>

    <!-- Identity Banner -->
    <div class="sg-panel profile-banner">
      <span
        class="sg-avatar-circle"
        style="width: 72px; height: 72px; font-size: 28px"
        :style="{ backgroundColor: profileForm.avatarColor }"
      >
        {{ profileForm.avatarText || userStore.displayName.slice(0, 1) }}
      </span>
      <div class="banner-meta">
        <div class="banner-name-row">
          <h2>{{ userStore.userInfo?.nickname }}</h2>
          <el-tag :type="userStore.isAdmin ? 'warning' : 'success'" size="small" effect="dark">
            {{ userStore.isAdmin ? '管理员' : '创作者 / 普通用户' }}
          </el-tag>
        </div>
        <div class="banner-sub">
          <span>用户名：{{ userStore.userInfo?.username }}</span>
          <span>·</span>
          <span>加入时间：{{ formatDate(userStore.userInfo?.createdAt) }}</span>
        </div>
        <p class="banner-bio">{{ userStore.userInfo?.bio || '这个人很懒，暂未填写简介。' }}</p>
      </div>
    </div>

    <div class="profile-grid">
      <!-- Edit Profile -->
      <div class="sg-panel">
        <h3 class="panel-title">编辑基本资料</h3>
        <el-form ref="profileRef" :model="profileForm" :rules="profileRules" label-position="top">
          <el-form-item label="头像底色与标识字">
            <div class="avatar-customizer">
              <div class="avatar-swatches">
                <button
                  v-for="color in avatarColors"
                  :key="color"
                  type="button"
                  class="swatch-btn"
                  :class="{ 'is-active': profileForm.avatarColor === color }"
                  :style="{ backgroundColor: color }"
                  @click="profileForm.avatarColor = color"
                />
              </div>
              <el-input
                v-model="profileForm.avatarText"
                maxlength="2"
                placeholder="字"
                style="width: 72px"
              />
            </div>
          </el-form-item>

          <el-form-item label="昵称" prop="nickname">
            <el-input v-model="profileForm.nickname" maxlength="16" />
          </el-form-item>

          <el-form-item label="邮箱" prop="email">
            <el-input v-model="profileForm.email" />
          </el-form-item>

          <el-form-item label="个人简介" prop="bio">
            <el-input v-model="profileForm.bio" type="textarea" :rows="3" maxlength="120" show-word-limit />
          </el-form-item>

          <el-button type="primary" :loading="savingProfile" @click="saveProfile">
            保存资料
          </el-button>
        </el-form>
      </div>

      <!-- Change Password -->
      <div class="sg-panel">
        <h3 class="panel-title">修改登录密码</h3>
        <el-form ref="pwdRef" :model="pwdForm" :rules="pwdRules" label-position="top">
          <el-form-item label="当前旧密码" prop="oldPassword">
            <el-input v-model="pwdForm.oldPassword" type="password" show-password placeholder="演示默认密码：123456" />
          </el-form-item>

          <el-form-item label="新密码" prop="newPassword">
            <el-input v-model="pwdForm.newPassword" type="password" show-password placeholder="至少 6 位" />
          </el-form-item>

          <el-form-item label="确认新密码" prop="confirmPassword">
            <el-input v-model="pwdForm.confirmPassword" type="password" show-password placeholder="再次输入新密码" />
          </el-form-item>

          <el-button type="primary" plain :loading="savingPwd" @click="savePassword">
            更新密码
          </el-button>
        </el-form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, watchEffect } from 'vue'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'
import { formatDate } from '@/utils/format'

const userStore = useUserStore()
const profileRef = ref(null)
const pwdRef = ref(null)
const savingProfile = ref(false)
const savingPwd = ref(false)

const avatarColors = ['#58E0C2', '#F6C76A', '#6AA9F8', '#F59E56', '#8B7AE8', '#45D49C', '#E05A6D']

const profileForm = reactive({
  nickname: '',
  email: '',
  bio: '',
  avatarColor: '#58E0C2',
  avatarText: ''
})

watchEffect(() => {
  const u = userStore.userInfo
  if (!u) return
  profileForm.nickname = u.nickname || ''
  profileForm.email = u.email || ''
  profileForm.bio = u.bio || ''
  profileForm.avatarColor = u.avatarColor || '#58E0C2'
  profileForm.avatarText = u.avatarText || (u.nickname || '').slice(0, 1)
})

const profileRules = {
  nickname: [{ required: true, min: 2, max: 16, message: '昵称需为 2~16 个字', trigger: 'blur' }],
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '邮箱格式不正确', trigger: 'blur' }
  ]
}

const pwdForm = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
})

const pwdRules = {
  oldPassword: [{ required: true, message: '请输入当前旧密码', trigger: 'blur' }],
  newPassword: [{ required: true, min: 6, message: '新密码至少 6 位', trigger: 'blur' }],
  confirmPassword: [
    { required: true, message: '请确认新密码', trigger: 'blur' },
    {
      validator: (_r, val, cb) => {
        if (val !== pwdForm.newPassword) cb(new Error('两次新密码输入不一致'))
        else cb()
      },
      trigger: 'blur'
    }
  ]
}

async function saveProfile() {
  const valid = await profileRef.value.validate().catch(() => false)
  if (!valid) return
  savingProfile.value = true
  try {
    await userStore.updateProfile({ ...profileForm })
    ElMessage.success('个人资料已保存')
  } catch (err) {
    ElMessage.error(err.message || '保存失败')
  } finally {
    savingProfile.value = false
  }
}

async function savePassword() {
  const valid = await pwdRef.value.validate().catch(() => false)
  if (!valid) return
  savingPwd.value = true
  try {
    await userStore.changePassword({
      oldPassword: pwdForm.oldPassword,
      newPassword: pwdForm.newPassword
    })
    pwdForm.oldPassword = ''
    pwdForm.newPassword = ''
    pwdForm.confirmPassword = ''
    pwdRef.value.resetFields()
    ElMessage.success('密码修改成功，下次登录生效')
  } catch (err) {
    ElMessage.error(err.message || '修改失败')
  } finally {
    savingPwd.value = false
  }
}
</script>

<style scoped>
.profile-banner {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-bottom: 20px;
}

.banner-meta {
  flex: 1;
  min-width: 0;
}

.banner-name-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.banner-name-row h2 {
  margin: 0;
  font-size: 20px;
  color: var(--sg-text-primary);
}

.banner-sub {
  margin-top: 4px;
  display: flex;
  gap: 8px;
  font-size: 12px;
  color: var(--sg-text-dim);
}

.banner-bio {
  margin: 8px 0 0;
  font-size: 13px;
  color: var(--sg-text-secondary);
}

.profile-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
}

@media (max-width: 960px) {
  .profile-grid {
    grid-template-columns: 1fr;
  }
}

.panel-title {
  margin: 0 0 18px;
  font-size: 16px;
  color: var(--sg-text-primary);
}

.avatar-customizer {
  display: flex;
  align-items: center;
  gap: 14px;
}

.avatar-swatches {
  display: flex;
  gap: 8px;
}

.swatch-btn {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  border: 2px solid transparent;
  cursor: pointer;
  transition: transform var(--sg-transition);
}

.swatch-btn:hover {
  transform: scale(1.1);
}

.swatch-btn.is-active {
  border-color: #fff;
  box-shadow: 0 0 0 2px var(--sg-gold);
}
</style>
