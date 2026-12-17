// prisma/seed.ts
import {
  PrismaClient,
  TipoRol,
  EstadoTicket,
  PrioridadTicket,
} from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

const BCRYPT_ROUNDS = 10
const DAY_MS = 24 * 60 * 60 * 1000

interface SeedRole {
  clave: TipoRol
  nombre: string
  descripcion: string
}

interface SeedAccount {
  correo: string
  password: string
  nombre: string
  clave: TipoRol
  telefono: string
}

interface SeedTicket {
  titulo: string
  descripcion: string
  estado: EstadoTicket
  prioridad: PrioridadTicket
  categoria: string
  departamento: string
  creadoPor: string
  asignadoA: string | null
  diasAtras: number
  calificacion?: number
  comentarioCalificacion?: string
  comentarioInicial?: string
  comentarioEmpleado?: string
}

const ROLES: SeedRole[] = [
  {
    clave: TipoRol.ADMIN,
    nombre: 'Administrador',
    descripcion: 'Acceso total: cuentas, tickets, reasignación y BI',
  },
  {
    clave: TipoRol.EMPLEADO,
    nombre: 'Empleado',
    descripcion: 'Gestión operativa de tickets, prioridades y resolución',
  },
  {
    clave: TipoRol.USUARIO,
    nombre: 'Usuario',
    descripcion: 'Creación de tickets y seguimiento de historial',
  },
]

const DEPARTAMENTOS = [
  {
    nombre: 'Soporte Técnico',
    descripcion: 'Atención de incidencias de hardware y software',
  },
  {
    nombre: 'Infraestructura',
    descripcion: 'Redes, servidores y servicios críticos',
  },
  {
    nombre: 'Atención a Clientes',
    descripcion: 'Gestión de cuentas y solicitudes de usuarios',
  },
]

const CATEGORIAS = [
  { nombre: 'Hardware', color: '#3b82f6' },
  { nombre: 'Software', color: '#8b5cf6' },
  { nombre: 'Redes', color: '#10b981' },
  { nombre: 'Accesos y Cuentas', color: '#f59e0b' },
]

const CUENTAS: SeedAccount[] = [
  {
    correo: 'admin@test.com',
    password: 'admin123',
    nombre: 'Admin Principal',
    clave: TipoRol.ADMIN,
    telefono: '5550000001',
  },
  {
    correo: 'empleado@test.com',
    password: 'empleado123',
    nombre: 'Carlos Méndez',
    clave: TipoRol.EMPLEADO,
    telefono: '5550000002',
  },
  {
    correo: 'empleado2@test.com',
    password: 'empleado123',
    nombre: 'Laura Gómez',
    clave: TipoRol.EMPLEADO,
    telefono: '5550000003',
  },
  {
    correo: 'usuario@test.com',
    password: 'usuario123',
    nombre: 'Ana Torres',
    clave: TipoRol.USUARIO,
    telefono: '5550000004',
  },
  {
    correo: 'usuario2@test.com',
    password: 'usuario123',
    nombre: 'Luis Ramírez',
    clave: TipoRol.USUARIO,
    telefono: '5550000005',
  },
]

const TICKETS: SeedTicket[] = [
  {
    titulo: 'No enciende la computadora de recepción',
    descripcion:
      'La estación de trabajo de recepción no enciende desde esta mañana. Se revisó el cable de alimentación sin éxito.',
    estado: EstadoTicket.ABIERTO,
    prioridad: PrioridadTicket.ALTA,
    categoria: 'Hardware',
    departamento: 'Soporte Técnico',
    creadoPor: 'usuario@test.com',
    asignadoA: null,
    diasAtras: 1,
    comentarioInicial: 'El equipo lleva apagado desde las 8:00 AM.',
  },
  {
    titulo: 'Error al iniciar sesión en el sistema de nómina',
    descripcion:
      'Al intentar acceder al sistema de nómina aparece el mensaje "credenciales inválidas" aunque la contraseña es correcta.',
    estado: EstadoTicket.EN_PROGRESO,
    prioridad: PrioridadTicket.MEDIA,
    categoria: 'Accesos y Cuentas',
    departamento: 'Atención a Clientes',
    creadoPor: 'usuario2@test.com',
    asignadoA: 'empleado@test.com',
    diasAtras: 2,
    comentarioInicial: 'Ocurre desde el cambio de contraseña de ayer.',
    comentarioEmpleado: 'Se solicitó restablecimiento de credenciales al área de sistemas.',
  },
  {
    titulo: 'Impresora de piso 3 no imprime a color',
    descripcion:
      'La impresora compartida del piso 3 solo imprime en blanco y negro, aunque el documento se envía a color.',
    estado: EstadoTicket.PENDIENTE,
    prioridad: PrioridadTicket.BAJA,
    categoria: 'Hardware',
    departamento: 'Soporte Técnico',
    creadoPor: 'usuario@test.com',
    asignadoA: 'empleado2@test.com',
    diasAtras: 3,
    comentarioInicial: 'Afecta a todo el equipo de contabilidad.',
    comentarioEmpleado: 'Pendiente de refacción del cartucho de color.',
  },
  {
    titulo: 'Sin conexión a internet en el área de ventas',
    descripcion:
      'Las cuatro computadoras del área de ventas perdieron la conexión a internet de forma simultánea.',
    estado: EstadoTicket.EN_PROGRESO,
    prioridad: PrioridadTicket.CRITICA,
    categoria: 'Redes',
    departamento: 'Infraestructura',
    creadoPor: 'usuario2@test.com',
    asignadoA: 'empleado@test.com',
    diasAtras: 1,
    comentarioInicial: 'El switch del área muestra luces intermitentes.',
    comentarioEmpleado: 'Se revisa el cableado del rack principal.',
  },
  {
    titulo: 'Actualización de software contable falla',
    descripcion:
      'La actualización del software contable se detiene al 60% y muestra un error de archivo bloqueado.',
    estado: EstadoTicket.ABIERTO,
    prioridad: PrioridadTicket.MEDIA,
    categoria: 'Software',
    departamento: 'Soporte Técnico',
    creadoPor: 'usuario@test.com',
    asignadoA: null,
    diasAtras: 4,
    comentarioInicial: 'Se intentó dos veces con el mismo resultado.',
  },
  {
    titulo: 'Solicitud de acceso a carpeta compartida de proyectos',
    descripcion:
      'Se requiere acceso de lectura y escritura a la carpeta compartida de proyectos para el nuevo integrante del equipo.',
    estado: EstadoTicket.RESUELTO,
    prioridad: PrioridadTicket.BAJA,
    categoria: 'Accesos y Cuentas',
    departamento: 'Atención a Clientes',
    creadoPor: 'usuario2@test.com',
    asignadoA: 'empleado2@test.com',
    diasAtras: 6,
    calificacion: 5,
    comentarioCalificacion: 'Excelente atención, muy rápido.',
    comentarioInicial: 'El integrante ingresa el próximo lunes.',
    comentarioEmpleado: 'Permisos otorgados y verificados con el solicitante.',
  },
  {
    titulo: 'Servidor de archivos lento en horario laboral',
    descripcion:
      'El acceso al servidor de archivos tarda más de dos minutos en abrir carpetas durante la mañana.',
    estado: EstadoTicket.RESUELTO,
    prioridad: PrioridadTicket.ALTA,
    categoria: 'Redes',
    departamento: 'Infraestructura',
    creadoPor: 'usuario@test.com',
    asignadoA: 'empleado@test.com',
    diasAtras: 8,
    calificacion: 4,
    comentarioCalificacion: 'Mejoró bastante, aunque tardó un poco.',
    comentarioInicial: 'Afecta a todo el departamento de operaciones.',
    comentarioEmpleado: 'Se optimizó el índice del volumen y se reinició el servicio.',
  },
  {
    titulo: 'Pantalla azul al abrir el navegador',
    descripcion:
      'La computadora de dirección muestra una pantalla azul al abrir el navegador después de unos minutos de uso.',
    estado: EstadoTicket.CERRADO,
    prioridad: PrioridadTicket.CRITICA,
    categoria: 'Hardware',
    departamento: 'Soporte Técnico',
    creadoPor: 'usuario2@test.com',
    asignadoA: 'empleado2@test.com',
    diasAtras: 10,
    calificacion: 5,
    comentarioCalificacion: 'Se reemplazó la memoria y quedó perfecta.',
    comentarioInicial: 'El equipo es indispensable para las juntas diarias.',
    comentarioEmpleado: 'Se detectó falla en un módulo de memoria RAM y se reemplazó.',
  },
  {
    titulo: 'Correo institucional no recibe mensajes externos',
    descripcion:
      'Los mensajes enviados desde dominios externos no llegan a la bandeja de entrada del correo institucional.',
    estado: EstadoTicket.CERRADO,
    prioridad: PrioridadTicket.ALTA,
    categoria: 'Redes',
    departamento: 'Infraestructura',
    creadoPor: 'usuario@test.com',
    asignadoA: 'empleado@test.com',
    diasAtras: 12,
    calificacion: 4,
    comentarioCalificacion: 'Resuelto, gracias por el seguimiento.',
    comentarioInicial: 'Se detectó desde el lunes por la mañana.',
    comentarioEmpleado: 'Se corrigió el registro MX y se validó la entrega de correos.',
  },
  {
    titulo: 'Instalación de suite de oficina en equipo nuevo',
    descripcion:
      'Se requiere instalar la suite de oficina y configurar el correo en el equipo nuevo del área de compras.',
    estado: EstadoTicket.PENDIENTE,
    prioridad: PrioridadTicket.BAJA,
    categoria: 'Software',
    departamento: 'Soporte Técnico',
    creadoPor: 'usuario2@test.com',
    asignadoA: 'empleado2@test.com',
    diasAtras: 5,
    comentarioInicial: 'El equipo llegó esta semana.',
    comentarioEmpleado: 'Pendiente de licencia asignada por compras.',
  },
  {
    titulo: 'Restablecimiento de contraseña de usuario bloqueado',
    descripcion:
      'El usuario quedó bloqueado tras varios intentos fallidos y necesita restablecer su contraseña.',
    estado: EstadoTicket.RESUELTO,
    prioridad: PrioridadTicket.MEDIA,
    categoria: 'Accesos y Cuentas',
    departamento: 'Atención a Clientes',
    creadoPor: 'usuario@test.com',
    asignadoA: 'empleado@test.com',
    diasAtras: 7,
    calificacion: 5,
    comentarioCalificacion: 'Muy amable y resolvió al instante.',
    comentarioInicial: 'Necesito entrar para cerrar el mes.',
    comentarioEmpleado: 'Se restableció la contraseña y se desbloqueó la cuenta.',
  },
  {
    titulo: 'Punto de red inactivo en almacén',
    descripcion:
      'El punto de red del almacén no entrega enlace, por lo que la terminal de inventario no sincroniza.',
    estado: EstadoTicket.ABIERTO,
    prioridad: PrioridadTicket.ALTA,
    categoria: 'Redes',
    departamento: 'Infraestructura',
    creadoPor: 'usuario2@test.com',
    asignadoA: 'empleado2@test.com',
    diasAtras: 2,
    comentarioInicial: 'El inventario se está capturando en papel.',
  },
]

async function seedRoles(): Promise<Map<TipoRol, string>> {
  const roles = new Map<TipoRol, string>()

  for (const rol of ROLES) {
    const record = await prisma.rol.upsert({
      where: { clave: rol.clave },
      update: {
        nombre: rol.nombre,
        descripcion: rol.descripcion,
      },
      create: {
        clave: rol.clave,
        nombre: rol.nombre,
        descripcion: rol.descripcion,
      },
    })
    roles.set(rol.clave, record.id)
  }

  return roles
}

async function seedDepartamentos(): Promise<Map<string, string>> {
  const departamentos = new Map<string, string>()

  for (const departamento of DEPARTAMENTOS) {
    const record = await prisma.departamento.upsert({
      where: { nombre: departamento.nombre },
      update: {
        descripcion: departamento.descripcion,
        activo: true,
      },
      create: {
        nombre: departamento.nombre,
        descripcion: departamento.descripcion,
      },
    })
    departamentos.set(record.nombre, record.id)
  }

  return departamentos
}

async function seedCategorias(): Promise<Map<string, string>> {
  const categorias = new Map<string, string>()

  for (const categoria of CATEGORIAS) {
    const record = await prisma.categoria.upsert({
      where: { nombre: categoria.nombre },
      update: {
        color: categoria.color,
        activo: true,
      },
      create: {
        nombre: categoria.nombre,
        color: categoria.color,
      },
    })
    categorias.set(record.nombre, record.id)
  }

  return categorias
}

async function seedUsuarios(
  roles: Map<TipoRol, string>,
  departamentos: Map<string, string>,
): Promise<Map<string, string>> {
  const usuarios = new Map<string, string>()

  const departamentoPorRol: Record<TipoRol, string | undefined> = {
    [TipoRol.ADMIN]: undefined,
    [TipoRol.EMPLEADO]: departamentos.get('Soporte Técnico'),
    [TipoRol.USUARIO]: departamentos.get('Atención a Clientes'),
  }

  for (const cuenta of CUENTAS) {
    const rolId = roles.get(cuenta.clave)
    if (!rolId) {
      throw new Error(`Rol no encontrado para la clave ${cuenta.clave}`)
    }

    const contrasena = await bcrypt.hash(cuenta.password, BCRYPT_ROUNDS)

    const record = await prisma.usuario.upsert({
      where: { correo: cuenta.correo },
      update: {
        nombre: cuenta.nombre,
        contrasena,
        telefono: cuenta.telefono,
        rolId,
        departamentoId: departamentoPorRol[cuenta.clave] ?? null,
        activo: true,
        emailVerificado: true,
      },
      create: {
        correo: cuenta.correo,
        contrasena,
        nombre: cuenta.nombre,
        telefono: cuenta.telefono,
        rolId,
        departamentoId: departamentoPorRol[cuenta.clave] ?? null,
        activo: true,
        emailVerificado: true,
      },
    })

    usuarios.set(record.correo, record.id)
  }

  return usuarios
}

function buildNumeroTicket(index: number, creadoEn: Date): string {
  const year = creadoEn.getFullYear()
  const sequence = String(index + 1).padStart(4, '0')
  return `TK-${year}-${sequence}`
}

async function seedTickets(
  usuarios: Map<string, string>,
  categorias: Map<string, string>,
  departamentos: Map<string, string>,
): Promise<void> {
  const ticketCount = await prisma.ticket.count()
  if (ticketCount >= 10) {
    return
  }

  const now = Date.now()

  for (let index = 0; index < TICKETS.length; index += 1) {
    const seed = TICKETS[index]

    const creadoPorId = usuarios.get(seed.creadoPor)
    if (!creadoPorId) {
      throw new Error(`Usuario creador no encontrado: ${seed.creadoPor}`)
    }

    const asignadoAId = seed.asignadoA ? usuarios.get(seed.asignadoA) : null
    if (seed.asignadoA && !asignadoAId) {
      throw new Error(`Usuario asignado no encontrado: ${seed.asignadoA}`)
    }

    const categoriaId = categorias.get(seed.categoria) ?? null
    const departamentoId = departamentos.get(seed.departamento) ?? null

    const creadoEn = new Date(now - seed.diasAtras * DAY_MS)
    const numeroTicket = buildNumeroTicket(index, creadoEn)

    const resueltoEn =
      seed.estado === EstadoTicket.RESUELTO ||
      seed.estado === EstadoTicket.CERRADO
        ? new Date(creadoEn.getTime() + 2 * DAY_MS)
        : null

    const cerradoEn =
      seed.estado === EstadoTicket.CERRADO
        ? new Date(creadoEn.getTime() + 3 * DAY_MS)
        : null

    const ticket = await prisma.ticket.create({
      data: {
        numeroTicket,
        titulo: seed.titulo,
        descripcion: seed.descripcion,
        estado: seed.estado,
        prioridad: seed.prioridad,
        fechaLimite: new Date(creadoEn.getTime() + 5 * DAY_MS),
        resueltoEn,
        cerradoEn,
        calificacion: seed.calificacion ?? null,
        comentarioCalificacion: seed.comentarioCalificacion ?? null,
        creado_en: creadoEn,
        categoriaId,
        creadoPorId,
        asignadoAId,
        departamentoId,
      },
    })

    await prisma.historialTicket.create({
      data: {
        campo: 'estado',
        valorAnterior: null,
        valorNuevo: seed.estado,
        ticketId: ticket.id,
        usuarioId: creadoPorId,
      },
    })

    if (seed.comentarioInicial) {
      await prisma.comentario.create({
        data: {
          contenido: seed.comentarioInicial,
          esInterno: false,
          ticketId: ticket.id,
          usuarioId: creadoPorId,
        },
      })
    }

    if (seed.comentarioEmpleado && asignadoAId) {
      await prisma.comentario.create({
        data: {
          contenido: seed.comentarioEmpleado,
          esInterno: false,
          ticketId: ticket.id,
          usuarioId: asignadoAId,
        },
      })
    }
  }
}

async function main(): Promise<void> {
  const roles = await seedRoles()
  const departamentos = await seedDepartamentos()
  const categorias = await seedCategorias()
  const usuarios = await seedUsuarios(roles, departamentos)

  await seedTickets(usuarios, categorias, departamentos)

  console.log('Seed completado correctamente.')
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (error) => {
    console.error(error)
    await prisma.$disconnect()
    process.exit(1)
  })
