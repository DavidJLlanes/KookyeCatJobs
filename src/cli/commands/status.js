export default {
  name: 'status',
  description: 'Muestra el estado de cada fuente: última ejecución y ofertas activas',
  async run(args, ctx) {
    const storage = ctx.storage();
    try {
      const latest = new Map(storage.runs.latestPerSource().map((r) => [r.source_id, r]));
      const sources = ctx.sources();
      if (sources.length === 0) console.log('No hay fuentes configuradas.');
      for (const source of sources) {
        const run = latest.get(source.id);
        const active = storage.jobs.countActiveBySource(source.id);
        const state = source.enabled ? 'activa' : 'desactivada';
        const last = run ? `${run.status} el ${run.started_at}${run.error ? ` (${run.error})` : ''}` : 'sin ejecutar';
        console.log(`${source.id.padEnd(28)} ${state.padEnd(12)} ${String(active).padStart(4)} ofertas · ${last}`);
      }
      return 0;
    } finally {
      storage.close();
    }
  },
};
