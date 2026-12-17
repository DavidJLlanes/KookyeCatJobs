#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { commands } from './commands/index.js';
import { createContext } from './context.js';

function printHelp() {
  console.log('KookyeCatJobs\n\nUso: npm run jobs -- <comando> [opciones]\n');
  for (const c of commands.values()) console.log(`  ${c.name.padEnd(8)} ${c.description}`);
  console.log('\nOpciones comunes: --city <slug> (por defecto: leon)');
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { city: { type: 'string' }, source: { type: 'string' }, only: { type: 'string' }, jobs: { type: 'string' } },
  });
  const [name, ...rest] = positionals;
  const command = commands.get(name);
  if (!command) {
    printHelp();
    return name ? 2 : 0;
  }
  const ctx = createContext({ citySlug: values.city ?? 'leon' });
  return command.run({ ...values, _: rest }, ctx);
}

main().then(
  (code) => process.exit(code ?? 0),
  (err) => {
    console.error(err.message);
    process.exit(1);
  },
);
