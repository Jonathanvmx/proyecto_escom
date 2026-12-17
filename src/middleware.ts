// src/middleware.ts
import NextAuth from 'next-auth'
import { NextResponse } from 'next/server'
import authConfig from '@/auth/auth.config'
import type { RolClave } from '@/types/next-auth'

const { auth } = NextAuth(authConfig)

const ROLE_HOME: Record<RolClave, string> = {
  ADMIN: '/admin/dashboard',
  EMPLEADO: '/empleado',
  USUARIO: '/usuario',
}

const PUBLIC_PREFIXES = ['/login', '/register', '/forgot-password', '/aboutPage', '/contactPage']

function isPublicPath(pathname: string): boolean {
  if (pathname === '/') return true
  return PUBLIC_PREFIXES.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  )
}

function roleHome(role: RolClave | undefined): string {
  return role ? ROLE_HOME[role] : '/login'
}

export default auth((req) => {
  const { nextUrl } = req
  const pathname = nextUrl.pathname
  const session = req.auth
  const role = session?.user?.role

  if (isPublicPath(pathname)) {
    if (session && (pathname === '/login' || pathname === '/register')) {
      return NextResponse.redirect(new URL(roleHome(role), nextUrl))
    }
    return NextResponse.next()
  }

  if (!session) {
    return NextResponse.redirect(new URL('/login', nextUrl))
  }

  if (pathname === '/dashboard' || pathname === '/dashboard/') {
    return NextResponse.redirect(new URL(roleHome(role), nextUrl))
  }

  if (pathname.startsWith('/admin')) {
    if (role !== 'ADMIN') {
      return NextResponse.redirect(new URL(roleHome(role), nextUrl))
    }
    return NextResponse.next()
  }

  if (pathname.startsWith('/empleado')) {
    if (role !== 'EMPLEADO' && role !== 'ADMIN') {
      return NextResponse.redirect(new URL(roleHome(role), nextUrl))
    }
    return NextResponse.next()
  }

  if (pathname.startsWith('/usuario')) {
    return NextResponse.next()
  }

  return NextResponse.next()
})

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
}
