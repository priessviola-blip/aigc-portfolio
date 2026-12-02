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

  const gallery = document.querySelector('main > .long-gallery');
  if (gallery) {
    const controls = document.createElement('nav');
    controls.className = 'long-gallery-nav';
    controls.setAttribute('aria-label', '长图快速浏览');
    const buttons = [
      ['↑', '返回顶部', () => 0],
      ['↓', '直达底部', () => document.scrollingElement.scrollHeight],
    ];
    for (const [symbol, label, position] of buttons) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = symbol;
      button.title = label;
      button.setAttribute('aria-label', label);
      button.addEventListener('click', () => window.scrollTo({ top: position(), behavior: 'instant' }));
      controls.append(button);
    }
    document.body.append(controls);
  }
})();
