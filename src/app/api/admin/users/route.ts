// src/app/api/admin/users/route.ts
import { NextResponse, type NextRequest } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/db';
import { handleError, HttpError, requireRole } from '@/lib/authz';
import { createUserSchema } from '@/lib/validators';

export async function GET(): Promise<NextResponse> {
  try {
    await requireRole('ADMIN');

    const usuarios = await prisma.usuario.findMany({
      select: {
        id: true,
        nombre: true,
        correo: true,
        avatar: true,
        telefono: true,
        activo: true,
        emailVerificado: true,
        ultimoIngreso: true,
        creado_en: true,
        actualizado_en: true,
        rol: { select: { id: true, clave: true, nombre: true } },
        departamento: { select: { id: true, nombre: true } },
        _count: { select: { ticketsCreados: true, ticketsAsignados: true } },
      },
      orderBy: { creado_en: 'desc' },
    });

    return NextResponse.json({ usuarios });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    await requireRole('ADMIN');

    return NextResponse.json(
      { error: 'Modo Demo activo: la creación de cuentas nuevas está deshabilitada.' },
      { status: 403 },
    );
  } catch (error) {
    return handleError(error);
  }
}
