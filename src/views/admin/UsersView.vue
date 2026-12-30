<template>
  <div class="users-page">
    <div class="sg-page-header">
      <div>
        <h1 class="sg-page-title">用户管理</h1>
        <p class="sg-page-desc">管理平台账号角色与启停状态；admin 受保护不可禁用、降级或删除；仅普通用户角色可上传壁纸</p>
      </div>
      <el-button type="primary" @click="openDialog()">
        <el-icon><Plus /></el-icon>
        <span>新增用户</span>
      </el-button>
    </div>

    <div class="sg-filter-bar">
      <el-input
        v-model="query.q"
        placeholder="搜索用户名、昵称或邮箱"
        clearable
        style="width: 240px"
        @keydown.enter="onSearch"
        @clear="onSearch"
      />
      <el-select v-model="query.role" placeholder="全部角色" clearable style="width: 130px" @change="onSearch">
        <el-option label="管理员" value="admin" />
        <el-option label="普通用户" value="user" />
      </el-select>
      <el-select v-model="query.status" placeholder="全部状态" clearable style="width: 130px" @change="onSearch">
        <el-option label="正常" value="active" />
        <el-option label="已禁用" value="disabled" />
      </el-select>
      <el-button type="primary" @click="onSearch">筛选</el-button>
      <el-button @click="resetQuery">重置</el-button>
    </div>

    <div class="sg-panel">
      <el-table v-loading="loading" :data="items" empty-text="暂无匹配用户">
        <el-table-column label="用户" min-width="200">
          <template #default="{ row }">
            <div class="user-cell">
              <span
                class="sg-avatar-circle"
                style="width: 34px; height: 34px; font-size: 13px"
                :style="{ backgroundColor: row.avatarColor || '#58E0C2' }"
              >
                {{ row.avatarText || row.nickname.slice(0, 1) }}
              </span>
              <div>
                <div class="u-nick">{{ row.nickname }}</div>
                <div class="u-name">@{{ row.username }}</div>
              </div>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="email" label="邮箱" min-width="180" />

        <el-table-column label="角色" width="110">
          <template #default="{ row }">
            <el-tag :type="row.role === 'admin' ? 'warning' : 'success'" size="small" effect="plain">
              {{ row.role === 'admin' ? '管理员' : '普通用户' }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 'active' ? 'success' : 'danger'" size="small" effect="dark">
              {{ row.status === 'active' ? '正常' : '已禁用' }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="上传数" width="90">
          <template #default="{ row }">
            <span class="sg-tabular">{{ row.uploadCount || 0 }}</span>
          </template>
        </el-table-column>

        <el-table-column label="加入时间" width="130">
          <template #default="{ row }">
            <span class="sg-tabular">{{ formatDate(row.createdAt) }}</span>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="250" fixed="right">
          <template #default="{ row }">
            <el-button size="small" link type="primary" @click="openDialog(row)">编辑</el-button>
            <el-button
              size="small"
              link
              :type="row.status === 'active' ? 'warning' : 'success'"
              :disabled="row.username === 'admin'"
              @click="toggleStatus(row)"
            >
              {{ row.status === 'active' ? '禁用' : '启用' }}
            </el-button>
            <el-button size="small" link type="primary" @click="handleResetPwd(row)">重置密码</el-button>
            <el-button
              size="small"
              link
              type="danger"
              :disabled="row.username === 'admin'"
              @click="handleDelete(row)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <div v-if="total > query.pageSize" class="sg-pagination-wrap">
        <el-pagination
          v-model:current-page="query.page"
          :page-size="query.pageSize"
          :total="total"
          background
          layout="prev, pager, next, total"
          @current-change="fetchUsers"
        />
      </div>
    </div>

    <!-- Add/Edit User Dialog -->
    <el-dialog v-model="dialogVisible" :title="form.id ? '编辑用户' : '新增用户'" width="460px">
      <el-form ref="formRef" :model="form" :rules="rules" label-position="top">
        <el-form-item label="用户名" prop="username">
          <el-input v-model="form.username" :disabled="Boolean(form.id)" placeholder="4~20位字母数字下划线" />
        </el-form-item>
        <el-form-item label="昵称" prop="nickname">
          <el-input v-model="form.nickname" placeholder="显示昵称" />
        </el-form-item>
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="form.email" placeholder="example@shiguang.art" />
        </el-form-item>
        <el-form-item v-if="!form.id" label="初始密码（仅演示）" prop="password">
          <el-input v-model="form.password" type="password" show-password placeholder="默认 123456" />
        </el-form-item>
        <el-form-item label="角色">
          <el-radio-group v-model="form.role" :disabled="form.username === 'admin'">
            <el-radio value="user">普通用户（可上传）</el-radio>
            <el-radio value="admin">管理员</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="账号状态">
          <el-radio-group v-model="form.status" :disabled="form.username === 'admin'">
            <el-radio value="active">正常</el-radio>
            <el-radio value="disabled">禁用</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="saveUser">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useAdminStore } from '@/stores/admin'
import { formatDate } from '@/utils/format'

const adminStore = useAdminStore()

const loading = ref(true)
const items = ref([])
const total = ref(0)

const query = reactive({ q: '', role: '', status: '', page: 1, pageSize: 10 })

const dialogVisible = ref(false)
const saving = ref(false)
const formRef = ref(null)
const form = reactive({
  id: null,
  username: '',
  nickname: '',
  email: '',
  password: '',
  role: 'user',
  status: 'active'
})

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  nickname: [{ required: true, message: '请输入昵称', trigger: 'blur' }],
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '邮箱格式不正确', trigger: 'blur' }
  ]
}

async function fetchUsers() {
  loading.value = true
  try {
    const res = await adminStore.getUsers({ ...query })
    items.value = res.items
    total.value = res.total
  } finally {
    loading.value = false
  }
}

function onSearch() {
  query.page = 1
  fetchUsers()
}

function resetQuery() {
  query.q = ''
  query.role = ''
  query.status = ''
  query.page = 1
  fetchUsers()
}

function openDialog(row = null) {
  form.id = row ? row.id : null
  form.username = row ? row.username : ''
  form.nickname = row ? row.nickname : ''
  form.email = row ? row.email : ''
  form.password = row ? '' : '123456'
  form.role = row ? row.role : 'user'
  form.status = row ? row.status : 'active'
  dialogVisible.value = true
}

async function saveUser() {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  saving.value = true
  try {
    if (form.id) {
      await adminStore.updateUser(form.id, {
        nickname: form.nickname,
        email: form.email,
        role: form.role,
        status: form.status
      })
      ElMessage.success('用户信息已更新')
    } else {
      await adminStore.createUser({ ...form })
      ElMessage.success('新用户已创建')
    }
    dialogVisible.value = false
    fetchUsers()
  } catch (err) {
    ElMessage.error(err.message || '操作失败')
  } finally {
    saving.value = false
  }
}

async function toggleStatus(row) {
  const next = row.status === 'active' ? 'disabled' : 'active'
  const label = next === 'disabled' ? '禁用' : '启用'
  try {
    await ElMessageBox.confirm(`确认${label}用户「${row.nickname} (@${row.username})」吗？`, `${label}账号`, {
      type: 'warning',
      confirmButtonText: `确认${label}`,
      cancelButtonText: '取消'
    })
    await adminStore.updateUser(row.id, { status: next })
    ElMessage.success(`已${label}该用户`)
    fetchUsers()
  } catch (err) {
    if (err && err.message) ElMessage.error(err.message)
  }
}

async function handleResetPwd(row) {
  try {
    await ElMessageBox.confirm(`将用户「${row.nickname}」的密码重置为演示默认密码 123456？`, '重置密码', {
      type: 'info',
      confirmButtonText: '确认重置',
      cancelButtonText: '取消'
    })
    await adminStore.resetUserPassword(row.id, '123456')
    ElMessage.success('密码已重置为 123456')
  } catch {
    // cancelled
  }
}

async function handleDelete(row) {
  if (row.uploadCount > 0) {
    ElMessage.warning(`该用户名下还有 ${row.uploadCount} 张壁纸作品，请先处理关联数据后再删除`)
    return
  }
  try {
    await ElMessageBox.confirm(`确认删除用户「${row.nickname}」吗？`, '删除用户', {
      type: 'warning',
      confirmButtonText: '确认删除',
      cancelButtonText: '取消'
    })
    await adminStore.deleteUser(row.id)
    ElMessage.success('用户已删除')
    fetchUsers()
  } catch (err) {
    if (err && err.message) ElMessage.error(err.message)
  }
}

onMounted(fetchUsers)
</script>

<style scoped>
.user-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}

.u-nick {
  font-size: 14px;
  font-weight: 500;
  color: var(--sg-text-primary);
}

.u-name {
  font-size: 12px;
  color: var(--sg-text-dim);
  font-family: var(--sg-font-mono);
}
</style>
