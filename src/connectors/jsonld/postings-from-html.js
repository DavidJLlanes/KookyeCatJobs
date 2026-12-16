import { extractJsonLd } from './extract-jsonld.js';
import { findJobPostings } from './find-postings.js';
import { mapPosting } from './map-posting.js';

/** Todas las ofertas JobPosting (JSON-LD) que contiene una página. */
export function postingsFromHtml(html, pageUrl) {
  return findJobPostings(extractJsonLd(html)).map((posting) => mapPosting(posting, pageUrl));
}
