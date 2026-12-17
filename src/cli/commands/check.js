import { probeUrl } from '../../discovery/probe-url.js';

export default {
  name: 'check',
  description: 'Sondea una URL de empleo: robots, JSON-LD y ATS (uso: check <url>)',
  async run(args, ctx) {
    const url = args._[0];
    if (!url) {
      console.error('Falta la URL. Uso: npm run check -- https://empresa.es/empleo');
      return 2;
    }
    const report = await probeUrl(url, { http: ctx.http() });
    console.log(`URL:            ${report.url}`);
    console.log(`Robots:         ${report.robotsAllowed ? 'permitido' : 'PROHIBIDO'}`);
    console.log(`Accesible:      ${report.reachable ? 'sí' : `no${report.error ? ` (${report.error})` : ''}`}`);
    console.log(`Ofertas JSON-LD: ${report.jsonLdPostings}`);
    console.log(`ATS detectado:  ${report.ats.join(', ') || 'ninguno'}`);
    for (const c of report.selectors) {
      console.log(`Selector item:  ${c.selector}  (${c.count} bloques, ${c.matches} coincidencias en la página)`);
      for (const sample of c.samples) console.log(`   · ${sample.text} -> ${sample.url}`);
    }
    console.log(`Veredicto:      ${report.verdict}`);
    return report.reachable ? 0 : 1;
  },
};
