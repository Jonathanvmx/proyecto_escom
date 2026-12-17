// src/app/api/catalogs/route.ts
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { handleError, requireUser } from '@/lib/authz';

export async function GET(): Promise<NextResponse> {
  try {
    await requireUser();

    const [categorias, departamentos, empleados, roles] = await Promise.all([
      prisma.categoria.findMany({
        where: { activo: true },
        select: { id: true, nombre: true, color: true },
        orderBy: { nombre: 'asc' },
      }),
      prisma.departamento.findMany({
        where: { activo: true },
        select: { id: true, nombre: true },
        orderBy: { nombre: 'asc' },
      }),
      prisma.usuario.findMany({
        where: {
          activo: true,
          rol: { clave: { in: ['EMPLEADO', 'ADMIN'] } },
        },
        select: { id: true, nombre: true, correo: true },
        orderBy: { nombre: 'asc' },
      }),
      prisma.rol.findMany({
        select: { id: true, clave: true, nombre: true },
        orderBy: { nombre: 'asc' },
      }),
    ]);

    return NextResponse.json({ categorias, departamentos, empleados, roles });
  } catch (error) {
    return handleError(error);
  }
}
