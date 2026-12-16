# KookyeCat Jobs

Buscador de empleo que junta **portales** y **webs de empresas locales** en un solo sitio. Hoy: **León y alrededores**. Sin registro.

Publicado en `https://djl.com.es/jobs/`.

## Cómo funciona

```
fuentes (webs de empresas, APIs)
        │  npm run run        (recolector, cada pocas horas)
        ▼
 SQLite (var/jobs.db)         ← ofertas normalizadas, con caducidad
        │  npm run build      (deduplica y exporta)
        ▼
 dist/  = web/ + data/leon/{jobs,meta}.json
        │  scripts/publish.sh (rsync)
        ▼
 /var/www/djl.com.es/jobs     ← web estática, sin servidor de aplicaciones
```

## Empezar

```bash
npm install
npm test                      # tests (no necesitan internet)
npm run jobs                  # ayuda del CLI
npm run check -- https://empresa.es/empleo    # ¿se puede leer esa web de empleo?
npm run run                   # recoger ofertas de las fuentes activas
npm run build && npm run serve                # ver la web en http://localhost:8080
node scripts/demo-data.js && npm run serve    # ver la web con ofertas FALSAS de demostración
```

## Dónde está cada cosa

Ver [CLAUDE.md](CLAUDE.md) (reglas, estructura, registro de avances y plan futuro) y la carpeta [docs/](docs/):

- [ARCHITECTURE.md](docs/ARCHITECTURE.md): capas, contrato de datos y cómo ampliar sin refactorizar.
- [ADDING-A-SOURCE.md](docs/ADDING-A-SOURCE.md): cómo añadir una empresa o portal.
- [DEPLOY.md](docs/DEPLOY.md): despliegue en el VPS y cron.

## Estado

Fase 0 completada: base del proyecto, recolector genérico (JSON-LD `JobPosting`), almacenamiento, exportación y web. **Aún no hay fuentes reales activas**: el siguiente paso es rellenar `config/sources/leon.json` con empresas de León.
