# Arquitectura

## Capas y reglas de dependencia

```
cli ──► pipeline ──► connectors ──► core
 │          │
 │          └──────► storage
 └──► export ──────► storage          web ──► (solo lee data/*.json)
```

Nada importa "hacia arriba". `core` no depende de nada del proyecto.

| Capa | Responsabilidad |
|---|---|
| `core/` | Lo que no sabe de fuentes ni de BD: normalización de texto/fechas/URLs, modelo `buildJob`, ubicación por área, cliente HTTP educado, config, log. |
| `connectors/` | Un conector por tipo de fuente. Recibe una fuente y devuelve ofertas "crudas". No guarda nada. |
| `storage/` | SQLite: migraciones y repositorios (`jobs`, `runs`). Único sitio con SQL. |
| `pipeline/` | Orquesta una fuente (`run-source`) o una ciudad (`run-city`): recoger → normalizar → guardar → caducar. |
| `export/` | Lee la BD, deduplica y genera el JSON público y `dist/`. |
| `discovery/` | Herramientas para decidir qué conector usar con una URL nueva. |
| `web/` | Sitio estático. Solo conoce el contrato de datos. |

## Flujo de una oferta

1. El conector devuelve un objeto crudo `{ title, company, url, locationText, postedAt, description, … }`.
2. `buildJob` lo normaliza (texto limpio, URL sin tracking, fecha ISO, extracto ≤ 280 caracteres) y resuelve el municipio con el área de la ciudad. Si queda fuera del área, se descarta.
3. `jobs-repo.upsertMany` guarda/actualiza. `id = hash(fuente + idExterno|url)` → estable entre ejecuciones.
4. `expireMissing` suma un "no visto" a lo que no apareció y caduca al llegar a `expireAfterMissedRuns` (3). Una fuente que devuelve 0 ofertas de golpe no caduca nada (`status: empty`).
5. `export` deduplica entre fuentes por huella `título+empresa+municipio` (gana la fuente de menor `priority`; las demás quedan en `alsoIn`) y escribe el JSON.

## Contrato de datos (web ⇄ export) — `schemaVersion: 1`

`data/<ciudad>/meta.json`: `schemaVersion, generatedAt, city{slug,name}, total, companies, rings{0..n:etiqueta}, municipalities[{name,ring,count}]`

`data/<ciudad>/jobs.json`: `schemaVersion, generatedAt, jobs[]` con
`id, title, company, municipality, ring, url, postedAt, firstSeenAt, employmentType, salaryText, excerpt, source{id,name}, alsoIn[{id,name,url}]`

Si cambia de forma incompatible: subir `SCHEMA_VERSION` en `export/export-city.js` y `SUPPORTED_SCHEMA` en `web/assets/js/data/load.js`.

## Qué es "el área" de una ciudad

`config/cities/<slug>.json` define municipios en **anillos** (0 capital, 1 alfoz, 2 comarca…) con alias (pedanías, barrios). `ignore` borra frases como "Castilla y León" antes de comparar; `reject` descarta ubicaciones ambiguas (p. ej. "Nuevo León"). La web construye sus filtros a partir de esto.

## Puntos de extensión (sin tocar el núcleo)

- **Nueva ciudad**: `config/cities/<slug>.json` + `config/sources/<slug>.json`. Datos en `data/<slug>/`. (La web fija `CITY_SLUG` en `web/assets/js/config.js`; con varias ciudades, esa constante pasa a venir de la ruta.)
- **Nuevo tipo de fuente**: carpeta en `connectors/<tipo>/index.js` exportando `{ type, collect(source, { http, log }) }` y una línea en `connectors/registry.js`.
- **Nuevo almacén** (p. ej. Postgres): solo `storage/`; el resto usa los repositorios.
- **Páginas por oferta/sector para SEO**: nuevo módulo en `export/` que lea los mismos datos.
- **Alertas (Telegram/email)**: consumidor aparte de `storage` (el bot actual puede leer la BD o `jobs.json`).
