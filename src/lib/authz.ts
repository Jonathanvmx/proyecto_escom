// src/lib/authz.ts
import { auth } from '@/auth';
import { NextResponse } from 'next/server';

export type Role = 'ADMIN' | 'EMPLEADO' | 'USUARIO';

export interface SessionUser {
  id: string;
  role: Role;
}

export class HttpError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function requireUser(): Promise<SessionUser> {
  const session = await auth();
  const user = session?.user as { id?: string; role?: string } | undefined;
  if (!user?.id || !user.role) {
    throw new HttpError(401, 'No autenticado');
  }
  if (user.role !== 'ADMIN' && user.role !== 'EMPLEADO' && user.role !== 'USUARIO') {
    throw new HttpError(403, 'Rol inválido');
  }
  return { id: user.id, role: user.role };
}

export async function requireRole(...roles: Role[]): Promise<SessionUser> {
  const user = await requireUser();
  if (!roles.includes(user.role)) {
    throw new HttpError(403, 'No autorizado');
  }
  return user;
}

export function handleError(error: unknown): NextResponse {
  if (error instanceof HttpError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  console.error('[api] unexpected error', error);
  return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
}
