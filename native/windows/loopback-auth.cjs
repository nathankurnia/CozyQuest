const crypto = require('node:crypto')
const http = require('node:http')

let cancelPrevious = () => {}
const base64url = (bytes) => bytes.toString('base64url')

/** Signs in through the user's own browser, with PKCE and a temporary loopback server. */
function signIn({ host, callback, authorizeUrl, exchange, openExternal }) {
  cancelPrevious()
  return new Promise((resolve, reject) => {
    const state = base64url(crypto.randomBytes(32))
    const verifier = base64url(crypto.randomBytes(48))
    const challenge = base64url(crypto.createHash('sha256').update(verifier).digest())
    let redirect
    const server = http.createServer((request, response) => {
      const url = new URL(request.url, redirect)
      if (url.pathname !== (callback || '/') || url.searchParams.get('state') !== state) {
        response.writeHead(404, { Connection: 'close' }).end()
        return
      }
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', Connection: 'close' })
      response.end('<!doctype html><title>CozyQuest</title><p>You can close this tab and return to CozyQuest.</p>')
      stop()
      const code = url.searchParams.get('code')
      if (!code) return resolve(url.searchParams.get('error') === 'access_denied' ? { denied: true } : { cancelled: true })
      exchange({ grant_type: 'authorization_code', code, code_verifier: verifier, redirect_uri: redirect })
        .then((tokens) => resolve(tokens.expired ? { cancelled: true } : tokens), reject)
    })
    const stop = () => { clearTimeout(timer); server.close() }
    const timer = setTimeout(() => { stop(); resolve({ cancelled: true }) }, 5 * 60_000)
    cancelPrevious = () => { stop(); resolve({ cancelled: true }) }
    server.on('error', (error) => { stop(); reject(error) })
    server.listen(0, '127.0.0.1', () => {
      redirect = `http://${host}:${server.address().port}${callback}`
      const url = authorizeUrl({ redirect_uri: redirect, response_type: 'code', state, code_challenge: challenge, code_challenge_method: 'S256' })
      Promise.resolve(openExternal(url)).catch((error) => { stop(); reject(error) })
    })
  })
}

async function requestTokens(endpoint, params, service) {
  const response = await fetch(endpoint, { method: 'POST', body: new URLSearchParams(params) })
  const body = await response.json().catch(() => ({}))
  if (response.ok) return { accessToken: body.access_token, expiresIn: body.expires_in, refreshToken: body.refresh_token, scope: body.scope }
  if (body.error === 'invalid_grant' || body.error === 'interaction_required') return { expired: true }
  throw Error(service + ' sign-in is unavailable')
}

module.exports = { signIn, requestTokens }
