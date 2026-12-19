import { createHash, timingSafeEqual } from 'node:crypto'
import { NextResponse, type NextRequest } from 'next/server'

export function proxy(request: NextRequest) {
  const password = process.env.SCHEDULING_ADMIN_PASSWORD
  const header = request.headers.get('authorization') ?? ''
  const digest = (s: string) => createHash('sha256').update(s).digest()
  const expected = 'Basic ' + Buffer.from('admin:' + (password ?? '')).toString('base64')
  if (password && timingSafeEqual(digest(header), digest(expected))) return NextResponse.next()
  return new NextResponse('Admin login required.', { status: 401, headers: {
    'WWW-Authenticate': 'Basic realm="SchedulingApp Admin", charset="UTF-8"',
    'Cache-Control': 'no-store',
  } })
}

export const config = { matcher: ['/admin/:path*'] }
