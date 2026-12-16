import { createJobCard } from './job-card.js';

export function renderList(container, jobs, now = new Date()) {
  container.replaceChildren(...jobs.map((job) => createJobCard(job, now)));
}
