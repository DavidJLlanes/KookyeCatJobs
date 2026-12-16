import { normalizeUrl } from '../../core/normalize/url.js';
import { collapseSpaces } from '../../core/normalize/text.js';

const asText = (value) => collapseSpaces(typeof value === 'string' ? value : value?.name ?? '');

function identifierOf(identifier) {
  if (identifier == null) return null;
  return String(typeof identifier === 'object' ? identifier.value ?? identifier.name ?? '' : identifier) || null;
}

function locationOf(jobLocation) {
  const parts = [].concat(jobLocation ?? []).flatMap((place) => {
    if (typeof place === 'string') return [place];
    const address = place?.address;
    if (typeof address === 'string') return [address];
    return [address?.addressLocality, address?.addressRegion, place?.name];
  });
  return [...new Set(parts.map(collapseSpaces).filter(Boolean))].join(', ');
}

function salaryOf(baseSalary) {
  if (!baseSalary) return '';
  const value = baseSalary.value ?? baseSalary;
  const plain = typeof value === 'number' || typeof value === 'string';
  const min = plain ? value : value.minValue ?? value.value;
  const max = plain ? null : value.maxValue;
  if (min == null && max == null) return '';
  const range = max != null && max !== min ? `${min ?? ''}–${max}` : `${min}`;
  const unit = plain ? '' : String(value.unitText ?? '').toLowerCase();
  return [range, baseSalary.currency, unit && `/${unit}`].filter(Boolean).join(' ');
}

/** Un JobPosting de schema.org → oferta "cruda" que entiende `buildJob`. */
export function mapPosting(posting, pageUrl) {
  return {
    title: asText(posting.title ?? posting.name),
    company: asText(posting.hiringOrganization),
    url: normalizeUrl(posting.url, pageUrl) ?? pageUrl,
    externalId: identifierOf(posting.identifier),
    locationText: locationOf(posting.jobLocation),
    postedAt: posting.datePosted ?? null,
    employmentType: posting.employmentType ?? null,
    salaryText: salaryOf(posting.baseSalary),
    description: typeof posting.description === 'string' ? posting.description : '',
  };
}
