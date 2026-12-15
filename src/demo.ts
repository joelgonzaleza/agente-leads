import { mastra } from './mastra/index.js';

const casos = [
  { nombre: 'Dr. Héctor Pech', hospital: 'Hospital Demo Norte', telefono: '999 123 4567', perfil: 'Cirujano', producto: '', mensaje: 'Tengo una artroplastia de cadera el jueves, necesito una copa de doble movilidad. ¿Pueden tener material mañana?' },
  { nombre: 'Lic. Ana Cruz', hospital: 'Clínica Demo Sur', telefono: '9982223344', perfil: 'Compras de hospital', producto: 'RODIA', mensaje: 'Queremos cotizar 12 prótesis totales de rodilla para el próximo trimestre.' },
  { nombre: 'Dra. Mena', hospital: 'Hospital Demo Centro', telefono: '+52 981 555 0011', perfil: 'Cirujano', producto: '', mensaje: '¿Tienen la técnica quirúrgica del vástago corto con collarín en español?' },
  { nombre: 'Luis Gómez', hospital: '', telefono: '9991112233', perfil: 'Paciente', producto: '', mensaje: 'Me duele la cadera, ¿cuánto cuesta la prótesis?' },
  { nombre: 'Promo', hospital: '', telefono: '9990001111', perfil: 'Otro', producto: '', mensaje: 'Best casino bonus, click here' },
];

for (const caso of casos) {
  const run = await mastra.getWorkflow('cotizacionWorkflow').createRun();
  const r = await run.start({ inputData: caso as never });
  if (r.status !== 'success') { console.log('FALLÓ', r.status); continue; }
  console.log(`\n▶ ${caso.nombre} → ${r.result.ruta}  [${r.result.modo}]${r.result.rechazo ? '  rechazo: ' + r.result.rechazo : ''}`);
  if (r.result.respuesta) console.log('  ' + r.result.respuesta.replace(/\n/g, '\n  '));
}
