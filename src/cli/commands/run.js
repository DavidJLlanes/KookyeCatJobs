import { runCity } from '../../pipeline/run-city.js';

export default {
  name: 'run',
  description: 'Recoge ofertas de las fuentes activas (opciones: --city, --source)',
  async run(args, ctx) {
    const storage = ctx.storage();
    try {
      const results = await runCity({
        city: ctx.city(),
        sources: ctx.sources(),
        onlySourceId: args.source ?? null,
        deps: {
          storage,
          http: ctx.http(),
          log: ctx.log,
          resolveArea: ctx.areaMatcher(),
          expireAfterMissedRuns: ctx.app.expireAfterMissedRuns,
        },
      });
      const failed = results.filter((r) => r.status === 'error' || r.status === 'blocked').length;
      return failed > 0 && failed === results.length ? 1 : 0;
    } finally {
      storage.close();
    }
  },
};
