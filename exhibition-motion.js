(() => {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      let index = 0;
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        if (!motion.matches || !target.animate) continue;
        target.animate([
          { opacity: .70, transform: 'translateY(9px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ], {
          duration: 390,
          delay: Math.min(index++ * 60, 180),
          easing: 'cubic-bezier(.22, .7, .28, 1)',
          fill: 'backwards',
        });
      }
    }, { threshold: .08 });
    for (const target of document.querySelectorAll('[data-scroll-reveal], main .asset-group')) {
      if (target.getBoundingClientRect().top >= innerHeight - 24) observer.observe(target);
    }
  }

  const finePointer = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)');
  const body = document.body;
  let pointer;

  function buildPointer() {
    const controller = new AbortController();
    const { signal } = controller;
    const mist = document.createElement('div');
    mist.className = 'ink-mist';
    mist.setAttribute('aria-hidden', 'true');
    const ring = document.createElement('div');
    ring.className = 'ink-pointer';
    ring.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    label.textContent = 'VIEW';
    ring.append(label);
    body.append(mist, ring);
    let frame = 0;
    let active = false;
    let movedAt = 0;
    let x = 0, y = 0, mistX = 0, mistY = 0;

    function keepNative(target) {
      if (target.closest('input, textarea, select, label, [contenteditable], video, iframe, dialog')) return true;
      const selection = window.getSelection();
      if (selection && !selection.isCollapsed) return true;
      return !target.closest('a[href], button, summary, [role="button"]') &&
        Boolean(target.closest('h1, h2, h3, h4, p, pre, dd, li, figcaption'));
    }

    function hide() {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      active = false;
      mist.style.opacity = '0';
      body.classList.remove('has-ink-pointer');
    }

    function paint(time) {
      frame = 0;
      if (!active) return;
      mistX += (x - mistX) * .15;
      mistY += (y - mistY) * .15;
      ring.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) translate(-50%,-50%)';
      mist.style.transform = 'translate3d(' + mistX.toFixed(2) + 'px,' + mistY.toFixed(2) + 'px,0) translate(-50%,-50%)';
      const progress = Math.max(0, (time - movedAt - 90) / 560);
      mist.style.opacity = String(Math.max(0, 1 - progress) ** 2);
      if (progress < 1) frame = requestAnimationFrame(paint);
    }

    function move(event) {
      const target = event.target;
      if (event.pointerType !== 'mouse' || event.buttons || !(target instanceof Element) || keepNative(target)) {
        hide();
        return;
      }
      x = event.clientX;
      y = event.clientY;
      if (!active) {
        active = true;
        mistX = x;
        mistY = y;
        ring.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) translate(-50%,-50%)';
        body.classList.add('has-ink-pointer');
      }
      const state = target.closest('.work-project > a') ? 'work' :
        target.closest('a[href], button, summary, [role="button"]') ? 'link' : 'plain';
      if (ring.dataset.state !== state) ring.dataset.state = state;
      movedAt = performance.now();
      if (!frame) frame = requestAnimationFrame(paint);
    }

    document.addEventListener('pointermove', move, { passive: true, signal });
    document.documentElement.addEventListener('pointerleave', hide, { signal });
    document.addEventListener('pointercancel', hide, { signal });
    document.addEventListener('selectstart', hide, { signal });
    document.addEventListener('focusin', event => {
      if (event.target instanceof Element && keepNative(event.target)) hide();
    }, { signal });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) hide();
    }, { signal });
    window.addEventListener('blur', hide, { signal });
    window.addEventListener('pageswap', hide, { signal });

    return {
      dispose() {
        hide();
        controller.abort();
        mist.remove();
        ring.remove();
      },
    };
  }

  function disablePointer() {
    pointer?.dispose();
    pointer = undefined;
  }

  function syncPointer() {
    if (finePointer.matches) {
      if (!pointer) pointer = buildPointer();
    } else {
      disablePointer();
    }
  }

  finePointer.addEventListener('change', syncPointer);
  window.addEventListener('pagehide', disablePointer);
  window.addEventListener('pageshow', syncPointer);
  syncPointer();
})();
