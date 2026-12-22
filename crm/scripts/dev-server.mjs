// Lokal API: Netlify Functions'ni Node serverda ishga tushiradi (xotira saqlash, demo ma'lumot bilan).
import http from 'node:http'

process.env.CRM_STORE = 'memory'
process.env.CRM_ADMIN_USER ||= '900000000'
process.env.CRM_ADMIN_PASSWORD ||= 'demo-parol-123'
process.env.CRM_JWT_SECRET ||= 'lokal-sinov-uchun-uzun-maxfiy-qator-0123456789'
process.env.CRM_ALLOWED_ORIGINS ||= 'http://localhost:5173'

const routes = [
  { prefix: '/api/auth/', mod: await import('../netlify/functions/auth.mjs') },
  { prefix: '/api/leads', mod: await import('../netlify/functions/leads.mjs') },
  { prefix: '/api/calls', mod: await import('../netlify/functions/calls.mjs') },
  { prefix: '/api/settings', mod: await import('../netlify/functions/settings.mjs') },
]

if (process.env.SEED !== '0') await (await import('./seed.mjs')).seed()

http
  .createServer(async (req, res) => {
    const chunks = []
    for await (const c of req) chunks.push(c)
    const body = chunks.length ? Buffer.concat(chunks) : undefined
    const url = new URL(req.url, 'http://localhost:5173')
    const route = routes.find((r) => url.pathname.startsWith(r.prefix))
    if (!route) {
      res.writeHead(404).end('not found')
      return
    }
    const request = new Request(url, {
      method: req.method,
      headers: req.headers,
      body: ['GET', 'HEAD'].includes(req.method) ? undefined : body,
    })
    const response = await route.mod.default(request, { ip: req.socket.remoteAddress })
    const headers = {}
    response.headers.forEach((v, k) => (headers[k] = v))
    const setCookie = response.headers.get('set-cookie')
    if (setCookie) headers['set-cookie'] = setCookie
    res.writeHead(response.status, headers).end(Buffer.from(await response.arrayBuffer()))
  })
  .listen(8787, () => console.log('CRM API: http://localhost:8787 (login: +998 90 000 00 00 / demo-parol-123)'))
