# Quote-request agent — Ortho Demo (fictional company)

An agent built with **Mastra** and **Claude** that handles quote requests for an orthopedic-implant distributor. It receives each request by **webhook**, understands it, decides where it goes, drafts a first reply and logs everything.

> **About the data.** This agent was built for a real client. For privacy reasons I can't share the client's real data or production setup, so everything in this repo is **fictional**: the company, brand, catalog, hospitals and people. It's an architecture showcase and contains no information about any real client.

```
POST /webhook/cotizacion
  → 1 validar      (rules)   phone, required fields, spam
  → 2 clasificar   (Claude)  free text → type, urgency, implants (tool: buscarImplante), missing data
  → 3 decidir      (rules)   ventas_urgente | ventas | tecnico | paciente | pedir_datos | descartar
  → 4 redactar     (Claude)  first WhatsApp reply, no prices and no medical advice
  → 5 ejecutar     (code)    log to the "CRM" + notify the team + (optional) forward to n8n/Make
```

Code identifiers and route names are in Spanish (the original working language); the descriptions here are in English.

## Design decisions

- **The LLM only understands and writes; policies are code.** Patients never get a quote and surgery within 7 days is urgent. `src/reglas.ts` decides that, not the model.
- **Structured output** (zod) from the classifier, so the rest of the flow never parses free text.
- **Human in the loop:** replies are saved as *drafts*. They're only sent automatically with `AUTO_ENVIAR=true`.
- **Spam and invalid data are dropped before** any model call, so they cost nothing.
- **Protected webhook** with an `x-webhook-secret` header (`WEBHOOK_SECRET` variable).

## Run it

```bash
npm install
cp .env.example .env      # add ANTHROPIC_API_KEY
npm run dev               # Mastra Studio at http://localhost:4111
npm test                  # 12 tests (no LLM needed)
npm run demo              # 5 sample requests
```

Without `ANTHROPIC_API_KEY` the workflow runs in a rules-only mode (reported in the `modo` field of the output), which is meant for local wiring tests.

Try the webhook:

```bash
curl -X POST localhost:4111/webhook/cotizacion -H 'content-type: application/json' \
  -d '{"nombre":"Dr. Pech","hospital":"Hospital Demo Norte","telefono":"9991234567","perfil":"Cirujano","mensaje":"Necesito una copa de doble movilidad, cirugía en 3 días"}'
```

## Integrations

The "CRM" is a file (`data/cotizaciones.jsonl`) and WhatsApp delivery is an outbox log (`data/bandeja.log`). Set `N8N_WEBHOOK_URL` to forward every processed request to an n8n or Make scenario, which can then route it to WhatsApp, Slack, email or a real CRM.
