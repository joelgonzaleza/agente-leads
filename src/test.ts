import assert from 'node:assert/strict';
import { buscarEnCatalogo } from './catalogo.js';
import { decidirRuta, normalizarTelefono, validar } from './reglas.js';
import { SolicitudSchema } from './esquemas.js';
import { mastra } from './mastra/index.js';
import { CATALOGO } from './catalogo.js';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

delete process.env.ANTHROPIC_API_KEY; // las pruebas corren sin LLM: solo verifican reglas y cableado
const base = SolicitudSchema.parse({ nombre: 'Dr. X', telefono: '9991234567', perfil: 'Cirujano', mensaje: 'cotizar' });
const clas = (o = {}) => ({ tipo: 'compra' as const, urgencia: 'media' as const, dias_para_cirugia: null, productos: ['rodia'], datos_faltantes: [], resumen: '', ...o });

let n = 0;
const t = (nombre: string, f: () => void | Promise<void>) => Promise.resolve(f()).then(() => console.log('✓', nombre, `(${++n})`));

await t('teléfono se normaliza', () => {
  assert.equal(normalizarTelefono('999 123 4567'), '529991234567');
  assert.equal(normalizarTelefono('+52 999 123 4567'), '529991234567');
  assert.equal(normalizarTelefono('123'), null);
});
await t('validar rechaza spam y datos incompletos', () => {
  assert.equal(validar({ ...base, mensaje: 'casino bonus' }).rechazo, 'Parece spam');
  assert.equal(validar({ ...base, telefono: '12' }).rechazo, 'Teléfono no válido');
  assert.equal(validar({ ...base, nombre: '' }).rechazo, 'Falta el nombre');
  assert.equal(validar(base).rechazo, null);
});
await t('catálogo encuentra por alias y nombre', () => {
  assert.equal(buscarEnCatalogo('necesito doble movilidad')[0].slug, 'orbia');
  assert.equal(buscarEnCatalogo('RODIA')[0].slug, 'rodia');
  assert.equal(buscarEnCatalogo('zzz').length, 0);
});
await t('política: paciente nunca va a ventas', () => {
  assert.equal(decidirRuta(clas(), { ...base, perfil: 'Paciente' }), 'paciente');
  assert.equal(decidirRuta(clas({ tipo: 'compra' }), { ...base, perfil: 'Paciente' }), 'paciente');
});
await t('política: cirugía en ≤7 días es urgente', () => {
  assert.equal(decidirRuta(clas({ dias_para_cirugia: 3 }), base), 'ventas_urgente');
  assert.equal(decidirRuta(clas({ dias_para_cirugia: 30 }), base), 'ventas');
});
await t('compra sin producto pide datos', () => {
  assert.equal(decidirRuta(clas({ productos: [], datos_faltantes: ['producto'] }), base), 'pedir_datos');
});
await t('workflow completo (modo reglas) enruta y registra', async () => {
  const run = await mastra.getWorkflow('cotizacionWorkflow').createRun();
  const r = await run.start({ inputData: { ...base, mensaje: 'Necesito RODIA para cirugía en 2 días' } });
  assert.equal(r.status, 'success');
  assert.equal((r as any).result.ruta, 'ventas_urgente');
  assert.ok((r as any).result.respuesta);
});
await t('workflow descarta spam sin respuesta', async () => {
  const run = await mastra.getWorkflow('cotizacionWorkflow').createRun();
  const r: any = await run.start({ inputData: { ...base, mensaje: 'bitcoin click here' } });
  assert.equal(r.result.ruta, 'descartar');
  assert.equal(r.result.respuesta, null);
});

await t('catálogo: slugs únicos y todo encuentra su propio nombre', () => {
  const slugs = CATALOGO.map(i => i.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  for (const i of CATALOGO) assert.equal(buscarEnCatalogo(i.nombre)[0].slug, i.slug, i.nombre);
});
await t('workflow: paciente se deriva y no se cotiza', async () => {
  const run = await mastra.getWorkflow('cotizacionWorkflow').createRun();
  const r: any = await run.start({ inputData: { ...base, perfil: 'Paciente', mensaje: '¿cuánto cuesta la prótesis de rodilla?' } });
  assert.equal(r.result.ruta, 'paciente');
  assert.ok(!/\$|pesos|descuento/i.test(r.result.respuesta));
});
await t('webhook: la entrada inválida no pasa el esquema', () => {
  assert.equal(SolicitudSchema.safeParse({ perfil: 'Marciano' }).success, false);
  assert.equal(SolicitudSchema.safeParse({}).success, true); // defaults; validar() la rechaza después
});
await t('privacidad: el repo no contiene datos de clientes reales', () => {
  // Palabras armadas por partes para que este archivo no las contenga literalmente.
  const prohibidas = [['Com', 'plex'], ['L', 'épine'], ['L', 'epine'], ['Star ', 'Médica'], ['IM', 'SS'], ['QUAT', 'TRO'], ['TAR', 'GOS'], ['ARA', 'MIS']].map(p => new RegExp(p.join(''), 'i'));
  const raiz = new URL('..', import.meta.url).pathname.replace(/^\/(\w:)/, '$1');
  const archivos: string[] = [];
  const recorrer = (d: string) => { for (const n of readdirSync(d)) { if (['node_modules', '.git', '.mastra', 'data', 'package-lock.json'].includes(n)) continue; const p = join(d, n); statSync(p).isDirectory() ? recorrer(p) : archivos.push(p); } };
  recorrer(decodeURIComponent(raiz));
  assert.ok(archivos.length > 10);
  for (const a of archivos) for (const re of prohibidas) assert.ok(!re.test(readFileSync(a, 'utf8')), `${a} contiene ${re}`);
});
console.log(`\n${n} pruebas OK`);
