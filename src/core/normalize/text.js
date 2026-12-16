const NAMED_ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

export function decodeEntities(input) {
  return String(input ?? '').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, body) => {
    if (body[0] === '#') {
      const isHex = body[1].toLowerCase() === 'x';
      const code = isHex ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      return Number.isInteger(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    }
    return NAMED_ENTITIES[body.toLowerCase()] ?? match;
  });
}

export function collapseSpaces(input) {
  return String(input ?? '').replace(/\s+/g, ' ').trim();
}

/** Convierte HTML (o HTML escapado como entidades) en texto plano. */
export function stripHtml(html) {
  const decoded = decodeEntities(html);
  const withoutBlocks = decoded.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ');
  const spaced = withoutBlocks.replace(/<br\s*\/?>|<\/(p|div|li|h[1-6]|tr)>/gi, ' ');
  return collapseSpaces(decodeEntities(spaced.replace(/<[^>]+>/g, ' ')));
}
