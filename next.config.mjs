import { readFileSync } from 'node:fs'

const gamePages = JSON.parse(readFileSync(new URL('./lib/game-pages.json', import.meta.url), 'utf8'))

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Spotify sends sign-ins back to the loopback IP instead of localhost.
  allowedDevOrigins: ['127.0.0.1'],
  async redirects() {
    return gamePages.enabled ? [] : gamePages.routes.map((source) => ({ source, destination: '/', permanent: false }))
  },
  images: {
    unoptimized: true,
  },
}

export default nextConfig
