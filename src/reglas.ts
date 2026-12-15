import type { Clasificacion, Estado, Solicitud } from './esquemas.js';

/** Normaliza un teléfono mexicano a 52XXXXXXXXXX. Devuelve null si no es válido. */
export function normalizarTelefono(t: string): string | null {
  const d = t.replace(/\D/g, '');
  const diez = d.length === 12 && d.startsWith('52') ? d.slice(2) : d.length === 10 ? d : null;
  return diez ? `52${diez}` : null;
}

const SPAM = /(casino|bitcoin|crypto|viagra|seo service|backlinks?|loan|préstamo|prestamo|click here)/i;

/** Paso determinista: valida y descarta antes de gastar una llamada al LLM. */
export function validar(s: Solicitud): { solicitud: Solicitud; rechazo: string | null } {
  const tel = normalizarTelefono(s.telefono);
  const texto = `${s.nombre} ${s.mensaje} ${s.producto}`;
  if (!s.nombre.trim()) return { solicitud: s, rechazo: 'Falta el nombre' };
  if (!tel) return { solicitud: s, rechazo: 'Teléfono no válido' };
  if (SPAM.test(texto)) return { solicitud: s, rechazo: 'Parece spam' };
  return { solicitud: { ...s, telefono: tel }, rechazo: null };
}

/** Decide la ruta. Es lógica fija a propósito: las políticas no se le dejan al modelo. */
export function decidirRuta(c: Clasificacion, s: Solicitud): NonNullable<Estado['ruta']> {
  if (c.tipo === 'spam') return 'descartar';
  // Política: a pacientes nunca se les cotiza ni se les orienta médicamente; se derivan.
  if (c.tipo === 'paciente' || s.perfil === 'Paciente') return 'paciente';
  if (c.tipo === 'consulta_tecnica') return 'tecnico';
  if (c.tipo === 'soporte_cirugia' || c.urgencia === 'alta' || (c.dias_para_cirugia !== null && c.dias_para_cirugia <= 7)) return 'ventas_urgente';
  if (c.tipo === 'compra' && c.datos_faltantes.length > 0 && c.productos.length === 0) return 'pedir_datos';
  return 'ventas';
}
