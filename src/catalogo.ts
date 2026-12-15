// Catálogo FICTICIO de la marca inventada "Nordik". Ningún dato real de clientes o proveedores.
export type Implante = { slug: string; nombre: string; anatomia: 'cadera' | 'rodilla' | 'hombro'; tipo: string; alias: string[] };

export const CATALOGO: Implante[] = [
  { slug: 'orbia', nombre: 'ORBIA', anatomia: 'cadera', tipo: 'Copa de doble movilidad', alias: ['doble movilidad', 'dual mobility'] },
  { slug: 'cupra', nombre: 'CUPRA', anatomia: 'cadera', tipo: 'Copa primaria press-fit', alias: ['press-fit', 'copa'] },
  { slug: 'vastra-mini', nombre: 'VASTRA MINI', anatomia: 'cadera', tipo: 'Vástago corto con collarín', alias: ['vastago corto', 'collarin'] },
  { slug: 'recta', nombre: 'RECTA', anatomia: 'cadera', tipo: 'Vástago recto estándar', alias: ['vastago recto'] },
  { slug: 'vastra', nombre: 'VASTRA', anatomia: 'cadera', tipo: 'Vástago estándar y ctc', alias: ['vastago estandar', 'ctc'] },
  { slug: 'vastra-rev', nombre: 'VASTRA Revisión', anatomia: 'cadera', tipo: 'Vástago largo de revisión', alias: ['vastago largo', 'revision de cadera'] },
  { slug: 'modula', nombre: 'MODULA', anatomia: 'cadera', tipo: 'Sistema modular de revisión', alias: ['modular', 'revision acetabular'] },
  { slug: 'cemento', nombre: 'CEMENTO', anatomia: 'cadera', tipo: 'Vástago cementado', alias: ['cementado', 'charnley'] },
  { slug: 'bipo', nombre: 'BIPO', anatomia: 'cadera', tipo: 'Cabeza bipolar', alias: ['bipolar', 'hemiartroplastia'] },
  { slug: 'rodia', nombre: 'RODIA', anatomia: 'rodilla', tipo: 'Prótesis total de rodilla', alias: ['rodilla', 'artroplastia de rodilla'] },
  { slug: 'humera', nombre: 'HUMERA', anatomia: 'hombro', tipo: 'Hombro anatómico e invertido', alias: ['hombro invertido', 'hombro anatomico'] },
  { slug: 'humera-r', nombre: 'HUMERA R', anatomia: 'hombro', tipo: 'Hombro de revisión', alias: ['revision de hombro'] },
  { slug: 'humera-t', nombre: 'HUMERA T', anatomia: 'hombro', tipo: 'Hombro para trauma', alias: ['fractura de humero', 'trauma de hombro'] },
];

const sinAcentos = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Búsqueda por nombre, alias, tipo o anatomía. Devuelve los más relevantes primero. */
export function buscarEnCatalogo(consulta: string, max = 5): Implante[] {
  const q = sinAcentos(consulta);
  return CATALOGO.map(i => {
    let puntos = 0;
    // nombre o slug cuentan una sola vez; el más largo gana el empate ("vastra mini" > "vastra")
    const coincide = [sinAcentos(i.nombre), i.slug].filter(x => q.includes(x));
    if (coincide.length) puntos += 10 + Math.max(...coincide.map(x => x.length)) / 100;
    for (const a of i.alias) if (q.includes(sinAcentos(a))) puntos += 4;
    if (q.includes(sinAcentos(i.tipo))) puntos += 3;
    if (q.includes(i.anatomia)) puntos += 1;
    return { i, puntos };
  })
    .filter(x => x.puntos > 0)
    .sort((a, b) => b.puntos - a.puntos)
    .slice(0, max)
    .map(x => x.i);
}
