const SCRIPT_RE = /<script\b[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi;

function tryParse(text) {
  try {
    return JSON.parse(text);
  } catch {
    try {
      // Algunos sitios dejan saltos de línea sin escapar dentro de las cadenas.
      return JSON.parse(text.replace(/[\u0000-\u001f]+/g, ' '));
    } catch {
      return null;
    }
  }
}

/** Devuelve todos los bloques JSON-LD válidos de una página HTML. */
export function extractJsonLd(html) {
  const blocks = [];
  for (const match of String(html ?? '').matchAll(SCRIPT_RE)) {
    const cleaned = match[1].trim().replace(/^<!--/, '').replace(/-->$/, '').trim();
    const parsed = tryParse(cleaned);
    if (parsed) blocks.push(parsed);
  }
  return blocks;
}
