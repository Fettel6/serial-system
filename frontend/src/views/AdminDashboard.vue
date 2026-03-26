<script setup>
import { computed, onMounted, ref } from 'vue'
import { adminCreateSerial, adminDeleteSerial, adminListSerials, adminUpdateSerialStatus } from '../api/serialApi'
import { clearToken, getToken } from '../auth'
import { useRouter } from 'vue-router'
import { adminSaveSettings, adminUploadLogo, loadSettings } from '../settings'

const router = useRouter()
const token = ref(getToken())

const addForm = ref({
  serial_number: '',
  holder_name: '',
  status: '生效',
})

const addLoading = ref(false)
const addError = ref('')

const list = ref([])
const total = ref(0)
const loading = ref(false)

const page = ref(1)
const pageSize = ref(10)
const statusFilter = ref('')
const keyword = ref('')

const opError = ref('')
const opLoading = ref(false)

const settingsForm = ref(loadSettings())
const logoFile = ref(null)
const logoLocalPreviewUrl = ref('')
const logoUploading = ref(false)
const logoError = ref('')

const logoPreviewUrl = computed(() => logoLocalPreviewUrl.value || settingsForm.value.logoUrl || '')

function onLogout() {
  clearToken()
  token.value = null
  router.push('/admin/login')
}

async function onSaveSettings() {
  if (!token.value) return
  logoError.value = ''

  const { themeColor, siteTitle, copyright } = settingsForm.value || {}
  const payload = {
    themeColor: String(themeColor || '').trim(),
    siteTitle: String(siteTitle || '').trim(),
    copyright: String(copyright || '').trim(),
  }

  // 至少有一个字段需要有效
  if (!payload.themeColor && !payload.siteTitle && !payload.copyright) return

  await adminSaveSettings(token.value, payload)
}

function onLogoFileChange(e) {
  logoError.value = ''
  const file = e?.target?.files?.[0]
  if (!file) {
    logoFile.value = null
    logoLocalPreviewUrl.value = ''
    return
  }

  const isJpgPng = file.type === 'image/png' || file.type === 'image/jpeg'
  if (!isJpgPng) {
    logoError.value = '仅支持上传 jpg/png 图片'
    return
  }
  const maxSize = 10 * 1024 * 1024
  if (file.size > maxSize) {
    logoError.value = '图片大小不能超过 10MB'
    return
  }

  logoFile.value = file
  if (logoLocalPreviewUrl.value) URL.revokeObjectURL(logoLocalPreviewUrl.value)
  logoLocalPreviewUrl.value = URL.createObjectURL(file)
}

async function onUploadLogo() {
  if (!token.value) return
  if (!logoFile.value) {
    logoError.value = '请先选择一张 Logo 图片'
    return
  }

  logoUploading.value = true
  logoError.value = ''
  try {
    await adminUploadLogo(token.value, logoFile.value)
    logoFile.value = null
    if (logoLocalPreviewUrl.value) URL.revokeObjectURL(logoLocalPreviewUrl.value)
    logoLocalPreviewUrl.value = ''
  } catch (e) {
    logoError.value = e?.message || '上传 Logo 失败'
  } finally {
    logoUploading.value = false
  }
}

function resetAddError() {
  addError.value = ''
}

async function refreshList() {
  if (!token.value) return
  loading.value = true
  opError.value = ''
  try {
    const data = await adminListSerials(token.value, {
      page: page.value,
      pageSize: pageSize.value,
      status: statusFilter.value || undefined,
      keyword: keyword.value || undefined,
    })
    list.value = data.items || []
    total.value = data.total || 0
  } catch (e) {
    opError.value = e?.message || '获取列表失败'
  } finally {
    loading.value = false
  }
}

async function onAdd() {
  if (!token.value) return
  resetAddError()

  const serial_number = addForm.value.serial_number.trim()
  const holder_name = addForm.value.holder_name.trim()
  const status = addForm.value.status
  if (!serial_number) {
    addError.value = '请输入序列号'
    return
  }
  if (!holder_name) {
    addError.value = '请输入持有者名字'
    return
  }

  addLoading.value = true
  try {
    await adminCreateSerial(token.value, { serial_number, holder_name, status })
    addForm.value.serial_number = ''
    addForm.value.holder_name = ''
    addForm.value.status = '生效'
    await refreshList()
  } catch (e) {
    addError.value = e?.message || '添加失败'
  } finally {
    addLoading.value = false
  }
}

async function setSerialStatus(serialNumber, status) {
  if (!token.value) return
  opLoading.value = true
  opError.value = ''
  try {
    await adminUpdateSerialStatus(token.value, serialNumber, { status })
    await refreshList()
  } catch (e) {
    opError.value = e?.message || '状态修改失败'
  } finally {
    opLoading.value = false
  }
}

async function deleteSerial(serialNumber) {
  if (!token.value) return
  const ok = window.confirm(`确定删除序列号：${serialNumber} ?`)
  if (!ok) return

  opLoading.value = true
  opError.value = ''
  try {
    await adminDeleteSerial(token.value, serialNumber)
    await refreshList()
  } catch (e) {
    opError.value = e?.message || '删除失败'
  } finally {
    opLoading.value = false
  }
}

onMounted(() => {
  window.addEventListener('settings-change', (e) => {
    settingsForm.value = e?.detail || loadSettings()
  })
  refreshList()
})
</script>

<template>
  <section class="wrap">
    <div class="top-row">
      <h2>管理后台</h2>
      <button class="btn-danger logout" @click="onLogout">退出登录</button>
    </div>

    <div class="panel">
      <h3>添加序列号</h3>
      <div class="grid">
        <input v-model="addForm.serial_number" class="input" placeholder="serial_number（唯一）" />
        <input v-model="addForm.holder_name" class="input" placeholder="holder_name（持有者名字）" />
        <select v-model="addForm.status" class="input">
          <option value="生效">生效</option>
          <option value="失效">失效</option>
        </select>
        <button class="btn" :disabled="addLoading" @click="onAdd">
          {{ addLoading ? '添加中...' : '添加' }}
        </button>
      </div>
      <div v-if="addError" class="error">{{ addError }}</div>
    </div>

    <div class="panel">
      <h3>网页设置</h3>
      <div class="settings-grid">
        <div class="field">
          <label>主题颜色</label>
          <input v-model="settingsForm.themeColor" type="color" class="color-input" />
          <div class="hint">{{ settingsForm.themeColor }}</div>
        </div>
        <div class="field">
          <label>网站标题</label>
          <input v-model="settingsForm.siteTitle" class="input" placeholder="网站标题" />
        </div>
        <div class="field full">
          <label>版权信息</label>
          <input
            v-model="settingsForm.copyright"
            class="input"
            placeholder="例如：© 2026 版权所有"
          />
        </div>
        <div class="field full logo-field">
          <label>LOGO 图片（JPG/PNG，<=10MB）</label>
          <input
            class="file-input"
            type="file"
            accept="image/png,image/jpeg"
            @change="onLogoFileChange"
          />
          <div v-if="logoPreviewUrl" class="logo-preview">
            <img :src="logoPreviewUrl" alt="logo preview" class="logo-preview-img" />
          </div>
          <div v-if="logoError" class="error">{{ logoError }}</div>
          <div class="logo-actions">
            <button class="btn" :disabled="logoUploading" @click="onUploadLogo">
              {{ logoUploading ? '上传中...' : '上传 LOGO' }}
            </button>
          </div>
        </div>
        <div class="field full actions-row">
          <button class="btn" @click="onSaveSettings">保存设置</button>
        </div>
      </div>
    </div>

    <div class="panel">
      <h3>序列号列表</h3>

      <div class="toolbar">
        <select v-model="statusFilter" class="input">
          <option value="">全部状态</option>
          <option value="生效">生效</option>
          <option value="失效">失效</option>
        </select>
        <input v-model="keyword" class="input" placeholder="搜索：序列号/持有者名字" />
        <button class="btn" :disabled="loading" @click="page = 1; refreshList()">搜索</button>
      </div>

      <div v-if="opError" class="error">{{ opError }}</div>

      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>序列号</th>
              <th>激活时间</th>
              <th>状态</th>
              <th>持有者</th>
              <th style="width: 280px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in list" :key="item.serial_number">
              <td>{{ item.serial_number }}</td>
              <td>{{ item.activation_time }}</td>
              <td>
                <span v-if="item.status === '生效'" class="good">生效</span>
                <span v-else class="bad">失效</span>
              </td>
              <td>{{ item.holder_name }}</td>
              <td>
                <div class="actions">
                  <button
                    class="btn-secondary"
                    :disabled="opLoading || item.status === '生效'"
                    @click="setSerialStatus(item.serial_number, '生效')"
                  >
                    标记生效
                  </button>
                  <button
                    class="btn-secondary"
                    :disabled="opLoading || item.status === '失效'"
                    @click="setSerialStatus(item.serial_number, '失效')"
                  >
                    标记失效
                  </button>
                  <button class="btn-danger" :disabled="opLoading" @click="deleteSerial(item.serial_number)">
                    删除
                  </button>
                </div>
              </td>
            </tr>
            <tr v-if="!loading && list.length === 0">
              <td colspan="5" class="empty">暂无数据</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="pager">
        <button class="btn-secondary" :disabled="loading || page <= 1" @click="page -= 1; refreshList()">上一页</button>
        <div class="pager-info">
          第 {{ page }} 页 / 共 {{ Math.ceil(total / pageSize) || 1 }} 页
        </div>
        <button
          class="btn-secondary"
          :disabled="loading || page >= Math.ceil(total / pageSize)"
          @click="page += 1; refreshList()"
        >
          下一页
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.wrap {
  max-width: 1126px;
}
.top-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.logout {
  white-space: nowrap;
}
.panel {
  margin-top: 16px;
  padding: 16px;
  border: 1px solid #eee;
  border-radius: 10px;
}
.grid {
  display: grid;
  grid-template-columns: 1.2fr 1fr 0.6fr 0.7fr;
  gap: 12px;
  align-items: center;
  margin-top: 12px;
}
.toolbar {
  display: flex;
  gap: 12px;
  margin-top: 12px;
  align-items: center;
  flex-wrap: wrap;
}
.input {
  padding: 10px 12px;
  border: 1px solid #d9d9d9;
  border-radius: 8px;
  min-width: 140px;
}
.btn {
  padding: 10px 14px;
  border-radius: 8px;
  border: none;
  background: var(--accent);
  color: #fff;
  cursor: pointer;
}
.btn-secondary {
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid #d9d9d9;
  background: #fff;
  cursor: pointer;
}
.btn-danger {
  padding: 8px 12px;
  border-radius: 8px;
  border: none;
  background: #dc2626;
  color: #fff;
  cursor: pointer;
}
.btn:disabled,
.btn-secondary:disabled,
.btn-danger:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}
.error {
  margin-top: 12px;
  color: #d4380d;
}
.table-wrap {
  margin-top: 12px;
  overflow-x: auto;
}
.table {
  width: 100%;
  border-collapse: collapse;
}
.table th,
.table td {
  border-bottom: 1px solid #f0f0f0;
  padding: 10px 8px;
  text-align: left;
  vertical-align: top;
}
.actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.good {
  color: #16a34a;
  font-weight: 700;
}
.bad {
  color: #dc2626;
  font-weight: 700;
}
.empty {
  text-align: center;
  color: #666;
  padding: 16px 0;
}
.pager {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 14px;
  gap: 12px;
  flex-wrap: wrap;
}
.pager-info {
  color: #666;
}

.settings-grid {
  display: grid;
  grid-template-columns: 1fr 1.2fr;
  gap: 12px;
  margin-top: 12px;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.field label {
  color: #666;
}
.color-input {
  width: 64px;
  height: 36px;
  padding: 0;
  border: 1px solid #d9d9d9;
  border-radius: 8px;
  background: #fff;
}
.hint {
  color: #666;
  font-size: 12px;
}
.field.full {
  grid-column: 1 / -1;
}
.actions-row {
  display: flex;
  justify-content: flex-end;
}
.logo-field {
  margin-top: 6px;
}
.file-input {
  padding: 8px 0;
}
.logo-preview {
  margin-top: 10px;
  display: flex;
  align-items: center;
  gap: 12px;
}
.logo-preview-img {
  width: 72px;
  height: 72px;
  border-radius: 14px;
  object-fit: cover;
  border: 1px solid #eee;
}
.logo-actions {
  margin-top: 12px;
}

@media (max-width: 900px) {
  .grid {
    grid-template-columns: 1fr 1fr;
  }
  .top-row {
    flex-direction: column;
    align-items: flex-start;
  }
  .settings-grid {
    grid-template-columns: 1fr;
  }
}
</style>

