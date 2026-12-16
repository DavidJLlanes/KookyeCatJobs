/**
 * Crea un elemento. Los hijos de tipo texto se insertan como nodos de texto (nunca como HTML),
 * así que los datos de las ofertas no pueden inyectar marcado. Se ignoran null/false.
 */
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (value != null && value !== false) node.setAttribute(name, value);
  }
  for (const child of children.flat()) {
    if (child == null || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

/** Solo enlaces http(s); cualquier otra cosa (javascript:, data:…) se neutraliza. */
export function safeHref(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.href : '#';
  } catch {
    return '#';
  }
}
