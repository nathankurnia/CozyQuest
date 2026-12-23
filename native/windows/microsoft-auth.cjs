const fs = require('node:fs')
const path = require('node:path')
const { signIn, requestTokens } = require('./loopback-auth.cjs')

// "common" accepts personal Outlook accounts as well as work and school accounts.
const LOGIN = 'https://login.microsoftonline.com/common/oauth2/v2.0'
// offline_access gives a refresh token, so the app stays signed in.
const SCOPE = 'offline_access https://graph.microsoft.com/User.Read https://graph.microsoft.com/Mail.Read'

/** Microsoft's desktop apps are public clients: they have an id but no secret. */
function loadMicrosoft(dir) {
  try {
    const { clientId } = JSON.parse(fs.readFileSync(path.join(dir, 'microsoft.json'), 'utf8'))
    return clientId ? { clientId } : null
  } catch { return null }
}

const tokens = (config, params) => requestTokens(`${LOGIN}/token`, { client_id: config.clientId, scope: SCOPE, ...params }, 'Microsoft')

const authorizeMicrosoft = (config, hint, openExternal) => signIn({
  // Microsoft ignores the port only for "localhost", and the app is registered without a path.
  host: 'localhost', callback: '', openExternal,
  exchange: (params) => tokens(config, params),
  authorizeUrl: (params) => `${LOGIN}/authorize?${new URLSearchParams({
    ...params, client_id: config.clientId, scope: SCOPE, response_mode: 'query',
    ...(hint ? { login_hint: hint } : { prompt: 'select_account' }),
  })}`,
})

const refreshMicrosoft = (config, refreshToken) => tokens(config, { grant_type: 'refresh_token', refresh_token: refreshToken })

module.exports = { loadMicrosoft, authorizeMicrosoft, refreshMicrosoft }
