// node tests/mail-auth.cjs
const assert = require('node:assert/strict')
const { authorizeMicrosoft, refreshMicrosoft } = require('../native/windows/microsoft-auth.cjs')
const { authorizeGoogle } = require('../native/windows/google-auth.cjs')
const real = global.fetch
let sent
global.fetch = async (url, options) => {
  if (!/oauth2/.test(url)) return real(url, options)
  sent = { url, ...Object.fromEntries(options.body) }
  return sent.refresh_token === 'old' ? { ok: false, json: async () => ({ error: 'invalid_grant' }) } : { ok: true, json: async () => ({ access_token: 'a', expires_in: 1, refresh_token: 'r', scope: 's' }) }
}
/** Plays the browser: goes straight back to the app. */
let opened
const browser = (reply) => async (url) => {
  opened = new URL(url).searchParams
  const back = new URL(opened.get('redirect_uri'))
  assert.equal((await real(`${back}?code=x&state=wrong`)).status, 404, 'a wrong state is refused')
  void real(`${back}?${new URLSearchParams({ state: opened.get('state'), ...reply })}`)
}
;(async () => {
  const ms = await authorizeMicrosoft({ clientId: 'id' }, '', browser({ code: 'c' }))
  assert.equal(ms.accessToken, 'a')
  assert.match(opened.get('redirect_uri'), /^http:\/\/localhost:\d+$/)
  assert.deepEqual([opened.get('prompt'), sent.code, sent.redirect_uri, 'client_secret' in sent], ['select_account', 'c', opened.get('redirect_uri'), false])
  assert.deepEqual(await authorizeMicrosoft({ clientId: 'id' }, 'a@b.c', browser({ error: 'access_denied' })), { denied: true })
  assert.deepEqual(await refreshMicrosoft({ clientId: 'id' }, 'old'), { expired: true })
  await authorizeGoogle({ clientId: 'id', clientSecret: 's' }, '', browser({ code: 'g' }))
  assert.match(opened.get('redirect_uri'), /^http:\/\/127\.0\.0\.1:\d+\/google\/callback$/)
  assert.deepEqual([opened.get('access_type'), sent.client_secret, sent.code], ['offline', 's', 'g'])
  console.log('Mail sign-in checks passed')
})().catch((error) => { console.error(error); process.exit(1) })
