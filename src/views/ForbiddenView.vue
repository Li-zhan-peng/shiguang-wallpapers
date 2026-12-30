<template>
  <div class="forbidden-page">
    <div class="forbidden-card sg-glass-card">
      <div class="code">403</div>
      <h1>无权限访问该页面</h1>
      <p>管理后台仅限管理员账号访问。如果你拥有管理员账号，请切换账号登录后重试。</p>
      <div class="actions">
        <router-link to="/">
          <el-button type="primary">返回发现首页</el-button>
        </router-link>
        <router-link to="/login">
          <el-button>切换账号登录</el-button>
        </router-link>
      </div>
    </div>
  </div>
</template>

<style scoped>
.forbidden-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.forbidden-card {
  max-width: 460px;
  width: 100%;
  padding: 44px 36px;
  text-align: center;
}

.code {
  font-size: 64px;
  font-weight: 800;
  letter-spacing: 0.04em;
  background: linear-gradient(135deg, #f6c76a, #f06e7a);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  line-height: 1;
}

.forbidden-card h1 {
  margin: 14px 0 10px;
  font-size: 22px;
  color: var(--sg-text-primary);
}

.forbidden-card p {
  margin: 0 0 26px;
  font-size: 14px;
  color: var(--sg-text-muted);
}

.actions {
  display: flex;
  justify-content: center;
  gap: 12px;
}
</style>
