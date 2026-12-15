# Agente de cotizaciones — Ortho Demo (empresa ficticia)

Agente construido con **Mastra** y **Claude** que atiende las solicitudes de cotización de una distribuidora ficticia de implantes ortopédicos.

> **Todos los datos son inventados** (empresa, marca, catálogo, hospitales y personas). Es una demo de arquitectura; no contiene información de ningún cliente real.
Recibe la solicitud por **webhook**, la entiende, decide a quién va, redacta la primera respuesta y registra todo.

```
POST /webhook/cotizacion
  → 1 validar      (reglas)  teléfono, datos mínimos, spam
  → 2 clasificar   (Claude)  texto libre → tipo, urgencia, implantes (tool: buscarImplante), datos faltantes
  → 3 decidir      (reglas)  ventas_urgente | ventas | tecnico | paciente | pedir_datos | descartar
  → 4 redactar     (Claude)  primera respuesta por WhatsApp, sin precios ni consejo médico
  → 5 ejecutar     (código)  registra en el "CRM" + avisa al equipo + (opcional) reenvía a n8n/Make
```

## Decisiones de diseño

- **El LLM solo entiende y redacta; las políticas son código.** Pacientes nunca reciben cotización, cirugía en ≤7 días es urgente: lo decide `src/reglas.ts`, no el modelo.
- **Salida estructurada** (zod) del clasificador: el resto del flujo nunca parsea texto libre.
- **Humano en el circuito:** la respuesta queda como *borrador*. Solo se envía sola con `AUTO_ENVIAR=true`.
- **Spam y datos inválidos se descartan antes** de gastar una llamada al modelo.
- **Webhook protegido** con `x-webhook-secret` (variable `WEBHOOK_SECRET`).

## Correr

```bash
npm install
cp .env.example .env      # agrega ANTHROPIC_API_KEY
npm run dev               # Mastra Studio en http://localhost:4111
npm test                  # 12 pruebas (sin LLM)
npm run demo              # 5 solicitudes de ejemplo
```

Probar el webhook:

```bash
curl -X POST localhost:4111/webhook/cotizacion -H 'content-type: application/json' \
  -d '{"nombre":"Dr. Pech","hospital":"Hospital Demo Norte","telefono":"9991234567","perfil":"Cirujano","mensaje":"Necesito una copa de doble movilidad, cirugía en 3 días"}'
```

## Estado honesto

- Sin `ANTHROPIC_API_KEY` corre en **modo reglas** (se ve en el campo `modo`): sirve para probar el cableado, pero **no es el agente**.
- El "CRM" es un archivo (`data/cotizaciones.jsonl`) y el envío de WhatsApp es una bandeja (`data/bandeja.log`); se conectan a n8n/Make con `N8N_WEBHOOK_URL`.
- Es una demo desplegable, **no un sistema en producción**. Pendiente: despliegue, storage persistente, evals con solicitudes reales.
