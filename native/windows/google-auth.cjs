const fs = require('node:fs')
const path = require('node:path')
const { signIn, requestTokens } = require('./loopback-auth.cjs')

const SCOPE = 'https://www.googleapis.com/auth/gmail.readonly'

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

const tokens = (config, params) => requestTokens('https://oauth2.googleapis.com/token',
  { client_id: config.clientId, client_secret: config.clientSecret, ...params }, 'Google')

const authorizeGoogle = (config, hint, openExternal) => signIn({
  host: '127.0.0.1', callback: '/google/callback', openExternal,
  exchange: (params) => tokens(config, params),
  authorizeUrl: (params) => `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
    ...params, client_id: config.clientId, scope: SCOPE,
    // Gives a refresh token, so the app stays signed in.
    access_type: 'offline', prompt: hint ? 'select_account' : 'select_account consent',
    ...(hint && { login_hint: hint }),
  })}`,
})

const refreshGoogle = (config, refreshToken) => tokens(config, { grant_type: 'refresh_token', refresh_token: refreshToken })

module.exports = { loadGoogle, authorizeGoogle, refreshGoogle }
