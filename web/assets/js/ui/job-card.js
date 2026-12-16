import { el, safeHref } from './dom.js';
import { formatRelative } from './format.js';

const chip = (text) => (text ? el('li', { class: 'chip' }, text) : null);

function sourceLine(job) {
  const others = job.alsoIn.map((o) => o.name);
  return others.length ? `Fuente: ${job.source.name} · También en ${others.join(', ')}` : `Fuente: ${job.source.name}`;
}

export function createJobCard(job, now = new Date()) {
  const when = job.postedAt
    ? `Publicada ${formatRelative(job.postedAt, now)}`
    : `Detectada ${formatRelative(job.firstSeenAt, now)}`;

  const title = el('a', {
    class: 'job-card__title',
    href: safeHref(job.url),
    target: '_blank',
    rel: 'noopener noreferrer nofollow',
  }, job.title);

  return el('li', { class: 'job-card' },
    el('h2', { class: 'job-card__heading' }, title),
    el('p', { class: 'job-card__company' }, job.company),
    el('ul', { class: 'job-card__meta' }, chip(job.municipality), chip(job.employmentType), chip(job.salaryText), chip(when)),
    job.excerpt && el('p', { class: 'job-card__excerpt' }, job.excerpt),
    el('p', { class: 'job-card__source' }, sourceLine(job)),
  );
}
