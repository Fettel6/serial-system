<script setup>
import { computed, ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { clearToken, getToken } from './auth'
import { applyThemeVars, fetchPublicSettings, loadSettings } from './settings'

const route = useRoute()
const router = useRouter()

const isAdminRoute = computed(() => route.path.startsWith('/admin'))
const isLoggedIn = computed(() => !!getToken())

const settings = ref(loadSettings())

applyThemeVars(settings.value)

onMounted(() => {
  fetchPublicSettings().catch(() => {
    // 网络/后端不可用时，仍使用本地缓存值
  })
})

window.addEventListener('settings-change', (e) => {
  settings.value = e?.detail || loadSettings()
  applyThemeVars(settings.value)
})

function logout() {
  clearToken()
  router.push('/admin/login')
}
</script>

<template>
  <header class="topbar">
    <div class="container topbar-inner">
      <div class="brand">{{ settings.siteTitle }}</div>
      <div class="links">
        <router-link to="/" class="link">用户查询</router-link>
        <router-link v-if="isLoggedIn" to="/admin" class="link">管理后台</router-link>
        <router-link v-else to="/admin/login" class="link">管理员登录</router-link>
        <button v-if="isAdminRoute && isLoggedIn" class="btn-link" @click="logout">退出</button>
      </div>
    </div>
  </header>

  <main class="main">
    <div class="container">
      <router-view />
    </div>
  </main>

  <footer class="footer">
    <div class="container footer-inner">
      {{ settings.copyright }}
    </div>
  </footer>
</template>

<style scoped>
.container {
  width: 1126px;
  max-width: 100%;
  margin: 0 auto;
  text-align: left;
}
.topbar {
  display: flex;
  padding: 12px 16px;
  border-bottom: 1px solid #eee;
}
.topbar-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
}
.brand {
  font-weight: 700;
}
.links {
  display: flex;
  gap: 12px;
  align-items: center;
}
.link {
  text-decoration: none;
}
.btn-link {
  cursor: pointer;
  border: none;
  background: transparent;
  padding: 0;
  color: var(--accent);
}
.main {
  padding: 16px 16px 28px;
  flex: 1 1 auto;
}

.footer {
  border-top: 1px solid #eee;
  padding: 16px 0 24px;
  color: #666;
  font-size: 14px;
}
.footer-inner {
  text-align: center;
}
</style>
