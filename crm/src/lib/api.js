// Backend bilan yagona aloqa nuqtasi. Sessiya HttpOnly cookie'da, JS uni ko'rmaydi.
let onUnauthorized = () => {}
export const setUnauthorizedHandler = (fn) => (onUnauthorized = fn)

async function request(path, { method = 'GET', body } = {}) {
  const res = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json', 'x-requested-with': 'crm' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith('/api/auth/')) onUnauthorized()
    const err = new Error(data.error || 'Xatolik yuz berdi')
    err.status = res.status
    throw err
  }
  return data
}

export const api = {
  me: () => request('/api/auth/me'),
  login: (username, password) => request('/api/auth/login', { method: 'POST', body: { username, password } }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  leads: () => request('/api/leads'),
  createLead: (lead) => request('/api/leads', { method: 'POST', body: lead }),
  updateLead: (id, patch) => request(`/api/leads/${id}`, { method: 'PATCH', body: patch }),
  settings: () => request('/api/settings'),
  saveSettings: (patch) => request('/api/settings', { method: 'PUT', body: patch }),
  deleteLead: (id) => request(`/api/leads/${id}`, { method: 'DELETE' }),
}
