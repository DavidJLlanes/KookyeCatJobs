const MAX_DEPTH = 8;

const hasType = (node, type) =>
  [].concat(node['@type'] ?? []).some((t) => String(t).toLowerCase().endsWith(type));

/** Busca recursivamente nodos schema.org/JobPosting (sueltos, en @graph, en ItemList…). */
export function findJobPostings(node, depth = 0, found = []) {
  if (!node || typeof node !== 'object' || depth > MAX_DEPTH) return found;
  if (Array.isArray(node)) {
    node.forEach((child) => findJobPostings(child, depth + 1, found));
    return found;
  }
  if (hasType(node, 'jobposting')) {
    found.push(node);
    return found;
  }
  Object.values(node).forEach((child) => findJobPostings(child, depth + 1, found));
  return found;
}
