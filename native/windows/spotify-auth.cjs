const http = require('node:http')

const CALLBACK = '/spotify/callback'
let cancelPrevious = () => {}

/**
 * Signs in through the user's own browser and receives the result on a temporary loopback server.
 * Spotify accepts any loopback port for PKCE logins. Resolves with {} if the login is abandoned.
 */
function authorizeSpotify(query, openExternal) {
  cancelPrevious()
  return new Promise((resolve, reject) => {
    const params = new URLSearchParams(query)
    const state = params.get('state')
    let origin
    const server = http.createServer((request, response) => {
      const [pathname, search] = request.url.split('?')
      if (pathname !== CALLBACK || !state || new URLSearchParams(search).get('state') !== state) {
        response.writeHead(404, { Connection: 'close' }).end()
        return
      }
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', Connection: 'close' })
      response.end('<!doctype html><title>CozyQuest</title><p>You can close this tab and return to CozyQuest.</p>')
      finish({ url: origin + request.url })
    })
    const stop = () => { clearTimeout(timer); server.close() }
    const finish = (result) => { stop(); resolve(result) }
    const fail = (error) => { stop(); reject(error) }
    const timer = setTimeout(() => finish({}), 5 * 60_000)
    cancelPrevious = () => finish({})

    server.on('error', fail)
    server.listen(0, '127.0.0.1', () => {
      origin = `http://127.0.0.1:${server.address().port}`
      params.set('redirect_uri', origin + CALLBACK)
      Promise.resolve(openExternal(`https://accounts.spotify.com/authorize?${params}`)).catch(fail)
    })
  })
}

module.exports = { authorizeSpotify }
