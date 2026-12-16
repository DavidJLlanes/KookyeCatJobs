const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 };

export function createLogger({ level = process.env.LOG_LEVEL ?? 'info', sink = console } = {}) {
  const min = LEVELS[level] ?? LEVELS.info;
  const emit = (name, method) => (message) => {
    if (LEVELS[name] >= min) sink[method](`${new Date().toISOString()} ${name.toUpperCase().padEnd(5)} ${message}`);
  };
  return {
    debug: emit('debug', 'log'),
    info: emit('info', 'log'),
    warn: emit('warn', 'warn'),
    error: emit('error', 'error'),
  };
}

export const silentLogger = { debug() {}, info() {}, warn() {}, error() {} };
