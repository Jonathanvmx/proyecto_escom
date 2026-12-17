// src/auth/auth.config.ts
import type { NextAuthConfig } from 'next-auth'
import type { RolClave } from '@/types/next-auth'

// Edge-safe configuration: no Prisma, no bcrypt, no Node-only APIs.
export default {
  trustHost: true,
  providers: [],
  pages: {
    signIn: '/login',
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id as string
        token.role = ((user as { role?: RolClave }).role ?? 'USUARIO') as RolClave
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = String(token.id ?? token.sub ?? '')
        session.user.role = ((token.role as RolClave | undefined) ?? 'USUARIO')
      }
      return session
    },
  },
} satisfies NextAuthConfig
