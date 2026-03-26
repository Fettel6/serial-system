<script setup>
import { ref } from 'vue'
import { userQuerySerial } from '../api/serialApi'
import { loadSettings } from '../settings'

const settings = ref(loadSettings())
window.addEventListener('settings-change', (e) => {
  settings.value = e?.detail || loadSettings()
})

const serialNumber = ref('')
const loading = ref(false)
const error = ref('')

const result = ref(null)

async function onQuery() {
  error.value = ''
  result.value = null

  const sn = serialNumber.value.trim()
  if (!sn) {
    error.value = '请输入序列号'
    return
  }

  loading.value = true
  try {
    const data = await userQuerySerial(sn)
    result.value = data
  } catch (e) {
    error.value = e?.message || '查询失败'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <section class="page">
    <div class="hero">
      <img v-if="settings.logoUrl" :src="settings.logoUrl" class="logo-img" alt="LOGO" />
      <div v-else class="logo" aria-hidden="true">SN</div>
      <div class="hero-title">{{ settings.siteTitle }}</div>
      <div class="hero-subtitle">序列号查询</div>
    </div>

    <div class="form-row">
      <div class="form-inner">
        <input
          v-model="serialNumber"
          class="input"
          placeholder="请输入序列号（例如 SN_001）"
          @keyup.enter="onQuery"
        />
        <button class="btn" :disabled="loading" @click="onQuery">
          {{ loading ? '查询中...' : '查询' }}
        </button>
      </div>
    </div>

    <div v-if="error" class="error">{{ error }}</div>

    <div v-if="result" class="card">
      <div class="row">
        <div class="label">真实性</div>
        <div class="value">
          <span v-if="result.authenticity" class="good">真</span>
          <span v-else class="bad">假</span>
        </div>
      </div>

      <div class="row">
        <div class="label">序列号</div>
        <div class="value">{{ result.serial?.serial_number || result.serial_number }}</div>
      </div>

      <template v-if="result.authenticity">
        <div class="row">
          <div class="label">激活时间</div>
          <div class="value">{{ result.serial.activation_time }}</div>
        </div>
        <div class="row">
          <div class="label">状态</div>
          <div class="value">{{ result.serial.status }}</div>
        </div>
        <div class="row">
          <div class="label">持有者名字</div>
          <div class="value">{{ result.serial.holder_name }}</div>
        </div>
      </template>
    </div>
  </section>
</template>

<style scoped>
.page {
  max-width: 760px;
  margin: 0 auto;
}
.hero {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  margin-top: 6px;
  flex-direction: column;
}
.logo {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  color: #fff;
  background: var(--accent);
}
.logo-img {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  object-fit: cover;
  background: var(--accent);
}
.hero-title {
  font-size: 22px;
  font-weight: 700;
}
.hero-subtitle {
  color: #666;
  font-size: 16px;
  font-weight: 500;
}
.form-row {
  display: flex;
  gap: 12px;
  margin-top: 12px;
  align-items: center;
  justify-content: center;
}
.form-inner {
  width: 100%;
  max-width: 640px;
  display: flex;
  gap: 12px;
}
.input {
  flex: 1;
  min-width: 0;
  padding: 10px 12px;
  border: 1px solid #d9d9d9;
  border-radius: 8px;
}
.btn {
  padding: 10px 16px;
  border-radius: 8px;
  border: none;
  background: var(--accent);
  color: #fff;
  cursor: pointer;
  min-width: 96px;
}
.btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}
.error {
  margin-top: 12px;
  color: #d4380d;
}
.card {
  margin-top: 16px;
  padding: 14px;
  border: 1px solid #eee;
  border-radius: 10px;
}
.row {
  display: flex;
  gap: 12px;
  justify-content: space-between;
  padding: 8px 0;
}
.label {
  color: #666;
}
.good {
  color: #16a34a;
  font-weight: 700;
}
.bad {
  color: #dc2626;
  font-weight: 700;
}
</style>

