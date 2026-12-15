import { createStep, createWorkflow } from '@mastra/core/workflows';
import { ClasificacionSchema, EstadoSchema, SolicitudSchema } from '../../esquemas.js';
import { decidirRuta, validar } from '../../reglas.js';
import { clasificarConReglas, respuestaPlantilla } from '../../modoReglas.js';
import { notificar, registrarCRM } from '../../integraciones.js';

const hayLlm = () => Boolean(process.env.ANTHROPIC_API_KEY);

// 1. Reglas: valida y descarta spam sin gastar tokens.
const validarPaso = createStep({
  id: 'validar',
  inputSchema: SolicitudSchema,
  outputSchema: EstadoSchema,
  execute: async ({ inputData }) => {
    const { solicitud, rechazo } = validar(SolicitudSchema.parse(inputData));
    return EstadoSchema.parse({ id: crypto.randomUUID(), solicitud, rechazo, ruta: rechazo ? 'descartar' : null, modo: hayLlm() ? 'llm' : 'reglas' });
  },
});

// 2. LLM: entiende el texto libre y lo convierte en datos estructurados (con la herramienta de catálogo).
const clasificarPaso = createStep({
  id: 'clasificar',
  inputSchema: EstadoSchema,
  outputSchema: EstadoSchema,
  execute: async ({ inputData: e, mastra }) => {
    if (e.rechazo) return e;
    if (e.modo === 'reglas') return { ...e, clasificacion: clasificarConReglas(e.solicitud) };
    const agente = mastra.getAgent('clasificador');
    const r = await agente.generate(
      `Clasifica esta solicitud:\n${JSON.stringify(e.solicitud, null, 2)}`,
      { structuredOutput: { schema: ClasificacionSchema } },
    );
    return { ...e, clasificacion: ClasificacionSchema.parse(r.object) };
  },
});

// 3. Reglas: la política de negocio (a quién va, qué es urgente) la decide código, no el modelo.
const decidirPaso = createStep({
  id: 'decidir',
  inputSchema: EstadoSchema,
  outputSchema: EstadoSchema,
  execute: async ({ inputData: e }) => {
    if (e.rechazo || !e.clasificacion) return e;
    return { ...e, ruta: decidirRuta(e.clasificacion, e.solicitud) };
  },
});

// 4. LLM: redacta la primera respuesta según la ruta.
const redactarPaso = createStep({
  id: 'redactar',
  inputSchema: EstadoSchema,
  outputSchema: EstadoSchema,
  execute: async ({ inputData: e, mastra }) => {
    if (!e.ruta || e.ruta === 'descartar') return e;
    if (e.modo === 'reglas') return { ...e, respuesta: respuestaPlantilla(e.ruta, e.solicitud) };
    const r = await mastra.getAgent('redactor').generate(
      `Ruta: ${e.ruta}\nCliente: ${e.solicitud.nombre} (${e.solicitud.perfil}, ${e.solicitud.hospital})\nResumen: ${e.clasificacion?.resumen}\nDatos faltantes: ${e.clasificacion?.datos_faltantes.join(', ') || 'ninguno'}`,
    );
    return { ...e, respuesta: r.text.trim() };
  },
});

// 5. Acciones: registra, avisa y deja la respuesta como borrador (se envía sola solo con AUTO_ENVIAR=true).
const ejecutarPaso = createStep({
  id: 'ejecutar',
  inputSchema: EstadoSchema,
  outputSchema: EstadoSchema,
  execute: async ({ inputData: e }) => {
    const final = { ...e, enviada: process.env.AUTO_ENVIAR === 'true' && Boolean(e.respuesta) };
    await registrarCRM(final);
    if (final.ruta !== 'descartar') await notificar(final);
    return final;
  },
});


export const cotizacionWorkflow = createWorkflow({
  id: 'cotizacion',
  inputSchema: SolicitudSchema,
  outputSchema: EstadoSchema,
})
  .then(validarPaso)
  .then(clasificarPaso)
  .then(decidirPaso)
  .then(redactarPaso)
  .then(ejecutarPaso)
  .commit();
