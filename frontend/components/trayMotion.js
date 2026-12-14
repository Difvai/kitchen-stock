const fall = 184;
const rebound = 88;
const duration = fall + rebound;

export function traySequence(counts, scale) {
  const sizes = counts.map(count => Math.ceil(count / scale));
  const pockets = sizes.filter(Boolean).length;
  const intervals = sizes.reduce((sum, size) => sum + Math.max(0, size - 1), 0);
  const stagger = Math.min(88, (2310 - pockets * duration) / Math.max(1, intervals));
  let start = 60;
  return sizes.flatMap((size, pocket) => Array.from({ length: size }, (_, i) => {
    const ticket = {
      pocket, start, depth: size - i - 1,
      count: Math.min(counts[pocket], (i + 1) * scale)
    };
    start += i === size - 1 ? duration : stagger;
    return ticket;
  }));
}

export function ticketFrame(elapsed, depth) {
  if (elapsed < fall) {
    const t = Math.max(0, elapsed) / fall;
    // Every card enters from the same height, including the back of a deep stack.
    const distance = 98 - depth * 1.9;
    return { y: -distance * (1 - t * t), landed: false, done: false };
  }
  const t = Math.min(1, (elapsed - fall) / rebound);
  return { y: -9 * t * (1 - t), landed: true, done: t === 1 };
}
