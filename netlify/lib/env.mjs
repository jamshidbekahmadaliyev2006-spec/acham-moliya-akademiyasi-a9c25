// Netlify ichida Netlify.env, lokal/testda process.env.
export function env(name) {
  const fromNetlify = globalThis.Netlify?.env?.get?.(name)
  return fromNetlify ?? process.env[name] ?? ''
}
