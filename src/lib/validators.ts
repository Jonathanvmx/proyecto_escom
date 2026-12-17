// src/lib/validators.ts
import { z } from 'zod';

export const estadoTicketSchema = z.enum([
  'ABIERTO',
  'EN_PROGRESO',
  'PENDIENTE',
  'RESUELTO',
  'CERRADO',
]);

export const prioridadTicketSchema = z.enum(['BAJA', 'MEDIA', 'ALTA', 'CRITICA']);

export const tipoRolSchema = z.enum(['ADMIN', 'EMPLEADO', 'USUARIO']);

export const createTicketSchema = z.object({
  titulo: z.string().trim().min(3).max(255),
  descripcion: z.string().trim().min(5),
  prioridad: prioridadTicketSchema.optional().default('MEDIA'),
  categoriaId: z.string().trim().min(1).optional().nullable(),
  departamentoId: z.string().trim().min(1).optional().nullable(),
});

export const updateTicketSchema = z
  .object({
    estado: estadoTicketSchema.optional(),
    prioridad: prioridadTicketSchema.optional(),
    asignadoAId: z.string().trim().min(1).nullable().optional(),
    categoriaId: z.string().trim().min(1).nullable().optional(),
    departamentoId: z.string().trim().min(1).nullable().optional(),
    titulo: z.string().trim().min(3).max(255).optional(),
    descripcion: z.string().trim().min(5).optional(),
    calificacion: z.number().int().min(1).max(5).optional(),
    comentarioCalificacion: z.string().trim().max(2000).nullable().optional(),
  })
  .strict();

export const createCommentSchema = z.object({
  contenido: z.string().trim().min(1),
  esInterno: z.boolean().optional().default(false),
});

export const createUserSchema = z.object({
  nombre: z.string().trim().min(2).max(255),
  correo: z.string().trim().email().max(255),
  contrasena: z.string().min(6).max(255),
  rolClave: tipoRolSchema,
  departamentoId: z.string().trim().min(1).nullable().optional(),
  telefono: z.string().trim().max(50).nullable().optional(),
});

export const updateUserSchema = z
  .object({
    nombre: z.string().trim().min(2).max(255).optional(),
    rolClave: tipoRolSchema.optional(),
    activo: z.boolean().optional(),
    departamentoId: z.string().trim().min(1).nullable().optional(),
    telefono: z.string().trim().max(50).nullable().optional(),
    contrasena: z.string().min(6).max(255).optional(),
  })
  .strict();

export function parseJson<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) {
    const message = result.error.issues
      .map((issue) => `${issue.path.join('.') || 'body'}: ${issue.message}`)
      .join('; ');
    throw new Error(`VALIDATION:${message}`);
  }
  return result.data;
}
