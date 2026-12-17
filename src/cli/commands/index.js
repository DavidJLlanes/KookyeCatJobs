import run from './run.js';
import build from './build.js';
import status from './status.js';
import check from './check.js';
import discover from './discover.js';

export const commands = new Map([run, build, status, check, discover].map((c) => [c.name, c]));
