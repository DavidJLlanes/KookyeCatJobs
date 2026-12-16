import run from './run.js';
import build from './build.js';
import status from './status.js';
import check from './check.js';

export const commands = new Map([run, build, status, check].map((c) => [c.name, c]));
