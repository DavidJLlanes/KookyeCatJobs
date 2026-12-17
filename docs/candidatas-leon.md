# Fuentes candidatas para León

Estado a 2026-12-16. **Nada de esto está verificado con `npm run check`**: el sandbox de Claude no tiene salida a internet abierta. Las URLs salen de búsquedas web y de una lectura directa (INCIBE). Ejecuta `scripts/probe-candidates.sh` desde el VPS y da de alta solo las que den `Listo: jsonld`.

Leyenda de estado: `leída` (abierta por Claude), `vista` (URL vista en resultados de búsqueda), `sin URL` (hay que buscarla).

Las 200 empresas del PDF de David están en `docs/empresas-leon.tsv`; `npm run --silent discover -- docs/empresas-leon.tsv` busca la página de empleo de cada una.

## Organismos y agencias de colocación

| Fuente | URL | Estado | Anillo | Conector esperado |
|---|---|---|---|---|
| ILDEFE (Ayuntamiento de León) | https://ildefe.es/ (`www` redirige a esta) | **activa** | 0 | conector `wordpress` (categoría 9; 3 ofertas) |
| Talento León (ILDEFE) · ofertas | https://talento.ildefe.es/ofertas-de-trabajo/ | **activada** (`talento-leon`) | 0 | `html-selectors`; vista por WebFetch: 3 ofertas ("Título - Empresa" + enlace "Leer más"), sin ubicación ni fecha; la página marca 2023 |
| Syva (portal propio) | https://syva.es/trabaja-con-nosotros/ | **sin ofertas en su web** | 0 | solo noticias; su botón "Ofertas activas" lleva a `https://syva.epreselec.com/` (ATS Epreselec): `check` da HTTP 405 = muro antibot (CAPTCHA Geetest); pendiente de autorización de Syva |
| Proconsi (portal de talento) | https://proconsi.com/talento/ | **activada** (`proconsi`) | 0 | del PDF (fila V); el PDF enlaza esta misma URL para Noravan (revisar) |
| Oblanca | https://www.oblanca.es/es/trabaja-con-nosotros | **sin listado visible** | 0 | `check`: sin JSON-LD ni bloques repetidos; ¿JavaScript? (caso Scrapling) |
| Renfe | https://empleo.renfe.com | descartada: 3 ofertas en toda España, ninguna en León | 0 | del PDF (fila V); portal nacional, filtrar León |
| DomusVi | https://trabajaconnosotros.domusvi.es | solo JavaScript (candidata a Scrapling) | 0 | del PDF (fila V); portal nacional, filtrar León |
| Securitas | https://jobs.securitas.es | descartada: HTTP 403 (bloqueo) | 0 | del PDF (fila V); portal nacional, filtrar León |
| Junta CyL · convocatorias de empleo público | https://datosabiertos.jcyl.es/web/jcyl/risp/es/sector-publico/convocatoriaspublicas/1284165772128.json | **activa** | 6 | conector `jcyl-convocatorias`; solo la Junta; 3 abiertas de León el 2026-12-16 |
| Universidad de León · convocatorias PTGAS/PDI | https://www.unileon.es/convocatorias-ptgas-pdi | **activa** (a verificar) | 3 | `html-selectors`, `item: div.views-field.views-field-title`; 20 por página; sin fechas ni paginación. `/personal/pas/bolsas-de-trabajo` descartada (resoluciones y reglamentos, no ofertas) |
| Diputación de León · empleo | https://www.dipuleon.es/anuncios-y-convocatorias/empleo/ | **aparcada** | – | la página es un registro de novedades por convocatoria (texto con fecha, sin enlace por oferta) y los plazos vistos ya han cerrado; revisar si aparece una con plazo abierto |
| FGULEM (agencia de colocación ULE + Cámara de Comercio) | https://www.fgulem.es/ofertasempleo.aspx | **activada** (`fgulem`) | html-selectors | ofertas de empresas privadas; empresa y municipio salen de la ficha (`detail`) |
| CEMFE (San Andrés del Rabanedo) | `cemfe.org` da 404 | **sin URL** | – | buscar la web actual |
| Ayuntamientos del alfoz (San Andrés, Villaquilambre, Valverde, Santovenia) | – | **cubiertos por `boe-convocatorias`** | boe-sumario | la sede de Villaquilambre prohíbe el rastreo | gestionan bolsas de empleo; convocatorias también en BOE/BOP |
| FGULEM (Universidad de León) | sin URL (empleo@fgulem.es) | sin URL | 0 | por descubrir |
| ECyL (Junta de Castilla y León) | https://empleo.jcyl.es/web/es/empleo-castilla-leon.html | vista | toda la provincia | probablemente específico (buscador propio) |
| ECyL, oficina virtual | https://empleocastillayleon.jcyl.es/ | vista | toda la provincia | probablemente específico |
| CEMFE (San Andrés del Rabanedo) | http://www.cemfe.org | vista | 1 | por descubrir |
| INCIBE | https://www.incibe.es/empleo | leída | 0 | **ninguno viable**: sin fichas ni JSON-LD, solo bases en PDF y convocatorias cerradas |

Notas de INCIBE: la página no lista ofertas activas; enlaza a `https://www.incibe.es/incibe/empleo/convocatorias-cerradas` y a un PDF de bases generales de 2026. Revisar cuando haya una convocatoria abierta.

## Empresas

| Empresa | Sector | Anillo | Estado |
|---|---|---|---|
| INSUD PHARMA: Chemo, León Farma, Farmalan, mAbxience | farmacéutico | 0 y 1 (Armunia, Villaquilambre) | **descartada**: `jobs.insudpharma.com` es una web de marca (WordPress sin ofertas); "Find your job" enlaza a una búsqueda de LinkedIn, que no se rastrea. Sus ofertas solo llegan vía agregadores con API oficial (Jooble, Adzuna, InfoJobs) |
| Grupo Valcarce | distribución de combustible | por confirmar | sin URL |
| Agroalimentación Mendoza Pérez, Luengo | agroalimentación | por confirmar | sin URL |
| HP (centro de servicios) | tecnología | 0 | sin URL |

## Portales (no scrapear)

- **Indeed, LinkedIn, Glassdoor, ZipRecruiter**: la regla que lo prohibía se retiró el 2026-12-17; técnicamente siguen bloqueados por `robots.txt` (ver `CLAUDE.md`).
- **InfoJobs, Adzuna, Jooble**: usar solo APIs oficiales (ver "Plan futuro" en CLAUDE.md).

## Cómo verificar

```bash
./scripts/probe-candidates.sh            # sondea todas las URLs con estado "vista"
npm run check -- https://empresa.es/empleo   # una sola
```

Si el veredicto es `Listo: jsonld`, se añade a `config/sources/leon.json` (ver `docs/ADDING-A-SOURCE.md`). Si detecta un ATS (Personio, Workable, Teamtailor…), se anota aquí y se pospone al conector de ese ATS.
