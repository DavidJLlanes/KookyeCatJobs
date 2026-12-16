import { buildSite } from '../../export/build-site.js';

export default {
  name: 'build',
  description: 'Genera dist/ (web + datos JSON) listo para publicar (opción: --city)',
  async run(args, ctx) {
    const storage = ctx.storage();
    try {
      const meta = buildSite({
        webDir: ctx.paths.web,
        distDir: ctx.paths.dist,
        city: ctx.city(),
        sources: ctx.sources(),
        storage,
      });
      ctx.log.info(`dist/ listo: ${meta.total} ofertas de ${meta.companies} empresa(s) en ${meta.city.name}`);
      return 0;
    } finally {
      storage.close();
    }
  },
};
