// src/auth/auth.ts
import NextAuth from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import { PrismaAdapter } from '@auth/prisma-adapter'
import bcrypt from 'bcryptjs'
import authConfig from './auth.config'
import { prisma } from '@/lib/db'
import { loginSchema } from '@/lib/zod'
import type { RolClave } from '@/types/next-auth'

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  ...authConfig,
  session: { strategy: 'jwt' },
  providers: [
    Credentials({
      async authorize(credentials) {
        const validatedFields = loginSchema.safeParse(credentials)

        if (!validatedFields.success) {
          return null
        }

        const { email, password } = validatedFields.data

        const user = await prisma.usuario.findUnique({
          where: { correo: email },
          include: { rol: true },
        })

        if (!user || !user.activo) {
          return null
        }

        const passwordsMatch = await bcrypt.compare(password, user.contrasena)

        if (!passwordsMatch) {
          return null
        }

        await prisma.usuario.update({
          where: { id: user.id },
          data: { ultimoIngreso: new Date() },
        })

        return {
          id: user.id,
          name: user.nombre,
          email: user.correo,
          role: user.rol.clave as RolClave,
        }
      },
    }),
  ],
})
