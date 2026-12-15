export const motionKey = 'kitchen-stock.motion';
export const motionEvent = 'kitchenstockmotion';
export const motionMedia = '(prefers-reduced-motion: reduce)';
export const glide = 'cubic-bezier(.22,.74,.24,1)';

export function motionAllowed() {
  return document.documentElement.dataset.motion !== 'off' && !window.matchMedia(motionMedia).matches;
}

let productOrigin;

export function rememberProductMotion(event, productId) {
  if (!motionAllowed() || event.button || event.detail === 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const image = event.currentTarget.closest('.stock-item')?.querySelector('.stock-product img');
  if (!image?.naturalWidth) return;
  productOrigin = { src: image.currentSrc, rect: image.getBoundingClientRect(), productId, expires: performance.now() + 1800 };
}

export function animateProductArrival(target, productId) {
  const origin = productOrigin;
  if (!origin || origin.productId !== productId || !target) return;
  if (target.currentSrc && target.currentSrc !== origin.src) return;
  productOrigin = undefined;
  if (!motionAllowed() || origin.expires < performance.now()) return;
  return flyBetween(origin.rect, target, ghost => {
    const photo = document.createElement('img');
    photo.src = origin.src;
    photo.alt = '';
    ghost.append(photo);
  });
}

export function flyBetween(from, target, render, { hideTarget = true } = {}) {
  if (!motionAllowed() || !from?.width || !target) return;
  const to = target.getBoundingClientRect();
  if (!to.width || to.bottom <= 0 || to.top >= innerHeight) return;
  const dx = to.left - from.left;
  const dy = to.top - from.top;
  const sx = to.width / from.width;
  const sy = to.height / from.height;
  const ghost = document.createElement('span');
  ghost.className = 'motion-ghost';
  ghost.setAttribute('aria-hidden', 'true');
  Object.assign(ghost.style, { left: from.left + 'px', top: from.top + 'px',
    width: from.width + 'px', height: from.height + 'px' });
  render(ghost);
  document.body.append(ghost);
  const oldVisibility = target.style.visibility;
  if (hideTarget) target.style.visibility = 'hidden';
  const animation = ghost.animate([
    { transform: 'none' },
    { offset: .78, transform: `translate(${dx * .94}px,${dy * .94 - 9}px) scale(${(1+sx)/2},${(1+sy)/2})` },
    { transform: `translate(${dx}px,${dy}px) scale(${sx},${sy})` }
  ], { duration: 540, easing: glide, fill: 'both' });
  const media = window.matchMedia(motionMedia);
  let alive = true;
  function cleanup() {
    if (!alive) return;
    alive = false;
    window.removeEventListener(motionEvent, cleanup);
    media.removeEventListener('change', cleanup);
    if (hideTarget) target.style.visibility = oldVisibility;
    ghost.remove();
    animation.cancel();
  }
  media.addEventListener('change', cleanup);
  window.addEventListener(motionEvent, cleanup, { once: true });
  animation.finished.then(cleanup, cleanup);
  return cleanup;
}
