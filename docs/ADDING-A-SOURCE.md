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

## Nuevo tipo de conector

Ver "Puntos de extensión" en [ARCHITECTURE.md](ARCHITECTURE.md). Añade siempre test con HTML/JSON de ejemplo en `test/fixtures/`.
