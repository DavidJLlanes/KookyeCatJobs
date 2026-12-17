# Añadir una fuente (empresa o portal)

## 1. Sondear la URL

```bash
npm run check -- https://empresa.es/empleo
```

Te dice si `robots.txt` lo permite, cuántas ofertas con datos estructurados (`JobPosting`) tiene la página y si usa un ATS conocido (Personio, Workable…).

- **"Listo: conector jsonld"** → sigue al paso 2.
- **"Usa <ATS>"** → hace falta un conector específico (ver plan futuro en `CLAUDE.md`).
- **"Sin JSON-LD…"** → prueba con `followLinks` (el listado enlaza a fichas que sí tienen JSON-LD) o abre un `check` sobre una ficha.
- **"NO rastrear"** → no se añade. Respetamos `robots.txt`.

## 2. Añadirla a `config/sources/leon.json`

```json
{
  "id": "acme",
  "name": "Acme S.L.",
  "type": "jsonld",
  "priority": 1,
  "company": "Acme S.L.",
  "defaultLocation": "León",
  "url": "https://acme.es/empleo",
  "options": {
    "followLinks": { "pattern": "/empleo/[a-z0-9-]+" },
    "maxDetailPages": 40
  }
}
```

| Campo | Para qué |
|---|---|
| `id` | Único, `a-z0-9-`. Forma parte del id de cada oferta: **no lo cambies** después. |
| `priority` | Menor = más fiable. Web de la empresa 1, APIs oficiales 2, portales 3. Decide qué copia se muestra si la oferta está en varias fuentes. |
| `company` | Se usa si la oferta no trae empresa. |
| `defaultLocation` | Se usa si la oferta no trae ubicación (típico en webs de una empresa local). |
| `enabled` | `false` para apagarla sin borrarla. |
| `options.pages` | Varias URLs de listado. |
| `options.followLinks` | `pattern` (regex sobre la URL), `sameOrigin` (true por defecto). |
| `options.maxDetailPages` | Tope de fichas por ejecución (50). |

## 3. Probarla

```bash
npm run run -- --source acme     # solo esa fuente
npm run status                   # última ejecución y ofertas activas
```

Si `status` marca `empty`, la web ha cambiado o dejó de tener ofertas: la fuente se conserva y no caduca nada.

## Conectores disponibles

| `type` | Para qué | Opciones clave |
|---|---|---|
| `jsonld` | Webs con datos estructurados `JobPosting` | `pages`, `followLinks`, `maxDetailPages` |
| `ecyl-opendata` | Ofertas del ECyL (datos abiertos de la Junta de Castilla y León) | `provinces` |
| `rss` | Ofertas en un feed RSS 2.0 (`/feed/`, `/empleo/feed/`) | `include`, `exclude`, `maxItems` |
| `wordpress` | Ofertas publicadas como entradas de WordPress (API REST: `/wp-json/wp/v2/posts`) | `categories`, `titleStrip`, `perPage` |
| `jcyl-convocatorias` | Convocatorias y bolsas de empleo público de la Junta (datos abiertos JSON) | `provinces` (obligatorio) |
| `boe-sumario` | Convocatorias de entidades locales publicadas en el BOE (API abierta, sin clave) | `provinces` (obligatorio), `days` (28, máx. 40), `sections` (`["2B"]`) |
| `html-selectors` | Listados HTML normales, sin JSON-LD ni API ni JavaScript obligatorio | `item` (obligatorio), `title`, `link`, `company`, `location`, `date`, `next`, `maxPages`, `detail` (etiquetas de la ficha: empresa, ubicación) |

Con `wordpress` solo se usan título, enlace y fecha (el contenido suele ser código del maquetador). La ubicación y la empresa salen de `defaultLocation` y `company`. Para encontrar la categoría: `curl -s https://web.es/wp-json/wp/v2/categories?_fields=id,slug,name,count`.

**Cuidado con la ubicación:** nunca pases la provincia en el texto de ubicación ("León" es ciudad y provincia a la vez).

## Nuevo tipo de conector

Ver "Puntos de extensión" en [ARCHITECTURE.md](ARCHITECTURE.md). Añade siempre test con HTML/JSON de ejemplo en `test/fixtures/`.

`jcyl-convocatorias` solo cubre a la Junta (no ayuntamientos, diputaciones ni universidades), conserva las que siguen abiertas hoy (`fecha_de_finalizacion` ≥ hoy; sin fecha se descartan) y usa como ubicación la provincia buscada, porque en ese dataset `municipio` es la lista de provincias.

### Ejemplo de `html-selectors`

```json
{
  "id": "ayto-ejemplo",
  "name": "Ayuntamiento de Ejemplo · Empleo",
  "type": "html-selectors",
  "enabled": true,
  "priority": 3,
  "company": "Ayuntamiento de Ejemplo",
  "defaultLocation": "León",
  "url": "https://ejemplo.es/empleo/",
  "options": { "item": "li.oferta", "title": "h3", "link": "a", "date": "time", "next": "a.siguiente", "maxPages": 3 }
}
```

Los selectores de `title`, `link`, `company`, `location` y `date` son relativos a cada `item`. Para sacarlos: abrir la página, inspeccionar una oferta y ver qué clase tiene el contenedor repetido. Si la web carga las ofertas con JavaScript, `curl` no las verá: ese caso queda para Scrapling (ver `CLAUDE.md`).
