import { readFileSync } from 'node:fs';
import { discoverSite } from '../../discovery/discover-site.js';

/** Lee el TSV del directorio (nº, estado, empresa, web); ignora comentarios (#) y filas vacías. */
function readTable(file) {
  return readFileSync(file, 'utf8').split('\n').filter((l) => l && !l.startsWith('#')).map((line) => {
    const [number, status, name, url] = line.split('\t');
    return { number, status, name, url };
  });
}

export default {
  name: 'discover',
  description: 'Busca la página de empleo de cada web corporativa (uso: discover <fichero.tsv | url> [--only P])',
  async run(args, ctx) {
    const target = args._[0];
    if (!target) {
      console.error('Falta el fichero o la URL. Uso: npm run --silent discover -- docs/empresas-leon.tsv');
      return 2;
    }
    const rows = /^https?:\/\//.test(target) ? [{ number: '-', status: '-', name: target, url: target }] : readTable(target);
    const http = ctx.http();
    for (const row of rows) {
      if (args.only && row.status !== args.only) continue;
      const found = await discoverSite(row.url, { http });
      const best = found.links.find((l) => !['ERROR', 'ROBOTS'].includes(l.code)) ?? found.links[0];
      const code = found.home !== 'OK' ? found.home : (best?.code ?? 'SIN-ENLACE');
      console.log([row.number, row.name, code, best?.url ?? row.url].join('\t'));
    }
    return 0;
  },
};
