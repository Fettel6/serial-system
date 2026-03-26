const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

function buildHeaders(token, extraHeaders) {
  const headers = {
    ...(extraHeaders || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function requestJson(url, options) {
  const res = await fetch(url, options);
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok) {
    const message = data?.message || `HTTP ${res.status}`;
    const err = new Error(message);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export async function adminLogin({ username, password }) {
  return requestJson(`${API_BASE_URL}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
}

export async function adminCreateSerial(token, { serial_number, holder_name, status }) {
  return requestJson(`${API_BASE_URL}/api/admin/serials`, {
    method: 'POST',
    headers: buildHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({ serial_number, holder_name, status }),
  });
}

export async function adminListSerials(token, { page = 1, pageSize = 10, status, keyword } = {}) {
  const params = new URLSearchParams();
  params.set('page', String(page));
  params.set('pageSize', String(pageSize));
  if (status) params.set('status', status);
  if (keyword) params.set('keyword', keyword);

  return requestJson(`${API_BASE_URL}/api/admin/serials?${params.toString()}`, {
    method: 'GET',
    headers: buildHeaders(token),
  });
}

export async function adminUpdateSerialStatus(token, serialNumber, { status }) {
  return requestJson(`${API_BASE_URL}/api/admin/serials/${encodeURIComponent(serialNumber)}/status`, {
    method: 'PATCH',
    headers: buildHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({ status }),
  });
}

export async function adminDeleteSerial(token, serialNumber) {
  return requestJson(`${API_BASE_URL}/api/admin/serials/${encodeURIComponent(serialNumber)}`, {
    method: 'DELETE',
    headers: buildHeaders(token),
  });
}

export async function userQuerySerial(serialNumber) {
  return requestJson(`${API_BASE_URL}/api/user/serials/${encodeURIComponent(serialNumber)}`, {
    method: 'GET',
    headers: { 'Content-Type': 'application/json' },
  });
}

