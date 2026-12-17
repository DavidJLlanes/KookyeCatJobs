import { readFileSync } from 'node:fs';
import { discoverSite } from '../../discovery/discover-site.js';

const DEFAULT_PARALLEL = 6;

/** Lee el TSV del directorio (nº, estado, empresa, web); ignora comentarios (#) y filas vacías. */
function readTable(file) {
  return readFileSync(file, 'utf8').split('\n').filter((l) => l && !l.startsWith('#')).map((line) => {
    const [number, status, name, url] = line.split('\t');
    return { number, status, name, url };
  });
}

export default {
  name: 'discover',
  description: 'Busca la página de empleo de cada web corporativa (uso: discover <fichero.tsv | url> [--only P] [--jobs 6])',
  async run(args, ctx) {
    const target = args._[0];
    if (!target) {
      console.error('Falta el fichero o la URL. Uso: npm run --silent discover -- docs/empresas-leon.tsv');
      return 2;
    }
    const rows = /^https?:\/\//.test(target) ? [{ number: '-', status: '-', name: target, url: target }] : readTable(target);
    // Sondeo: sin reintentos y con timeout corto; una web caída no debe frenar a las otras 199.
    const http = ctx.http({ retries: 0, timeoutMs: 10000 });
    const queue = rows.filter((row) => !args.only || row.status === args.only);
    // Varias webs a la vez (son dominios distintos, el límite por host sigue valiendo). Salida en orden de llegada.
    const worker = async () => {
      for (let row = queue.shift(); row; row = queue.shift()) {
        const found = await discoverSite(row.url, { http });
        const best = found.links.find((l) => !['ERROR', 'ROBOTS'].includes(l.code)) ?? found.links[0];
        const code = found.home !== 'OK' ? found.home : (best?.code ?? 'SIN-ENLACE');
        console.log([row.number, row.name, code, best?.url ?? row.url].join('\t'));
      }
    };
    await Promise.all(Array.from({ length: Math.min(Number(args.jobs) || DEFAULT_PARALLEL, queue.length) }, worker));
    return 0;
  },
};
