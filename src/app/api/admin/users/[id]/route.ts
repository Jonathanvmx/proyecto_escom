// src/app/api/admin/users/[id]/route.ts
import { NextResponse, type NextRequest } from 'next/server';
import bcrypt from 'bcryptjs';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { handleError, HttpError, requireRole } from '@/lib/authz';
import { updateUserSchema } from '@/lib/validators';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const admin = await requireRole('ADMIN');
    const { id } = await params;
    const body: unknown = await request.json();

    const parsed = updateUserSchema.safeParse(body);
    if (!parsed.success) {
      const message = parsed.error.issues
        .map((issue) => `${issue.path.join('.') || 'body'}: ${issue.message}`)
        .join('; ');
      throw new HttpError(400, message);
    }
    const data = parsed.data;

    const existing = await prisma.usuario.findUnique({
      where: { id },
      include: { rol: { select: { clave: true } } },
    });
    if (!existing) throw new HttpError(404, 'Usuario no encontrado');

    if (id === admin.id) {
      if (data.activo === false) {
        throw new HttpError(409, 'No puede desactivarse a sí mismo');
      }
      if (data.rolClave !== undefined && data.rolClave !== 'ADMIN') {
        throw new HttpError(409, 'No puede degradar su propio rol');
      }
    }

    if (existing.rol.clave === 'ADMIN' && (data.activo === false || (data.rolClave !== undefined && data.rolClave !== 'ADMIN'))) {
      const activeAdmins = await prisma.usuario.count({
        where: { activo: true, rol: { clave: 'ADMIN' } },
      });
      if (activeAdmins <= 1) {
        throw new HttpError(409, 'No se puede desactivar ni degradar al último administrador activo');
      }
    }

    const updateData: Prisma.UsuarioUpdateInput = {};

    if (data.nombre !== undefined) updateData.nombre = data.nombre;
    if (data.activo !== undefined) updateData.activo = data.activo;
    if (data.telefono !== undefined) updateData.telefono = data.telefono;
    if (data.departamentoId !== undefined) {
      updateData.departamento = data.departamentoId
        ? { connect: { id: data.departamentoId } }
        : { disconnect: true };
    }
    if (data.rolClave !== undefined) {
      const rol = await prisma.rol.findUnique({ where: { clave: data.rolClave } });
      if (!rol) throw new HttpError(400, 'Rol no encontrado');
      updateData.rol = { connect: { id: rol.id } };
    }
    if (data.contrasena !== undefined) {
      updateData.contrasena = await bcrypt.hash(data.contrasena, 10);
    }

    const usuario = await prisma.usuario.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        nombre: true,
        correo: true,
        activo: true,
        rol: { select: { id: true, clave: true, nombre: true } },
        departamento: { select: { id: true, nombre: true } },
      },
    });

    return NextResponse.json({ usuario });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const admin = await requireRole('ADMIN');
    const { id } = await params;

    if (id === admin.id) {
      throw new HttpError(409, 'No puede eliminarse a sí mismo');
    }

    const existing = await prisma.usuario.findUnique({
      where: { id },
      include: {
        rol: { select: { clave: true } },
        _count: { select: { ticketsCreados: true, ticketsAsignados: true } },
      },
    });
    if (!existing) throw new HttpError(404, 'Usuario no encontrado');

    if (existing.rol.clave === 'ADMIN') {
      const activeAdmins = await prisma.usuario.count({
        where: { activo: true, rol: { clave: 'ADMIN' } },
      });
      if (activeAdmins <= 1) {
        throw new HttpError(409, 'No se puede eliminar al último administrador activo');
      }
    }

    if (existing._count.ticketsCreados > 0 || existing._count.ticketsAsignados > 0) {
      throw new HttpError(409, 'El usuario tiene tickets asociados. Desactívelo en lugar de eliminarlo.');
    }

    await prisma.usuario.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
