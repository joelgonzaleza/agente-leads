import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { buscarEnCatalogo } from '../../catalogo.js';

export const buscarImplante = createTool({
  id: 'buscar-implante',
  description: 'Busca implantes en el catálogo de Ortho Demo por nombre, tipo o anatomía. Úsala para convertir lo que escribe el cliente en slugs reales.',
  inputSchema: z.object({ consulta: z.string().describe('Texto libre, ej. "vástago corto cadera" o "HUMERA"') }),
  outputSchema: z.object({ resultados: z.array(z.object({ slug: z.string(), nombre: z.string(), tipo: z.string(), anatomia: z.string() })) }),
  execute: async ({ consulta }) => ({
    resultados: buscarEnCatalogo(consulta).map(({ slug, nombre, tipo, anatomia }) => ({ slug, nombre, tipo, anatomia })),
  }),
});
