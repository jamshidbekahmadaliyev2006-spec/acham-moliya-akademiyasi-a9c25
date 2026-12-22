import { env } from './env.mjs'

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  })

export const fail = (status, message, headers = {}) => json({ error: message }, status, headers)

export async function readJson(req) {
  try {
    const text = await req.text()
    if (text.length > 20_000) return null
    const data = JSON.parse(text || '{}')
    return data && typeof data === 'object' && !Array.isArray(data) ? data : null
  } catch {
    return null
  }
}

export function clientIp(req, context) {
  return context?.ip || req.headers.get('x-nf-client-connection-ip') || req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
}

/** Landing manzili doim ruxsat etilgan (env sozlanmagan bo'lsa ham ariza o'tadi). */
const DEFAULT_ORIGINS = ['https://aqcham-moliya-akademiyasi.netlify.app']

/** CRM_ALLOWED_ORIGINS ro'yxatidagi manzildan kelgan so'rovga CORS sarlavhalari. */
export function corsHeaders(req) {
  const origin = req.headers.get('origin')
  if (!origin) return {}
  const allowed = [...DEFAULT_ORIGINS, ...env('CRM_ALLOWED_ORIGINS').split(',').map((s) => s.trim()).filter(Boolean)]
  if (!allowed.includes(origin)) return {}
  return {
    'access-control-allow-origin': origin,
    'access-control-allow-methods': 'POST, OPTIONS',
    'access-control-allow-headers': 'content-type',
    'access-control-max-age': '86400',
    vary: 'Origin',
  }
}
