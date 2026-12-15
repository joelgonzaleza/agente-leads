import { appendFile, mkdir } from 'node:fs/promises';
import type { Estado } from './esquemas.js';

const DIR = new URL('../data/', import.meta.url);

/** "CRM" de demostración: un archivo JSONL. En producción se cambia por HubSpot/Firestore/etc. */
export async function registrarCRM(e: Estado) {
  await mkdir(DIR, { recursive: true });
  await appendFile(new URL('cotizaciones.jsonl', DIR), JSON.stringify({ ...e, fecha: new Date().toISOString() }) + '\n');
}

/**
 * Avisa al equipo y deja la respuesta en la bandeja de salida.
 * Si hay N8N_WEBHOOK_URL, además manda el evento a n8n/Make, que decide el canal (WhatsApp, Slack, correo).
 */
export async function notificar(e: Estado): Promise<{ n8n: 'enviado' | 'omitido' | 'error' }> {
  await mkdir(DIR, { recursive: true });
  await appendFile(new URL('bandeja.log', DIR), `[${e.ruta}] ${e.solicitud.nombre} (${e.solicitud.telefono})\n${e.respuesta ?? ''}\n---\n`);
  const url = process.env.N8N_WEBHOOK_URL;
  if (!url) return { n8n: 'omitido' };
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(e) });
    return { n8n: r.ok ? 'enviado' : 'error' };
  } catch {
    return { n8n: 'error' };
  }
}
