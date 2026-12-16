const defaultSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Garantiza una separación mínima entre peticiones al mismo host (también con peticiones concurrentes). */
export class HostThrottle {
  constructor(minDelayMs, { sleep = defaultSleep, now = Date.now } = {}) {
    this.minDelayMs = minDelayMs;
    this.sleep = sleep;
    this.now = now;
    this.nextSlot = new Map();
  }

  async wait(host) {
    const current = this.now();
    const slot = Math.max(current, this.nextSlot.get(host) ?? 0);
    this.nextSlot.set(host, slot + this.minDelayMs);
    if (slot > current) await this.sleep(slot - current);
  }
}
