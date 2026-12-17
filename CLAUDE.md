# KookyeCatJobs

Agregador de ofertas de empleo: portales + webs de empresas locales. **Hoy solo León y alrededores**, pero diseñado para añadir ciudades sin refactorizar.

Despliegue: `https://djl.com.es/jobs/` → `/var/www/djl.com.es/jobs` (web estática; el código NO vive en el webroot).

> Este archivo es la memoria del proyecto. **Actualízalo en cada sesión**: añade lo hecho en "Registro" y mueve/añade ideas en "Plan futuro".

## Reglas del proyecto

- Hablar y documentar en **español** (código e identificadores en inglés).
- Node ≥ 20, ESM. Dependencias permitidas: `better-sqlite3` (almacén) y `cheerio` (analizar HTML con selectores CSS en el conector `html-selectors`; es el equivalente en Node del parser de Scrapling). Cualquier otra necesita justificación aquí.
- Herramientas en otros lenguajes (p. ej. Scrapling, Python): solo como programa externo opcional en `tools/`, con su propio entorno virtual, llamado por un conector. Nada del núcleo ni de `npm test` puede depender de ellas.
- **Una responsabilidad por archivo**. Objetivo ≤ 120 líneas; nunca > 200. Si crece, se divide.
- Dirección de dependencias (nada importa "hacia arriba"):
  `core` ← `connectors` ← `pipeline` ← `cli`; `storage` lo usan `pipeline` y `export`; `web` solo lee `data/*.json`.
- Una ciudad nueva = 2 archivos de config (`config/cities/<slug>.json`, `config/sources/<slug>.json`). Si hace falta tocar código, es un fallo de diseño.
- Un conector nuevo = una carpeta en `src/connectors/` + una línea en el registro.
- Rastreo educado: respetar `robots.txt`, User-Agent identificable, límite por host, timeouts.
- Mostrar solo título, empresa, extracto corto y **enlace al original**. No copiar descripciones completas.
- Web: sin registro, sin cookies, sin dependencias. Los datos se pintan **siempre con `textContent`** (nunca `innerHTML`).
- Cada módulo con lógica lleva test en `test/` (espejo de `src/`). `npm test` debe pasar antes de cada commit.
- Commits pequeños y en español.

## Estructura

```
config/        app.json, cities/<slug>.json, sources/<slug>.json
src/core/      modelo, normalización, ubicación, HTTP educado, config, log
src/storage/   SQLite: migraciones y repositorios
src/connectors/ un conector por tipo de fuente (jsonld, …) + registro
src/pipeline/  run-source, run-city, build de ofertas
src/export/    dedupe, JSON estático por ciudad, build del sitio
src/discovery/ sondeo de URLs (¿JSON-LD? ¿qué ATS usa?)
src/cli/       comandos: run, build, status, check
web/           sitio estático (vanilla JS en módulos pequeños)
scripts/       publish.sh, refresh.sh, serve.js
deploy/        nginx y cron
docs/          ARCHITECTURE, ADDING-A-SOURCE, DEPLOY
test/          tests + fixtures
```

## Registro (qué se ha hecho)

- **2026-12-16 · Fase 0 (base completa)** — Repo vacío → proyecto funcional, 54 tests en verde, archivo más largo: 85 líneas.
  - Arquitectura: recolector Node + SQLite en el VPS → JSON estático por ciudad → web vanilla en `/jobs`.
  - `core/`: normalización (texto, fechas, URLs, tipo de contrato), modelo `buildJob`, ubicación por área con anillos, cliente HTTP educado (robots.txt, límite por host, reintentos, timeouts, tope de tamaño).
  - `storage/`: SQLite con migraciones; repos `jobs` (upsert + caducidad) y `runs`.
  - `connectors/jsonld`: lee `JobPosting` (JSON-LD) en listados y fichas de detalle (`followLinks`).
  - `pipeline/`, `export/` (dedupe entre fuentes, `jobs.json`/`meta.json` versionados), `discovery/` (`npm run check -- <url>`), CLI (`run`, `build`, `status`, `check`).
  - `web/`: buscador estático (texto, zona, municipio, orden, estado en la URL, paginación), estilo Kookye Cat, página `bot.html` del rastreador. Verificada en Chrome headless (escritorio y móvil).
  - Despliegue: `scripts/publish.sh` + `refresh.sh`, `deploy/nginx`, `deploy/cron`, `docs/DEPLOY.md`.
  - Config de León: 18 municipios en 3 anillos (propuesta, ajustable). **Sin fuentes reales todavía** (solo un ejemplo desactivado).
  - Pendiente de hacer por David en el VPS: clonar en `/opt/kookyecatjobs`, crear `/var/www/djl.com.es/jobs`, `npm ci --omit=dev`, `./scripts/publish.sh`, instalar el cron (pasos en `docs/DEPLOY.md`).

- **2026-12-16 · Investigación de fuentes (León)** — Búsqueda de empresas y organismos con página de empleo.
  - `docs/candidatas-leon.md`: lista de candidatas con estado (leída / vista / sin URL). **Nada verificado con `check`** (el sandbox no tiene internet abierto).
  - `scripts/probe-candidates.sh`: sondea las URLs de ese documento con `npm run check`; para ejecutar en el VPS.
  - Hallazgos: INCIBE (`/empleo`) no publica fichas ni JSON-LD, solo bases en PDF y convocatorias cerradas → sin conector viable por ahora. INSUD PHARMA (Chemo, León Farma, Farmalan, mAbxience) es el mayor empleador con ofertas, pero solo se ha visto en agregadores. ILDEFE, FGULEM, ECyL y CEMFE son agencias/portales públicos por sondear.

- **2026-12-16 · Primera fuente real: ECyL (datos abiertos)** — Resultado de `probe-candidates.sh` en el VPS: ninguna web dio JSON-LD (cemfe.org 404; ILDEFE, INCIBE y el buscador de ECyL sin JSON-LD ni ATS). La Junta publica las ofertas como JSON abierto (CC BY 4.0, diario).
  - Conector nuevo `src/connectors/ecyl-opendata/` (`index.js` + `map-offer.js`), registrado; filtra por `options.provinces` (["León"]); el dataset no trae empresa → `source.company` = "Oferta pública ECyL".
  - Fuente `ecyl-opendata` activada en `config/sources/leon.json`. `http.maxBytes` sube de 2 MB a 8 MB (el JSON regional pesa ~1,6 MB y crece).
  - **Fallo detectado en la primera ejecución real** (328 ofertas, 0 descartadas): el conector añadía la provincia a la ubicación ("Ponferrada, León") y el filtro de área reconocía "León" → toda la provincia entraba como capital (anillo 0). Corregido: la ubicación es solo el municipio y la fuente no lleva `defaultLocation`. Regla: **nunca pasar la provincia en `locationText`** ("León" es a la vez ciudad y provincia). Hay test de regresión.
  - **Segundo fallo**: ECyL escribe el artículo al final ("Bañeza (La)", "Robla (La)", "Pola de Gordón (La)") y el filtro no los reconocía (~27 ofertas del anillo 2 perdidas). `map-offer.js` lo normaliza a "La Bañeza". Tras el filtro quedaron 142 ofertas y 186 descartadas; las mayores descartadas por municipio: Ponferrada 36, Villablino 12, Toreno 10, Bembibre 9, Sahagún 6, Cacabelos 6.
  - 62 tests en verde (8 nuevos, fixture `test/fixtures/json/ecyl-ofertas.json`). **Estructura del JSON vista solo por una muestra de 1500 bytes**: falta la primera ejecución real en el VPS para confirmarlo.

- **2026-12-16 · INSUD PHARMA descartada como fuente directa** — `jobs.insudpharma.com` es WordPress de marca sin ofertas (sitemap y API REST sin tipo de oferta); su botón "Find your job" va a una búsqueda de LinkedIn (no rastreable por regla del proyecto). Sus ofertas solo llegarán por APIs oficiales de agregadores. ILDEFE: `www.ildefe.es` redirige (301) a `ildefe.es`; mi primer sondeo sin `-L` salió vacío por eso. Pendiente de mirar su sección de ofertas.

- **2026-12-16 · ILDEFE y conector `wordpress`** — ILDEFE no tiene JSON-LD, pero sus ofertas son entradas de WordPress (categoría 9 "Ofertas de Empleo", 3 ofertas) legibles por la API REST. Su contenido es código Divi con los datos en campos personalizados que la API no devuelve → solo título, enlace y fecha.
  - Conector genérico `src/connectors/wordpress/` (`index.js` + `map-post.js`): `categories`, `titleStrip`, `perPage`. Reutilizable en cualquier web WordPress. Solo lee la primera página (100 entradas).
  - Fuente `ildefe` activada (prioridad 4, ubicación por defecto León; ILDEFE es intermediaria y no informa de la empresa).
  - `docs/ADDING-A-SOURCE.md` ahora lista los tres conectores. 67 tests en verde.

- **2026-12-16 · Decisión: sin APIs de agregadores** — Adzuna es de pago (descartada por David) y Jooble/InfoJobs llevan clave y cupos; David prefiere no depender de APIs. Fuentes = webs propias de empresas y organismos públicos. Búsqueda de webs de empleo de Valcarce, Luengo, mAbxience, HP: **solo salen agregadores** (Jooble, Jobijoba, Jobtoday, InfoJobs); Luengo publica en un portal externo, no en su web. Sin URL de carreras propia verificada.

- **2026-12-16 · Convocatorias de empleo público de la Junta** — Dataset de datos abiertos `convocatoriaspublicas/1284165772128.json` (346 registros, 3,5 MB): 247 convocatorias + 99 bolsas, **solo organismos de la Junta** (nada de Ayuntamiento de León, Diputación ni ULE). Arrastra histórico desde 2011: el 2026-12-16 solo 32 abiertas (25 de Valladolid, 3 de León).
  - Conector `src/connectors/jcyl-convocatorias/` (`index.js` + `map-offer.js`), registrado y activado (prioridad 6). Filtra por `options.provinces` (obligatorio) y por plazo vigente (`fecha_de_finalizacion` ≥ hoy; sin fecha → descartada). En este dataset `municipio` es una **lista de provincias** ("Burgos, León, Salamanca, Valladolid") o null: se compara por elemento, también contra `organismo_gestor` ("Delegación Territorial de León"), y la ubicación que se pasa es la provincia buscada.
  - `run-source` pasa ahora `clock` al conector (para probar el filtro de fechas). 73 tests en verde (6 nuevos, fixture `test/fixtures/json/jcyl-convocatorias.json`).
  - Pendiente de confirmar en el VPS: la primera ejecución real (esperadas ~3 ofertas) y qué hacer con las bolsas sin `fecha_de_finalizacion`.

- **2026-12-17 · Regla retirada: scraping de LinkedIn, Indeed, Glassdoor y ZipRecruiter** — David elimina la prohibición de rastrear esos portales (antes: "No scrapear fuentes que lo prohíban (Indeed, LinkedIn…); usar APIs oficiales"). Sigue en pie el resto del rastreo educado (robots.txt, User-Agent, límite por host, timeouts). **Ojo práctico**: el cliente HTTP respeta `robots.txt` y esos portales lo bloquean, así que quitar la regla no basta para rastrearlos; haría falta otra vía de acceso (decisión pendiente). Esto reabre el descarte de INSUD PHARMA, cuyas ofertas están en una búsqueda de LinkedIn. También se evaluó Scrapling (Python) frente a Cheerio (Node): propuesta de conector `html-selectors` con Cheerio y Scrapling reservado a webs con JS; **a la espera de que David elija**.

- **2026-12-17 · Conector `html-selectors` (Cheerio) y revisión de repos de scraping** — Comparados Scrapling, Scrapy, Crawlee, Crawl4AI, Firecrawl, JobSpy, extruct y Cheerio. Conclusión: lo que nos faltaba era un parser de selectores CSS, no un framework de rastreo; se añade **`cheerio`** (única dependencia nueva) y no Python.
  - `src/connectors/html-selectors/` (`index.js` + `extract.js`): `options.item/title/link/company/location/date/next/maxPages`. Paginación con tope duro de 10 páginas. Una web nueva = solo config. Usa el cliente HTTP educado (robots.txt, límite por host).
  - 80 tests en verde (7 nuevos, fixtures `test/fixtures/html/`). `npm audit` marca `css-what` (moderado): solo es explotable si el selector lo controla un atacante; aquí los selectores salen de nuestra config. **No** aplicar `npm audit fix --force` (baja Cheerio a 0.22).
  - **Scrapling queda en reserva**: solo si aparece una web que exija JavaScript o cambie mucho de maquetación (adaptive). Se montaría en `tools/` con venv propio.
  - Descartado: JobSpy (LinkedIn/Indeed/Glassdoor/ZipRecruiter con proxies para evitar bloqueos; JobFunnel está archivado desde dic. 2025).
  - Sin web real todavía que use `html-selectors`: falta sondear Ayuntamiento de León, ULE y Diputación desde el VPS.

- **2026-12-17 · Sondeo de webs públicas de León y `check` con sugerencia de selectores** — Páginas vistas en el VPS: Ayuntamiento de León (solo Transparencia/OEP y formularios en PDF, **no hay listado de convocatorias abiertas**; las vivas estarán en su sede electrónica), ULE (`/convocatorias-ptgas-pdi`, `/personal/pas/bolsas-de-trabajo`: sin JSON-LD ni PDFs; el listado no se ve con un grep simple) y Diputación (`/anuncios-y-convocatorias/empleo/...`: 281 `<li>` y nada reconocible). Ninguna con JSON-LD.
  - `npm run check -- <url>` ahora detecta bloques HTML repetidos y propone el selector `item` con ejemplos (`src/discovery/suggest-selectors.js`, ignora nav/header/footer, mínimo 3 bloques con enlaces distintos). Si no hay ninguno, el veredicto avisa de que quizá se cargue con JavaScript (caso de Scrapling). 83 tests en verde.
  - Pendiente: ejecutar `check` en el VPS sobre ULE y Diputación y, según salga, configurar `html-selectors`.

- **2026-12-17 · Primera fuente `html-selectors`: Universidad de León** — `check` en el VPS: `/convocatorias-ptgas-pdi` (robots permitido, 20 convocatorias en `div.views-field.views-field-title`) → fuente `ule-convocatorias` activada (prioridad 3, empresa "Universidad de León", ubicación León). `/personal/pas/bolsas-de-trabajo` descartada (PDFs de resoluciones y reglamentos). Diputación: los selectores detectados eran de menús (falso positivo) → `suggest-selectors` ahora ignora clases `menu|nav|breadcrumb|pager|paginat|footer|header|sidebar|social`; su listado real sigue sin verse. 84 tests.
  - Límites conocidos de `ule-convocatorias`: la página no da fechas, así que puede incluir convocatorias ya cerradas mientras sigan listadas; solo se lee la 1.ª página (20). **Verificado en el VPS (2026-12-17)**: 20 encontradas, 20 nuevas, 0 descartadas; la web publica 188 ofertas de 4 fuentes. Falta comprobar a ojo si hay convocatorias ya cerradas entre las 20.

- **2026-12-17 · Diputación aparcada y nuevas pistas** — La página `convocatorias-de-empleo-urgente-y-temporal` de la Diputación es un registro de novedades (líneas "fecha: Publicación BOP. Plazo de solicitudes del … al …"), sin enlace por oferta y con los plazos vistos ya cerrados → no se configura. Búsqueda de pistas: casi todo son agregadores; la más prometedora es **FGULEM** (agencia de colocación de la ULE y la Cámara; ofertas de empresas privadas de León; dominio `fgulem.es`). También: CEMFE (sin URL), bolsas de los ayuntamientos del alfoz (San Andrés, Villaquilambre, Valverde, Santovenia) y la Feria de Empleo de la Cámara. Pendiente: sondear `fgulem.es` desde el VPS.

- **2026-12-17 · Fuente FGULEM** — `check` en el VPS: `www.fgulem.es/ofertasempleo.aspx` (robots permitido, 8 fichas `div.card-body` con enlace a `ofertaempleo.aspx?id=N`). Fuente `fgulem` activada con `html-selectors` (`item: div.card-body`, `title: h4.card-title`; prioridad 2, empresa genérica "Empresa vía FGULEM"). `empleo.aspx` y `practicas.aspx` descartadas (prácticas/becas, no empleo).
  - **Verificado en el VPS (2026-12-17)**: 8 encontradas, 8 nuevas, 0 descartadas; la web publica 196 ofertas de 5 fuentes.
  - Sin paginación (las 8 son todas). **Fallo detectado**: el listado no da empresa ni municipio y se asumía León, pero la ficha `ofertaempleo.aspx?id=N` trae `<li><strong>Empresa:</strong> …` y `Ubicación: Ponferrada (León)` → una oferta de Ponferrada salía como León.
  - Solución: `html-selectors` admite `options.detail` (`{company:"Empresa:", location:"Ubicación:"}`): abre cada ficha (tope 50 por ejecución, fallo de ficha = se conserva el listado) con `src/connectors/html-selectors/detail.js`; a la ubicación se le quita el "(León)" final. 86 tests. **Verificado en el VPS (2026-12-17)**: 8 encontradas, 2 actualizadas, 6 descartadas (fuera del área); quedan 2 de León. Las 6 antiguas siguen publicadas hasta caducar (3 ejecuciones sin verlas). La web publica 197 ofertas de 7 empresas.

- **2026-12-17 · Ayuntamientos del alfoz: pistas** — Búsqueda: las convocatorias de San Andrés, Villaquilambre y Valverde de la Virgen salen en el **BOE** (sección II.B "Oposiciones y concursos", administración local, plazo de 20 días hábiles desde su publicación) y en el BOP; sus webs usan sede electrónica (`sedeelectronica.villaquilambre.es`, `aytovalverdedelavirgen.sedelectronica.es`; San Andrés sin URL confirmada). Idea más rentable que tres webs: un conector `boe-sumario` con la API abierta del BOE (`https://www.boe.es/datosabiertos/api/boe/sumario/AAAAMMDD`, sin clave) que filtre ayuntamientos y entidades de León (también Ayuntamiento de León, Diputación, ULE). **Sin verificar** (el sandbox no llega al BOE): falta probar formato y robots desde el VPS.

- **2026-12-17 · Conector `boe-sumario` (BOE)** — Sondeo en el VPS: la API del BOE responde JSON con `Accept: application/json` (`data.sumario.diario[].seccion[].departamento[].epigrafe[].item`). `sedeelectronica.villaquilambre.es` **prohíbe el rastreo por robots.txt** (no se toca); `www.villaquilambre.es` es un blog de noticias; la sede de Valverde de la Virgen dio timeout.
  - `src/connectors/boe-sumario/` (`index.js` + `parse-sumario.js`): lee los últimos `days` (28) sumarios, salta domingos, ignora 404, y de la sección 2B · "Administración Local" conserva las convocatorias de entidades cuya provincia está en `options.provinces` (entre paréntesis en el título, o el propio municipio si es "Ayuntamiento de León"). Empresa = entidad, ubicación = municipio, enlace al texto del BOE. Fuente `boe-convocatorias` activada (prioridad 6).
  - `http.getText(url, { accept })` admite ahora un `Accept` propio (el cliente enviaba `text/html` primero).
  - Límites: el título del BOE dice solo "varias plazas" (los puestos están dentro del texto; mejora posible: leer `txt.php?id=`); no cubre Diputación/universidades si no llevan "(León)"; no hay fecha de cierre (se muestra la nota de 20 días hábiles); 28 peticiones por ejecución. 92 tests. **Verificado en el VPS (2026-12-17)**: robots.txt lo permite; 7 encontradas, 6 nuevas, 1 descartada (fuera del área); tarda ~35 s por las 28 peticiones. La web publica 203 ofertas de 10 empresas.

- **2026-12-17 · `boe-sumario`: puestos en el título** — Tras recoger las convocatorias, el conector abre el texto de cada una en el BOE (`txt.php?id=`, tope 30 por ejecución) y busca párrafos "Cuatro plazas de Oficial/a de Policía Local, …" (`src/connectors/boe-sumario/positions.js`): título = "4× Oficial/a de Policía Local; 2× Auxiliar Administrativo" (máx. 180 caracteres, sin duplicados). Si el texto no se puede leer o no hay párrafos reconocibles, se queda el título genérico. 94 tests. **Verificado en el VPS (2026-12-17)**: el HTML real del BOE trae `<p class="parrafo_2">Dos plazas de Auxiliar Administrativo adscrito al servicio del Polideportivo…</p>` y el parser lo lee (→ "2× Auxiliar Administrativo"); ejecución completa: 6 actualizadas. Caducaron las 6 ofertas antiguas de FGULEM y 1 de la ULE; la web publica 196 ofertas de 9 empresas.

- **2026-12-17 · Directorio de 200 empresas de León (PDF de David)** — `empresas_empleo_leon.pdf` (prospección: solo 7 filas con portal de ofertas identificado, 3 "C"/"V" locales y el resto "P" = pendiente, **sin ofertas verificadas**). Filas V/C con URL real sacada de los enlaces del PDF: Syva, Proconsi, Oblanca, Renfe (`empleo.renfe.com`), DomusVi (`trabajaconnosotros.domusvi.es`), Securitas (`jobs.securitas.es`); el PDF enlaza la URL de Proconsi también para Noravan (probable error). Fuente nueva a sondear: **Talento León** (`talento.ildefe.es/ofertas-de-trabajo/`, 3 ofertas vistas por WebFetch). Las ~190 filas P no son fuentes: son nombres para buscar su portal de uno en uno. Todas añadidas a `docs/candidatas-leon.md` como "por sondear". Pendiente: `./scripts/probe-candidates.sh` en el VPS.

- **2026-12-17 · Talento León y Proconsi** — `check` en el VPS: **Talento León** (`talento.ildefe.es/ofertas-de-trabajo/`, 3 ofertas: TEDRA, AQUACORP, Leasba) y **Proconsi** (`proconsi.com/talento/`, 6 ofertas, plugin WPR Grid) leen bien con `html-selectors`; ambas activadas (prioridades 3 y 2, ubicación por defecto León). **Syva**: su web solo trae noticias, pero el botón "Ofertas activas" lleva a `syva.epreselec.com` (ATS Epreselec) → por sondear. **Oblanca**: sin listado visible (¿JavaScript?). Renfe/DomusVi/Securitas sin sondear (portales nacionales).
  - Dudas: la página de Talento León figuraba como modificada en 2023 (puede estar desactualizada: si sus 3 ofertas no cambian nunca, no caducarán); en Proconsi la empresa de cada oferta puede no ser Proconsi (un fragmento mostraba "Noravan, empresa") y no hay ubicación en el listado. **Verificado en el VPS (2026-12-17)**: `talento-leon` 3 encontradas (3 en la base), `proconsi` 6 encontradas y 5 en la base (dos comparten enlace o fingerprint); 0 descartadas. La web publica 204 ofertas de 11 empresas. `syva.epreselec.com` responde **HTTP 405** al cliente (robots permitido): no se puede leer así; aparcada.

- **2026-12-17 · Syva: diagnóstico** — `curl` en el VPS a `syva.epreselec.com` (`/`, `/robots.txt`, `/sitemap.xml`): las tres rutas devuelven HTTP 405 con el mismo HTML de 13580 bytes, detrás de CloudFront. El cuerpo es una página "Pardon Our Interruption" con CAPTCHA de Geetest (`gt.js`): **muro antibot, no un fallo del cliente**. Decisión: no se evade (ni CAPTCHA, ni disfraz de navegador). Vías limpias: pedir a Syva autorización para `KookyeCatJobsBot` o un feed de ofertas; mientras tanto, entrada manual si David quiere. Fuente no configurada.

- **2026-12-17 · Renfe, DomusVi y Securitas sondeadas** — `check` en el VPS. **Renfe** (`empleo.renfe.com`, SAP SuccessFactors): el listado `/search/` sí viene en el HTML (`li.job-tile`, `a.jobTitle-link`), pero hay solo 3 ofertas en toda España y 1 en el sitemap (Madrid); con el filtro de León no sale nada → **descartada por falta de ofertas** (reabrir si publican en León; el sitemap lleva la ciudad en la URL `/job/<Ciudad>-…`). **DomusVi** (`trabajaconnosotros.domusvi.es`): sin JSON-LD ni listado en el HTML (¿JavaScript?) → candidata a Scrapling. **Securitas** (`jobs.securitas.es`): HTTP 403 → bloqueo, no se evade, descartada.

- **2026-12-17 · Wacker León (ex ADL BioPharma) y PCI Pharma** — Búsqueda de portales propios de grandes empleadores de León (el resto de resultados eran agregadores). **Wacker** (`jobs.wacker.com`, SuccessFactors, ~350 empleados en León): robots permite `/search/` (veta `/services/`, `/applybutton/`…); el sitemap trae unas 100 ofertas globales y **solo 1 de León** (las URLs llevan la ciudad: `/job/Le%C3%B3n-…`); el listado `/search/` no trae ofertas en el HTML (JavaScript) → **descartada por pocas ofertas**. **PCI Pharma Services** (`www.pci.com/careers`): HTTP 429 (limitación de ritmo) → pendiente, sin insistir; publica en su web propia, y `dejobs.org` es un espejo de terceros que no se usa. Sacyl/CAULE publica bolsas como convocatorias (PDF), no ofertas → aparcado. Pista nueva: ETT con ofertas locales (Eurofirms, Randstad, Adecco, Manpower, Gi Group).

- **2026-12-17 · ETT sondeadas** — `check` en el VPS. **Eurofirms**: robots.txt lo prohíbe → no se toca. **Adecco** (`/ofertas-de-trabajo/leon`): sin listado en el HTML (JavaScript). **Randstad** (`/candidatos/ofertas-empleo/p-leon/`): devuelve la plantilla genérica (enlaces a Madrid y Barcelona), sin fichas de León → descartadas. Manpower y Gi Group sin sondear. Conclusión de la tanda: las webs de empresa y ETT aportan poco en León; el volumen está en agregadores (descartados) y en organismos públicos (ya cubiertos).

- **2026-12-17 · Revisión de calidad de lo publicado** — Datos del VPS (204 ofertas): ECyL 162, ULE 21, Proconsi 5, Talento León 3, Diputación 3, Junta 3, ILDEFE 3, Villaquilambre 2, FGULEM 2 (FisioEras, GRUPO APRS), Ayto. de León 1. Hallazgos: **Proconsi** solo tenía 2 ofertas reales de 5 (el resto: evento "Expo León", entrada de blog, premio de máster) → `html-selectors` admite `options.exclude` (regex sobre el título) y Proconsi usa `^(Expo|Premio|Mirando)`; las 3 antiguas caducan solas. **ECyL**: empresa "Oferta pública ECyL" (engañosa: son empresas privadas sin nombre en el dataset) → "Empresa vía ECyL" (como FGULEM). **ULE**: 21 convocatorias de 2026, títulos en mayúsculas; sin fechas no se sabe cuáles están cerradas (pendiente). Talento León: 3 ofertas reales, con la empresa dentro del título ("… – Leasba"). 95 tests.

- **2026-12-17 · ULE: descartar convocatorias vencidas** — Una ficha de la ULE (`/convocatorias-ptgas-pdi/<convocatoria>`) trae "Fecha de inicio / Fecha fin de presentación de instancias" (p. ej. fin "16 Dic, 2026": ya cerrada hoy y aún publicada). `detail` admite ahora `deadline` (etiqueta del plazo): se lee en cada ficha y se descartan las ofertas con plazo anterior a hoy; `extractLabeled` entiende también etiqueta y valor en elementos hermanos (`<div>Etiqueta</div><div>valor</div>`, estilo Drupal). Nuevo `core/normalize/es-date.js` (`parseSpanishDate`: "16 Dic, 2026", "16 de diciembre de 2026", "16/12/2026"; acepta fechas futuras). `ule-convocatorias` usa `detail: { deadline: "Fecha fin de presentación de instancias" }` (tope 50 fichas/ejecución). 98 tests. **Sin verificar en el VPS**: la estructura real del HTML de la ficha se dedujo del texto; si no encuentra la fecha, la oferta se conserva (no se pierde nada).

- **2026-12-17 · ULE verificada y regla "fuente vacía" corregida** — Comprobado en el VPS (`curl` a las 21 fichas): **todas** tienen "Fecha fin" ya pasada (la más tardía, 16 Dic 2026), así que `detail.deadline` funciona y devolver 0 era correcto. El fallo era otro: la salvaguarda "0 ofertas = fuente rota → no caducar nada" dejaba publicadas las 21 vencidas. Ahora `enrichFromDetails` marca el array con `filteredOut` (nº descartadas por plazo) y `run-source` solo considera sospechosa una fuente con 0 ofertas **y** `filteredOut` vacío; si todo está vencido, el estado es `ok` y las antiguas caducan a las 3 ejecuciones. Regla general para conectores que filtran por fecha: exponer `filteredOut` (aplicado también a `jcyl-convocatorias`). 100 tests.

- **2026-12-17 · Títulos más limpios (ULE y Talento León)** — `html-selectors` admite dos retoques del título (`src/connectors/html-selectors/title.js`): `sentenceCase` (un título TODO EN MAYÚSCULAS pasa a frase; conserva siglas como PDI/PTGAS, números romanos y códigos con cifras; nuevo `core/normalize/sentence-case.js`) y `companyFromTitle` (regex con un grupo: ese grupo es la empresa y se quita del título; la empresa de `options.company` manda si existe). ULE usa `sentenceCase`; Talento León usa `companyFromTitle` para "… – Leasba". Límite: con varios guiones coge el último tramo como empresa. 103 tests. **Sin verificar en el VPS**: al cambiar el título cambia la huella, pero la oferta se actualiza por enlace, no se duplica.

- **2026-12-17 · Descubrimiento automático para las 200 empresas del PDF** — El PDF de David trae, en cada fila, el enlace «Web» a la web corporativa (las 193 filas P no tenían portal de ofertas, solo la portada). Extraídos con `pypdf` a `docs/empresas-leon.tsv` (nº, estado, empresa, web). Nuevo comando `npm run --silent discover -- docs/empresas-leon.tsv`: para cada web lee la portada (robots + límite por host), busca enlaces "trabaja con nosotros / ofertas / empleo / careers" (`src/discovery/find-careers-links.js`: puntúa texto y ruta, descarta noticias/privacidad/redes, admite ATS conocidos), sondea los 2 mejores con `probeUrl` y escribe una línea TSV por empresa: nº, empresa, código (`LISTO-jsonld(n)`, `ATS:x`, `SELECTORES(n)`, `SIN-LISTADO`, `SIN-ENLACE`, `ROBOTS`, `SIN-WEB`, `ERROR`) y URL de empleo (`src/discovery/discover-site.js`, `src/cli/commands/discover.js`). Opciones: `--only P|V|C` (por estado) y `--jobs N` (webs en paralelo, 6 por defecto; sondeo sin reintentos y con timeout de 10 s, porque la 1.ª versión en serie tardaba ~1 min por web caída). Nada se da de alta solo: se revisan los resultados y se configuran a mano las que valgan. 106 tests. **Sin ejecutar aún en el VPS** (~200 webs, unos minutos).
  - Pista nueva vista en las fuentes del PDF: Red LinceX (`redlincex.es/empleo/donde-buscar/leon`, páginas de contratación en León), sin sondear.

- **2026-12-17 · `discover` ejecutado en el VPS (200 empresas)** — Resultado: 47 SIN-ENLACE, 44 SELECTORES, 36 SIN-LISTADO, 33 SIN-WEB, 29 ROBOTS (no se tocan), 3 ATS Teamtailor (Deichmann `deichmann-es.teamtailor.com/jobs`, Merkal `jobs.merkal.com/jobs`, Belros `empleo.belros.com`), 2 InfoJobs (Vitaldent, Prosegur), BambooHR (Tecnosylva), Workable (Plain Concepts, Applus+), 1 JSON-LD (Xeridia). Con `check` sobre 16 candidatas: **listados reales** en Leasba (`div.vacant`, "Técnico de Sistemas Informáticos León…") y Tedra (`a.job` dentro de `div.jobs-list`); **nacionales con ubicación en el texto** (hay que filtrar por León): Tragsa (tabla de 125 filas, provincia en el título), IMAN Temporing (`a.job-card`), Samsic (`li.card-job`), Teamtailor (`ul#jobs_list_container > li`); **falsos positivos** (menús/textos): Telice, Vexiza, Tresca, León Research, TCOMET (puestos de UK/Noruega), Lidl, JYSK. Las multinacionales con "SELECTORES" (Inditex, Repsol, Sanitas…) se asumen falsos positivos, sin revisar.
  - **Fuentes nuevas activadas (sin verificar en el VPS)**: `leasba` (`div.vacant`, título `a.title`, ubicación `div.location`), `deichmann`/`merkal`/`belros` (Teamtailor: `ul#jobs_list_container > li`, título `a`, `include: "Le[oó]n"` y `exclude` de municipios del Bierzo/Astorga; la ubicación de Teamtailor es la provincia, por eso no se lee del listado y se asume León), `xeridia` (1.º con `jsonld`+`followLinks`: dio 0, porque `/empleo/` no enlaza las fichas en el HTML). `tedra` activada también (`div.jobs-list a.job`, título `h3`, ubicación `.job-meta span:nth-child(2)`; el item es el propio `<a>`: `linkOf` ahora lo tiene en cuenta).
  - Nueva opción `html-selectors` **`include`** (regex sobre el texto entero del item; contraria a `exclude`) para portales nacionales. 107 tests. Pendiente: ver el HTML interno de un item de Leasba, Tedra y Teamtailor para elegir `title`/`location`, y probar el listado `/empleo/` de Xeridia (JSON-LD).

- **2026-12-17 · Primeras fuentes de empresas del PDF en producción + conector `rss`** — Ejecutadas en el VPS: `leasba` 3 ofertas y `tedra` 3 (ambas de León); `deichmann`, `merkal` y `belros` (Teamtailor) 0 (Deichmann solo nombra León en el filtro; las 8 de Merkal son de El Rosal, Ponferrada, excluida a propósito; **Belros sí nombra tiendas de León** ("León, ECI León, T276", "León, Kiosco Espacio León, T4") pero sale 0: falsa alarma: esas líneas eran `<option>` del desplegable de tiendas, no ofertas → 0 correcto; la fuente queda lista para cuando publiquen en León). `/wp-json/wp/v2/types` de Xeridia no expone su tipo de entrada, pero su feed `https://www.xeridia.com/empleo/feed/` trae las ofertas ("Software Team Leader", "Software Architect") → nuevo conector genérico `src/connectors/rss/` (`include`, `exclude`, `maxItems`; solo título, enlace y fecha) y `xeridia` pasa a `rss`: **verificado en el VPS, 3 ofertas**. `html-selectors` ya admite que el item sea el propio `<a>`. 112 tests.

- **2026-12-17 · Publicado en producción** — `build` + `publish.sh` en el VPS: la web muestra **190 ofertas de 14 empresas** (antes ~196 de 9: caducan las ULE vencidas y las de Proconsi que no eran ofertas; suben las empresas por Leasba, Tedra, Xeridia y los retoques de Talento León). Sin revisar a ojo en la web: títulos de la ULE en frase y empresa de Talento León.

- **2026-12-17 · Contacto de `web/bot.html`** — El contacto pasa de davidjimenezllanes.es a davidjllanes.es.

- **2026-12-17 · Tragsa descartada** — Su tabla de ofertas temporales (125 filas, provincia entre paréntesis al final del título) no tiene León entre las provincias con 2 o más ofertas (Madrid 28, Santiago 5, Asturias 5, Sevilla 4, Huelva 4…; Zamora 2) → como mucho 1 oferta de León; no compensa. Reabrir si algún día salen varias.

- **2026-12-17 · Las 33 "SIN-WEB" del `discover`, diagnosticadas** — `curl` con nuestro User-Agent en el VPS: **29 devuelven HTTP 403** (muro antibot de grandes marcas: Telefónica Tech, Carrefour, Dia, Alimerka, El Corte Inglés, Decathlon, Leroy Merlin, Kiabi, H&M, Mango, Pandora, Douglas, Norauto, Midas, General Óptica, Minor Hotels, McDonald's, Telepizza, Yelmo, Iberdrola, SegurCaixa Adeslas, Quirónprevención, Securitas, Veolia, Bankinter, Allianz, Ibermutua, SGS, Feu Vert, Fasugar) → **no se evaden**, igual que Securitas/Syva; 1 responde 200 (**Nacex**, `nacex.es`: el 10 s del `discover` se quedó corto → reintentar), 1 da 429 (SoftwareONE) y 1 503 (Restalia): transitorios, sin insistir. Conclusión: las grandes cadenas nacionales no se pueden leer limpiamente; la vía sería pedir autorización o aceptar que no estén.

- **2026-12-17 · Nacex descartada** — Reintentada con `discover`: `/irContactenosBolsaTrabajo.do` es solo el formulario de CV; los 43 bloques "SELECTORES" eran el menú ("Localizador de franquicias", "¿Quiénes somos?"). Sin ofertas → falso positivo. Con esto quedan cerradas las 33 SIN-WEB (29 antibot 403, Nacex sin ofertas, SoftwareONE 429 y Restalia 503 transitorios).

- **2026-12-17 · PWA con icono propio** — La web se puede instalar en el móvil (Android: "Instalar app"; iPhone: Compartir → "Añadir a pantalla de inicio") y abre a pantalla completa.
  - `web/manifest.webmanifest` (`standalone`, rutas relativas porque vive en `/jobs/`), icono propio (gato voxel azul con sombra cian, como el logo) en `web/icons/`: `icon.svg`, `icon-maskable.svg` y los PNG 192/512/maskable/apple-touch. Los PNG van en el repo; se regeneran con `scripts/make-icons.sh` (necesita `rsvg-convert`, solo en desarrollo).
  - `web/sw.js` (sin dependencias ni cookies): datos `*.json` red primero con copia de respaldo; resto stale-while-revalidate; para invalidar todo, subir `VERSION`. Registro en `web/assets/js/pwa/register.js` (llamado desde `main.js`).
  - `deploy/nginx/jobs.conf`: `sw.js` y el manifest con `Cache-Control: no-cache`. Test `test/web/pwa.test.js`; 117 tests. **Sin probar en el móvil**: falta `publish.sh` en el VPS e instalarla desde Chrome/Safari.

## Decisiones tomadas

- Almacén SQLite (fuera del webroot, `var/jobs.db`); la web solo ve JSON generado.
- Deduplicación **al exportar**, no al guardar (no destructiva). Solo se fusionan ofertas de fuentes distintas con la misma huella (título+empresa+municipio).
- Una oferta desaparece tras 3 ejecuciones sin verla. Si una fuente devuelve 0 ofertas de golpe se considera sospechosa y no caduca nada.
- Ubicación: "Castilla y León" se ignora; "Nuevo León/Guanajuato/México…" se rechazan.
- Formato de datos versionado (`schemaVersion`) para poder evolucionar la web sin romper.

## Siguiente paso (propuesto)

1. Desplegar la fase 0 en el VPS (`docs/DEPLOY.md`) y ver la web vacía en `djl.com.es/jobs/`.
2. En el VPS: `git pull && npm ci --omit=dev && npm run run && npm run build && npm run status` (hay dependencia nueva: `cheerio`); revisar que `jcyl-convocatorias` traiga ~3 ofertas de León.
3. `discover` ya ejecutado (200 empresas): quedan por valorar IMAN Temporing y Samsic (ETT nacionales con `include`), Tecnosylva (BambooHR), Plain Concepts (Workable), Prosegur/Vitaldent (InfoJobs, descartado por política) y los 47 SIN-ENLACE / 36 SIN-LISTADO (sin revisar). Siguiente fuente: enviar el correo a Syva (autorización del bot / feed); decidir si montar Scrapling (DomusVi, Oblanca, Adecco: JavaScript); revisar la calidad de los datos publicados; URL actual de CEMFE; revisar en la web Proconsi (empresa/ciudad), Talento León (¿obsoletas?) y ULE (¿cerradas?). Ayuntamiento de León y Diputación: sin listado útil por ahora. Candidatas en `docs/candidatas-leon.md`.
4. Revisar la lista de municipios/anillos de `config/cities/leon.json`.

## Plan futuro (ideas, sin orden)

- [ ] Rellenar `config/sources/leon.json` con empresas reales de León (investigar sus páginas de empleo y ejecutar `npm run check -- <url>`).
- [ ] Conectores por ATS: Personio, Workable, Factorial, Greenhouse, Lever, Teamtailor.
- [ ] ~~Conectores de APIs de agregadores (InfoJobs, Adzuna, Jooble)~~ descartado por decisión de David (2026-12-16).
- [ ] Conector genérico con IA como último recurso para webs raras.
- [ ] Integrar el bot de Telegram existente (empleo-leon-bot) como consumidor de esta base de datos.
- [ ] Alertas por Telegram/email por palabra clave (posible plan premium).
- [ ] Páginas estáticas por oferta/sector/municipio para SEO (`export/static-pages`), sitemap y datos estructurados `JobPosting`.
- [ ] Panel de salud de fuentes (qué scraper se ha roto).
- [ ] Más ciudades: Ponferrada, Astorga, Valladolid… (solo config).
- [ ] Fuentes propias de empresas: formulario para que publiquen ofertas gratis/destacadas.
- [ ] Tipografías Kookye Cat (JetBrains Mono + Archivo) autoalojadas.
- [ ] `web/`: `CITY_SLUG` fijo en `config.js`; al añadir una 2.ª ciudad, leerlo de la ruta (`/jobs/<ciudad>/`).
- [ ] Codificación: el cliente HTTP asume UTF-8; si alguna web usa ISO-8859-1 habrá que leer el charset.
- [ ] Notificaciones push de ofertas nuevas (la PWA ya está lista; necesitaría servidor de push y permiso del usuario).
- [ ] Alerta si una fuente lleva N ejecuciones en `error`/`empty` (hoy solo se ve con `npm run status`).
