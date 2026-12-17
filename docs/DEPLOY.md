# Despliegue en el VPS

Objetivo: `https://djl.com.es/jobs/` ← `/var/www/djl.com.es/jobs`.

**El código vive fuera del webroot** (p. ej. `/opt/kookyecatjobs`); al webroot solo llega `dist/` (web + JSON) por rsync. Así la base de datos y el código nunca son accesibles por web.

## Primera vez

```bash
# 0. Requisitos: Node >= 20, git, rsync, y herramientas de compilación por si better-sqlite3 las necesita
node -v && rsync --version | head -1

# 1. Clonar fuera del webroot
sudo mkdir -p /opt/kookyecatjobs && sudo chown "$USER": /opt/kookyecatjobs
git clone https://github.com/DavidJLlanes/KookyeCatJobs.git /opt/kookyecatjobs
cd /opt/kookyecatjobs
npm ci --omit=dev

# 2. Crear el destino web y darle permisos al usuario que ejecutará el cron
sudo mkdir -p /var/www/djl.com.es/jobs
sudo chown -R "$USER": /var/www/djl.com.es/jobs

# 3. Carpeta de logs y primera publicación (con web vacía: "Aún no hay ofertas")
mkdir -p var/log
./scripts/publish.sh
```

Comprueba `https://djl.com.es/jobs/`. Si `/jobs/` da 404, falta que el sitio sirva esa carpeta: usa [`deploy/nginx/jobs.conf`](../deploy/nginx/jobs.conf).

## Automatizar

```bash
crontab -e      # pegar la línea de deploy/cron/kookyecatjobs.cron (ajusta la ruta si no usas /opt/kookyecatjobs)
```

Cada 3 horas: recoge ofertas y publica. Si la recogida falla por completo, **no se publica** y la web conserva los datos anteriores.

## Actualizar el código

```bash
cd /opt/kookyecatjobs && git pull && npm ci --omit=dev && npm test && ./scripts/publish.sh
```

## Variables útiles

| Variable | Por defecto | Para qué |
|---|---|---|
| `WEB_ROOT` | `/var/www/djl.com.es/jobs` | Destino de `publish.sh` |
| `JOBS_DB_PATH` | `var/jobs.db` | Ruta de la base de datos |
| `JOBS_DIST_DIR` | `dist` | Carpeta de build |
| `LOG_LEVEL` | `info` | `debug` para más detalle |

## Copia de seguridad

Lo único valioso que no está en git es `var/jobs.db` (el historial de ofertas). Las ofertas se regeneran solas desde las fuentes, así que perderla no es grave, pero conviene incluir `var/` en tus copias.

## PWA (instalable en el móvil)

La web incluye `manifest.webmanifest`, `sw.js` e iconos (`web/icons/`). Requiere HTTPS (ya lo tiene `djl.com.es`). Tras `./scripts/publish.sh`, en el móvil: Android/Chrome → menú ⋮ → *Instalar app*; iPhone/Safari → Compartir → *Añadir a pantalla de inicio*. Si se cambia el icono, regenerar con `scripts/make-icons.sh` y subir `VERSION` en `web/sw.js`. En nginx, `deploy/nginx/jobs.conf` evita que `sw.js` quede en caché.
