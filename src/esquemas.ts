import { z } from 'zod';

/** Lo que manda el formulario del formulario de cotización web. */
export const SolicitudSchema = z.object({
  nombre: z.string().default(''),
  hospital: z.string().default(''),
  telefono: z.string().default(''),
  perfil: z.enum(['Cirujano', 'Compras de hospital', 'Aseguradora', 'Paciente', 'Otro']).default('Otro'),
  producto: z.string().default(''),
  mensaje: z.string().default(''),
});
export type Solicitud = z.infer<typeof SolicitudSchema>;

export const ClasificacionSchema = z.object({
  tipo: z.enum(['compra', 'consulta_tecnica', 'soporte_cirugia', 'paciente', 'spam', 'otro']),
  urgencia: z.enum(['alta', 'media', 'baja']),
  dias_para_cirugia: z.number().nullable().describe('Días hasta la cirugía si se menciona; null si no'),
  productos: z.array(z.string()).describe('Slugs del catálogo mencionados o implicados'),
  datos_faltantes: z.array(z.string()).describe('Qué falta para poder cotizar (talla, fecha, lado, etc.)'),
  resumen: z.string().describe('Una línea para el equipo de ventas'),
});
export type Clasificacion = z.infer<typeof ClasificacionSchema>;

export const RUTAS = ['ventas_urgente', 'ventas', 'tecnico', 'paciente', 'pedir_datos', 'descartar'] as const;

/** Estado que viaja entre los pasos del workflow. */
export const EstadoSchema = z.object({
  id: z.string(),
  solicitud: SolicitudSchema,
  rechazo: z.string().nullable().default(null),
  clasificacion: ClasificacionSchema.nullable().default(null),
  ruta: z.enum(RUTAS).nullable().default(null),
  respuesta: z.string().nullable().default(null),
  modo: z.enum(['llm', 'reglas']).default('reglas'),
  enviada: z.boolean().default(false),
});
export type Estado = z.infer<typeof EstadoSchema>;
