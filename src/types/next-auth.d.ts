// src/types/next-auth.d.ts
import type { DefaultSession } from 'next-auth'

export type RolClave = 'ADMIN' | 'EMPLEADO' | 'USUARIO'

declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      role: RolClave
    } & DefaultSession['user']
  }

  interface User {
    role?: RolClave
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string
    role: RolClave
  }
}
