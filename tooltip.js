// Styled tooltips. Any element with a title (or data-tip) gets a themed
// bubble on hover or keyboard focus instead of the browser's native one.
// Works for elements added later, since it listens on the whole document.
(function () {
  const SHOW_DELAY_MS = 250;
  const GAP = 8; // px between the element and the bubble

  let tip = null;
  let current = null;
  let timer = null;

  function ensureTip() {
    if (tip) return tip;
    tip = document.createElement('div');
    tip.className = 'tooltip';
    tip.id = 'tooltip';
    tip.setAttribute('role', 'tooltip');
    document.body.appendChild(tip);
    return tip;
  }

  // Move title into data-tip so the native tooltip never appears.
  function claim(el) {
    if (el.hasAttribute('title')) {
      const text = el.getAttribute('title');
      el.removeAttribute('title');
      if (text) el.dataset.tip = text;
    }
    return el.dataset.tip;
  }

  function position(el) {
    const r = el.getBoundingClientRect();
    const t = tip.getBoundingClientRect();
    const margin = 8;
    let left = r.left + r.width / 2 - t.width / 2;
    left = Math.max(margin, Math.min(left, window.innerWidth - t.width - margin));
    let top = r.top - t.height - GAP;
    let below = false;
    if (top < margin) { top = r.bottom + GAP; below = true; }
    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
    tip.classList.toggle('below', below);
    // Point the arrow at the element's center even when the bubble was nudged.
    const arrowX = Math.max(12, Math.min(r.left + r.width / 2 - left, t.width - 12));
    tip.style.setProperty('--arrow-x', arrowX + 'px');
  }

  function show(el) {
    const text = claim(el);
    if (!text) return;
    ensureTip();
    current = el;
    tip.textContent = text;
    tip.classList.add('visible');
    position(el);
    el.setAttribute('aria-describedby', 'tooltip');
  }

  function hide() {
    clearTimeout(timer);
    if (current) current.removeAttribute('aria-describedby');
    current = null;
    if (tip) tip.classList.remove('visible');
  }

  function target(e) {
    const el = e.target.closest && e.target.closest('[title], [data-tip]');
    return el && document.body.contains(el) ? el : null;
  }

  function schedule(el, delay) {
    clearTimeout(timer);
    claim(el); // stop the native tooltip right away
    timer = setTimeout(() => show(el), delay);
  }

  document.addEventListener('mouseover', (e) => {
    const el = target(e);
    if (!el) { if (current || timer) hide(); return; }
    if (el === current) { claim(el); return; } // title may have been updated
    hide();
    schedule(el, SHOW_DELAY_MS);
  });

  document.addEventListener('mouseout', (e) => {
    const el = target(e);
    if (el && !el.contains(e.relatedTarget)) hide();
  });

  document.addEventListener('focusin', (e) => {
    const el = target(e);
    if (el && el.matches(':focus-visible')) schedule(el, 0);
  });
  document.addEventListener('focusout', hide);

  // Touch screens: no hover, so don't leave a bubble stuck after a tap.
  document.addEventListener('pointerdown', hide);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });
  window.addEventListener('scroll', hide, { passive: true });
  window.addEventListener('resize', hide);
})();
