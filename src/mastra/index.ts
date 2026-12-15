import { Mastra } from '@mastra/core/mastra';
import { registerApiRoute } from '@mastra/core/server';
import { clasificador } from './agents/clasificador.js';
import { redactor } from './agents/redactor.js';
import { cotizacionWorkflow } from './workflows/cotizacion.js';
import { SolicitudSchema } from '../esquemas.js';

export const mastra = new Mastra({
  agents: { clasificador, redactor },
  workflows: { cotizacionWorkflow },
  server: {
    apiRoutes: [
      // POST /webhook/cotizacion  <- lo llama el formulario del sitio, n8n o Make
      registerApiRoute('/webhook/cotizacion', {
        method: 'POST',
        handler: async c => {
          const secreto = process.env.WEBHOOK_SECRET;
          if (secreto && c.req.header('x-webhook-secret') !== secreto) return c.json({ error: 'no autorizado' }, 401);
          const datos = SolicitudSchema.safeParse(await c.req.json().catch(() => null));
          if (!datos.success) return c.json({ error: 'solicitud inválida', detalle: datos.error.flatten() }, 400);
          const run = await c.get('mastra').getWorkflow('cotizacionWorkflow').createRun();
          const res = await run.start({ inputData: datos.data });
          if (res.status !== 'success') return c.json({ error: 'falló el flujo', estado: res.status }, 500);
          const { id, ruta, modo, respuesta, rechazo } = res.result;
          return c.json({ id, ruta, modo, rechazo, borrador: respuesta });
        },
      }),
    ],
  },
});
