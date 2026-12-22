const crypto = require('node:crypto')
const fs = require('node:fs')
const http = require('node:http')
const path = require('node:path')

const SCOPE = 'https://www.googleapis.com/auth/gmail.readonly'
const CALLBACK = '/google/callback'
let cancelPrevious = () => {}

/**
 * Google's desktop clients have a client secret that Google does not treat as confidential.
 * It is written next to this file when the app is packaged, and never reaches the page.
 */
function loadGoogle(dir) {
  try {
    const { clientId, clientSecret } = JSON.parse(fs.readFileSync(path.join(dir, 'google.json'), 'utf8'))
    return clientId && clientSecret ? { clientId, clientSecret } : null
  } catch { return null }
}

async function requestTokens(config, params) {
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({ client_id: config.clientId, client_secret: config.clientSecret, ...params }),
  })
  const body = await response.json().catch(() => ({}))
  if (response.ok) return { accessToken: body.access_token, expiresIn: body.expires_in, refreshToken: body.refresh_token, scope: body.scope }
  if (body.error === 'invalid_grant') return { expired: true }
  throw Error('Google sign-in is unavailable')
}

const base64url = (bytes) => bytes.toString('base64url')

/** Signs in through the user's own browser, with PKCE and a temporary loopback server. */
function authorizeGoogle(config, hint, openExternal) {
  cancelPrevious()
  return new Promise((resolve, reject) => {
    const state = base64url(crypto.randomBytes(32))
    const verifier = base64url(crypto.randomBytes(48))
    let redirect
    const server = http.createServer((request, response) => {
      const url = new URL(request.url, redirect)
      if (url.pathname !== CALLBACK || url.searchParams.get('state') !== state) {
        response.writeHead(404, { Connection: 'close' }).end()
        return
      }
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', Connection: 'close' })
      response.end('<!doctype html><title>CozyQuest</title><p>You can close this tab and return to CozyQuest.</p>')
      stop()
      const code = url.searchParams.get('code')
      if (!code) return resolve(url.searchParams.get('error') === 'access_denied' ? { denied: true } : { cancelled: true })
      requestTokens(config, { grant_type: 'authorization_code', code, code_verifier: verifier, redirect_uri: redirect })
        .then((tokens) => resolve(tokens.expired ? { cancelled: true } : tokens), reject)
    })
    const stop = () => { clearTimeout(timer); server.close() }
    const timer = setTimeout(() => { stop(); resolve({ cancelled: true }) }, 5 * 60_000)
    cancelPrevious = () => { stop(); resolve({ cancelled: true }) }
    server.on('error', (error) => { stop(); reject(error) })
    server.listen(0, '127.0.0.1', () => {
      redirect = `http://127.0.0.1:${server.address().port}${CALLBACK}`
      const params = new URLSearchParams({
        client_id: config.clientId, redirect_uri: redirect, response_type: 'code', scope: SCOPE, state,
        code_challenge: base64url(crypto.createHash('sha256').update(verifier).digest()), code_challenge_method: 'S256',
        // Gives a refresh token, so the app stays signed in.
        access_type: 'offline', prompt: hint ? 'select_account' : 'consent',
        ...(hint && { login_hint: hint }),
      })
      Promise.resolve(openExternal(`https://accounts.google.com/o/oauth2/v2/auth?${params}`)).catch((error) => { stop(); reject(error) })
    })
  })
}

const refreshGoogle = (config, refreshToken) => requestTokens(config, { grant_type: 'refresh_token', refresh_token: refreshToken })

module.exports = { loadGoogle, authorizeGoogle, refreshGoogle }
