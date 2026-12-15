// Respaldo SIN LLM, solo para pruebas locales sin ANTHROPIC_API_KEY. No es el agente.
import { buscarEnCatalogo } from './catalogo.js';
import type { Clasificacion, Solicitud } from './esquemas.js';

export function clasificarConReglas(s: Solicitud): Clasificacion {
  const t = `${s.producto} ${s.mensaje}`;
  const tl = t.toLowerCase();
  const dias = /ma[ñn]ana|hoy/.test(tl) ? 1 : (tl.match(/(\d+)\s*d.as/)?.[1] ? Number(tl.match(/(\d+)\s*d.as/)![1]) : null);
  const productos = buscarEnCatalogo(t).map(i => i.slug);
  const tecnica = /(t[eé]cnica|compatib|instrumental|c[oó]mo se|tutorial)/.test(tl);
  return {
    tipo: s.perfil === 'Paciente' ? 'paciente' : tecnica ? 'consulta_tecnica' : /(urgente|cirug[ií]a)/.test(tl) && dias !== null ? 'soporte_cirugia' : 'compra',
    urgencia: dias !== null && dias <= 7 ? 'alta' : 'media',
    dias_para_cirugia: dias,
    productos,
    datos_faltantes: productos.length ? [] : ['producto'],
    resumen: `${s.perfil} de ${s.hospital || 's/h'}: ${s.mensaje.slice(0, 80)}`,
  };
}

export function respuestaPlantilla(ruta: string, s: Solicitud): string {
  const n = s.nombre.trim();
  const m: Record<string, string> = {
    ventas_urgente: `Hola ${n}, recibimos su solicitud y la marcamos como urgente. Un asesor de Ortho Demo le escribe en unos minutos.`,
    ventas: `Hola ${n}, gracias por escribir a Ortho Demo. Un asesor le enviará la cotización en horario hábil.`,
    tecnico: `Hola ${n}, recibimos su consulta técnica. Nuestro equipo le responderá con la técnica quirúrgica correspondiente.`,
    paciente: `Hola ${n}, gracias por su interés. Las cotizaciones se gestionan con su cirujano o su hospital; con gusto lo orientamos a quién contactar.`,
    pedir_datos: `Hola ${n}, para cotizar necesitamos saber qué implante, talla aproximada y fecha tentativa de cirugía. ¿Nos los comparte?`,
  };
  return m[ruta] ?? '';
}
