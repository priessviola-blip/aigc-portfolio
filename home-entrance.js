(() => {
  const root = document.documentElement;
  const mode = root.dataset.homeEntrance;
  if (!mode) return;

  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const events = new AbortController();
  const { signal } = events;
  let mist;
  let vector;
  let deadline;

  function finish() {
    clearTimeout(deadline);
    events.abort();
    mist?.remove();
    vector?.remove();
    delete root.dataset.homeEntrancePlaying;
    delete root.dataset.homeEntrance;
  }

  function traceRing() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'home-entrance-vector');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');

    for (const name of ['trace', 'glint']) {
      const circle = document.createElementNS(ns, 'circle');
      circle.setAttribute('class', 'home-entrance-' + name);
      circle.setAttribute('cx', '50');
      circle.setAttribute('cy', '50');
      circle.setAttribute('r', '50');
      circle.setAttribute('pathLength', '1');
      circle.setAttribute('transform', 'rotate(-105 50 50)');
      svg.append(circle);
    }
    return svg;
  }

  const hero = document.querySelector('.hero');
  const stage = hero?.querySelector('.stage');
  const ring = hero?.querySelector('.dragon-ring');
  const stylesReady = getComputedStyle(root).getPropertyValue('--home-entrance-ready').trim() === '1';
  if (!hero || !stage || !ring || !motion.matches || !stylesReady || document.hidden || scrollY > 0) {
    finish();
    return;
  }

  try {
    let lastLayer = stage;
    let lastAnimation = 'home-entrance-return';

    if (mode === 'full') {
      mist = document.createElement('div');
      mist.className = 'home-entrance-mist';
      mist.setAttribute('aria-hidden', 'true');
      vector = traceRing();
      hero.append(mist);
      ring.append(vector);
      lastLayer = mist;
      lastAnimation = 'home-entrance-clear';
    }

    lastLayer.addEventListener('animationend', event => {
      if (event.target === lastLayer && event.animationName === lastAnimation) finish();
    }, { signal });

    // An interaction can reveal the complete page immediately without consuming the event.
    document.addEventListener('focusin', finish, { signal });
    document.addEventListener('pointerdown', finish, { capture: true, passive: true, signal });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') finish();
    }, { signal });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) finish();
    }, { signal });
    window.addEventListener('scroll', finish, { passive: true, signal });
    window.addEventListener('pagehide', finish, { signal });
    motion.addEventListener('change', finish, { signal });

    // The cleanup also runs if an animation is cancelled or never sends animationend.
    deadline = setTimeout(finish, mode === 'full' ? 5100 : 800);
    root.setAttribute('data-home-entrance-playing', '');
    try {
      sessionStorage.setItem('aigc.homeEntrance.v1', '1');
    } catch {
      // Storage may be unavailable in an embedded or private browser.
    }
  } catch {
    finish();
  }
})();
