// Only consume events verified by the engine. Never execute a revocation here.
const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 120;

export function detect(events) {
  if (!Array.isArray(events)) throw new TypeError('invalid_detection_events');
  const reads = new Map();
  for (const event of events) {
    if (event?.method !== 'GET') continue;
    const subject = event.identity?.sub;
    if (typeof subject !== 'string' || !subject.trim() || typeof event.at !== 'string') continue;
    const time = Date.parse(event.at);
    if (!Number.isFinite(time)) continue;
    if (!reads.has(subject)) reads.set(subject, []);
    reads.get(subject).push(time);
  }

  for (const [subject, times] of reads) {
    if (times.length <= LIMIT) continue;
    times.sort((a, b) => a - b);
    // Each candidate spans exactly 121 consecutive reads by one subject.
    for (let i = LIMIT; i < times.length; i++) {
      if (times[i] - times[i - LIMIT] <= WINDOW_MS)
        return { action: 'propose_revocation', reasonCode: 'burst_read', subject };
    }
  }
  return { action: 'observe' };
}
