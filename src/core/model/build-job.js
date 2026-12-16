import { collapseSpaces, stripHtml } from '../normalize/text.js';
import { normalizeKey } from '../normalize/key.js';
import { truncateWords } from '../normalize/truncate.js';
import { shortHash } from '../normalize/hash.js';
import { toIsoDate } from '../normalize/date.js';
import { normalizeUrl } from '../normalize/url.js';
import { normalizeEmploymentType } from '../normalize/employment-type.js';

const EXCERPT_MAX = 280;
const TITLE_MAX = 200;
const SALARY_MAX = 80;

/**
 * Convierte una oferta "cruda" de un conector en una oferta normalizada.
 * Devuelve { job } o { skip: motivo }.
 */
export function buildJob(raw, { source, city, resolveArea, now = new Date() }) {
  const title = truncateWords(collapseSpaces(raw.title), TITLE_MAX);
  const url = normalizeUrl(raw.url);
  if (!title || !url) return { skip: 'invalid' };

  const locationText = collapseSpaces(raw.locationText) || source.defaultLocation || '';
  const area = resolveArea(locationText);
  if (!area) return { skip: 'out-of-area' };

  const company = collapseSpaces(raw.company) || source.company || source.name;
  const salary = collapseSpaces(raw.salaryText);

  return {
    job: {
      id: shortHash(source.id, raw.externalId || url),
      citySlug: city.slug,
      sourceId: source.id,
      externalId: raw.externalId ? String(raw.externalId) : null,
      title,
      company,
      municipality: area.municipality,
      ring: area.ring,
      locationText,
      url,
      postedAt: toIsoDate(raw.postedAt, now),
      employmentType: normalizeEmploymentType(raw.employmentType),
      salaryText: salary ? truncateWords(salary, SALARY_MAX) : null,
      excerpt: truncateWords(stripHtml(raw.description), EXCERPT_MAX) || null,
      fingerprint: shortHash(normalizeKey(title), normalizeKey(company), area.municipality),
    },
  };
}
