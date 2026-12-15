import { Agent } from '@mastra/core/agent';
import { buscarImplante } from '../tools/buscar-implante.js';

export const MODELO = process.env.MODELO ?? 'anthropic/claude-sonnet-5-5';

export const clasificador = new Agent({
  id: 'clasificador',
  name: 'Clasificador de cotizaciones',
  model: MODELO,
  tools: { buscarImplante },
  instructions: `Eres el analista de solicitudes de Ortho Demo, una distribuidora ficticia de implantes ortopédicos en México.
Recibes una solicitud del formulario de cotización y la clasificas.

Reglas:
- Usa la herramienta buscarImplante para convertir lo que pide el cliente en slugs del catálogo. Nunca inventes slugs.
- tipo: compra (quiere precio o pedido), consulta_tecnica (técnica quirúrgica, compatibilidad), soporte_cirugia (necesita material para una cirugía ya programada), paciente (persona que busca tratamiento), spam, otro.
- urgencia alta si hay cirugía en 7 días o menos o si dicen urgente. dias_para_cirugia solo si se menciona una fecha o plazo; si no, null.
- datos_faltantes: lo que falta para cotizar (producto, talla, lado, fecha de cirugía).
- No des consejo médico ni precios. Solo clasificas.`,
});
