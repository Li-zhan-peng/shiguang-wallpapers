<template>
  <div class="categories-page">
    <div class="sg-page-header">
      <div>
        <h1 class="sg-page-title">分类与标签管理</h1>
        <p class="sg-page-desc">维护壁纸美学分类与检索标签体系，删除仍有关联壁纸的分类时自动拦截保护</p>
      </div>
      <el-button type="primary" @click="activeTab === 'categories' ? openCatDialog() : openTagDialog()">
        <el-icon><Plus /></el-icon>
        <span>{{ activeTab === 'categories' ? '新增分类' : '新增标签' }}</span>
      </el-button>
    </div>

    <div class="sg-panel">
      <el-tabs v-model="activeTab">
        <!-- Tab 1: Categories -->
        <el-tab-pane label="壁纸分类" name="categories">
          <el-table :data="wallpaperStore.categories" empty-text="暂无分类">
            <el-table-column label="色彩标识" width="90">
              <template #default="{ row }">
                <span class="cat-swatch" :style="{ backgroundColor: row.color }" />
              </template>
            </el-table-column>

            <el-table-column prop="name" label="分类名称" width="160" />

            <el-table-column prop="description" label="描述" min-width="220">
              <template #default="{ row }">
                <span class="muted">{{ row.description || '—' }}</span>
              </template>
            </el-table-column>

            <el-table-column label="壁纸数量（已通过 / 全部）" width="190">
              <template #default="{ row }">
                <span class="sg-tabular">{{ row.approvedCount || 0 }} / {{ row.totalCount || 0 }}</span>
              </template>
            </el-table-column>

            <el-table-column label="操作" width="160" fixed="right">
              <template #default="{ row }">
                <el-button size="small" link type="primary" @click="openCatDialog(row)">编辑</el-button>
                <el-button size="small" link type="danger" @click="handleDeleteCat(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <!-- Tab 2: Tags -->
        <el-tab-pane label="标签管理" name="tags">
          <el-table :data="wallpaperStore.tags" empty-text="暂无标签">
            <el-table-column prop="id" label="ID" width="80" />
            <el-table-column label="标签名称" min-width="200">
              <template #default="{ row }">
                <el-tag effect="plain" type="success"># {{ row.name }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="使用次数" width="140">
              <template #default="{ row }">
                <span class="sg-tabular">{{ row.usageCount || 0 }} 张作品</span>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="180" fixed="right">
              <template #default="{ row }">
                <el-button size="small" link type="primary" @click="openTagDialog(row)">重命名</el-button>
                <el-button size="small" link type="danger" @click="handleDeleteTag(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </div>

    <!-- Category Dialog -->
    <el-dialog v-model="catDialogVisible" :title="catForm.id ? '编辑分类' : '新增分类'" width="440px">
      <el-form ref="catFormRef" :model="catForm" :rules="catRules" label-position="top">
        <el-form-item label="分类名称" prop="name">
          <el-input v-model="catForm.name" maxlength="12" placeholder="如：自然风光" />
        </el-form-item>
        <el-form-item label="主题点缀色">
          <div class="color-picks">
            <button
              v-for="c in catColorOptions"
              :key="c"
              type="button"
              class="pick-dot"
              :class="{ 'is-active': catForm.color === c }"
              :style="{ backgroundColor: c }"
              @click="catForm.color = c"
            />
          </div>
        </el-form-item>
        <el-form-item label="分类描述">
          <el-input v-model="catForm.description" type="textarea" :rows="2" maxlength="80" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="catDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="catSaving" @click="saveCategory">保存</el-button>
      </template>
    </el-dialog>

    <!-- Tag Dialog -->
    <el-dialog v-model="tagDialogVisible" :title="tagForm.id ? '重命名标签' : '新增标签'" width="400px">
      <el-form ref="tagFormRef" :model="tagForm" :rules="tagRules" label-position="top">
        <el-form-item label="标签名称" prop="name">
          <el-input v-model="tagForm.name" maxlength="12" placeholder="如：极光" @keydown.enter.prevent="saveTag" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="tagDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="tagSaving" @click="saveTag">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useWallpaperStore } from '@/stores/wallpaper'
import { useAdminStore } from '@/stores/admin'

const route = useRoute()
const wallpaperStore = useWallpaperStore()
const adminStore = useAdminStore()

const activeTab = ref(route.query.tab === 'tags' ? 'tags' : 'categories')

const catColorOptions = ['#58E0C2', '#F6C76A', '#6AA9F8', '#38BDF8', '#8B7AE8', '#F59E56', '#E05A6D', '#45D49C']
const catDialogVisible = ref(false)
const catSaving = ref(false)
const catFormRef = ref(null)
const catForm = reactive({ id: null, name: '', color: '#58E0C2', description: '' })
const catRules = { name: [{ required: true, message: '分类名称不能为空', trigger: 'blur' }] }

const tagDialogVisible = ref(false)
const tagSaving = ref(false)
const tagFormRef = ref(null)
const tagForm = reactive({ id: null, name: '' })
const tagRules = { name: [{ required: true, message: '标签名称不能为空', trigger: 'blur' }] }

onMounted(() => wallpaperStore.loadMeta(true))
watch(() => wallpaperStore.dataVersion, () => wallpaperStore.loadMeta(true))

function openCatDialog(row = null) {
  catForm.id = row ? row.id : null
  catForm.name = row ? row.name : ''
  catForm.color = row ? row.color : '#58E0C2'
  catForm.description = row ? row.description || '' : ''
  catDialogVisible.value = true
}

async function saveCategory() {
  const valid = await catFormRef.value.validate().catch(() => false)
  if (!valid) return
  catSaving.value = true
  try {
    if (catForm.id) {
      await adminStore.updateCategory(catForm.id, { ...catForm })
      ElMessage.success('分类已更新')
    } else {
      await adminStore.createCategory({ ...catForm })
      ElMessage.success('分类已创建')
    }
    catDialogVisible.value = false
  } catch (err) {
    ElMessage.error(err.message || '操作失败')
  } finally {
    catSaving.value = false
  }
}

async function handleDeleteCat(row) {
  if (row.totalCount > 0) {
    ElMessage.warning(`该分类下还有 ${row.totalCount} 张壁纸，无法删除`)
    return
  }
  try {
    await ElMessageBox.confirm(`确认删除分类「${row.name}」吗？`, '删除分类', {
      type: 'warning',
      confirmButtonText: '确认删除',
      cancelButtonText: '取消'
    })
    await adminStore.deleteCategory(row.id)
    ElMessage.success('分类已删除')
  } catch (err) {
    if (err && err.message) ElMessage.error(err.message)
  }
}

function openTagDialog(row = null) {
  tagForm.id = row ? row.id : null
  tagForm.name = row ? row.name : ''
  tagDialogVisible.value = true
}

async function saveTag() {
  const valid = await tagFormRef.value.validate().catch(() => false)
  if (!valid) return
  tagSaving.value = true
  try {
    if (tagForm.id) {
      await adminStore.updateTag(tagForm.id, { name: tagForm.name })
      ElMessage.success('标签已重命名，相关壁纸已同步更新')
    } else {
      await adminStore.createTag({ name: tagForm.name })
      ElMessage.success('标签已新增')
    }
    tagDialogVisible.value = false
  } catch (err) {
    ElMessage.error(err.message || '操作失败')
  } finally {
    tagSaving.value = false
  }
}

async function handleDeleteTag(row) {
  const msg = row.usageCount > 0
    ? `标签「${row.name}」正被 ${row.usageCount} 张壁纸使用，删除后会同步从这些壁纸中移除该标签，是否继续？`
    : `确认删除标签「${row.name}」吗？`
  try {
    await ElMessageBox.confirm(msg, '删除标签', {
      type: 'warning',
      confirmButtonText: '确认删除',
      cancelButtonText: '取消'
    })
    await adminStore.deleteTag(row.id)
    ElMessage.success('标签已删除')
  } catch {
    // cancelled
  }
}
</script>

<style scoped>
.cat-swatch {
  display: inline-block;
  width: 22px;
  height: 22px;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.25);
}

.muted {
  color: var(--sg-text-muted);
  font-size: 13px;
}

.color-picks {
  display: flex;
  gap: 10px;
}

.pick-dot {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  border: 2px solid transparent;
  cursor: pointer;
}

.pick-dot.is-active {
  border-color: #fff;
  box-shadow: 0 0 0 2px var(--sg-gold);
}
</style>
