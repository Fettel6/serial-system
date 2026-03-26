<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { adminLogin } from '../api/serialApi'
import { setToken } from '../auth'

const router = useRouter()

const username = ref('')
const password = ref('')
const loading = ref(false)
const error = ref('')

async function onLogin() {
  error.value = ''
  loading.value = true
  try {
    const data = await adminLogin({ username: username.value.trim(), password: password.value })
    setToken(data.token)
    router.push('/admin')
  } catch (e) {
    error.value = e?.message || '登录失败'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <section class="page">
    <h2>管理员登录</h2>
    <div class="form">
      <div class="item">
        <label>用户名</label>
        <input
          v-model="username"
          class="input"
          placeholder="请输入用户名（默认 admin）"
          autocomplete="off"
          spellcheck="false"
          autocapitalize="none"
          data-lpignore="true"
        />
      </div>
      <div class="item">
        <label>密码</label>
        <input
          v-model="password"
          class="input"
          type="password"
          placeholder="请输入密码（默认 123456）"
          autocomplete="new-password"
          data-lpignore="true"
        />
      </div>
      <button class="btn" :disabled="loading" @click="onLogin">
        {{ loading ? '登录中...' : '登录' }}
      </button>
      <div v-if="error" class="error">{{ error }}</div>
    </div>
  </section>
</template>

<style scoped>
.page {
  max-width: 520px;
  margin: 6px auto 0;
}
.form {
  margin-top: 12px;
  padding: 16px;
  border: 1px solid #eee;
  border-radius: 10px;
}
.item {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 12px;
}
label {
  color: #666;
}
.input {
  padding: 10px 12px;
  border: 1px solid #d9d9d9;
  border-radius: 8px;
}
.btn {
  width: 100%;
  padding: 10px 14px;
  border-radius: 8px;
  border: none;
  background: #1677ff;
  color: #fff;
  cursor: pointer;
}
.btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}
.error {
  margin-top: 12px;
  color: #d4380d;
}
</style>

