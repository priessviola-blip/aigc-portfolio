(() => {
  const grid = document.querySelector('.works-grid');
  const status = document.getElementById('work-status');
  const primary = document.getElementById('gallery-filters');
  const tabs = Array.from(primary.querySelectorAll('[data-kind]'));
  const groups = Array.from(document.querySelectorAll('[data-tags]'));
  const cards = Array.from(grid.children).filter(card => card.dataset.work).map(element => {
    const [kind, ...categories] = element.dataset.work.split(' ');
    return { element, kind, categories };
  });
  const media = matchMedia('(prefers-reduced-motion: no-preference)');
  const canAnimate = () => media.matches && typeof grid.animate === 'function';
  const ease = 'cubic-bezier(.22, .7, .28, 1)';
  const rhythm = [[7, 5], [4, 4, 4], [5, 7]];
  const designOrder = categoryOrder('design');
  const videoOrder = categoryOrder('video');
  const lines = new Map();
  const seen = new WeakSet();
  const entering = new Set();
  let leaving;
  let selected = { kind: 'all', category: 'all' };
  let revision = 0;

  function categoryOrder(kind) {
    const row = groups.find(group => group.dataset.tags === kind);
    return Array.from(row.querySelectorAll('[data-category]'), button => button.dataset.category)
      .filter(category => category !== 'all');
  }

  function arrangedCards(kind) {
    const match = (medium, category) => cards.filter(card =>
      card.kind === medium && (!category || card.categories.includes(category)));
    if (kind === 'all') {
      const order = [];
      for (let i = 0; i < Math.max(designOrder.length, videoOrder.length); i++) {
        if (videoOrder[i]) order.push(...match('video', videoOrder[i]));
        if (designOrder[i]) order.push(...match('design', designOrder[i]));
      }
      return order.concat(match('app'));
    }
    if (kind === 'video' || kind === 'design') {
      const order = kind === 'video' ? videoOrder : designOrder;
      return order.flatMap(category => match(kind, category));
    }
    return match(kind);
  }

  function arrangeRows(visible) {
    for (let i = 0, row = 0; i < visible.length; row++) {
      const remaining = visible.length - i;
      let spans = rhythm[row % rhythm.length];
      if (remaining === 1) spans = [visible.length === 1 ? 12 : 8];
      if (remaining === 2 && spans.length === 3) spans = [6, 6];
      const portraitRow = remaining >= 3 && visible.slice(i, i + 3)
        .every(card => card.hasAttribute('data-portrait-cover'));
      if (portraitRow || (remaining === 3 && row > 0)) spans = [4, 4, 4];
      for (const span of spans) {
        const card = visible[i++];
        card.style.setProperty('--work-span', span);
        card.toggleAttribute('data-work-pair', spans.length === 2);
      }
    }
    grid.dataset.count = visible.length;
  }

  function updateLines() {
    for (const [row, line] of lines) {
      if (row.hidden) continue;
      const active = row.querySelector('[aria-pressed="true"]');
      if (!active) continue;
      line.style.transform =
        'translate3d(' + active.offsetLeft + 'px,' + (row.clientHeight - 2) + 'px,0) scaleX(' + active.offsetWidth + ')';
    }
  }

  function updateControls(kind, category) {
    for (const button of tabs) {
      button.setAttribute('aria-pressed', String(button.dataset.kind === kind));
    }
    for (const row of groups) {
      row.hidden = row.dataset.tags !== kind;
      for (const button of row.querySelectorAll('[data-category]')) {
        button.setAttribute('aria-pressed', String(!row.hidden && button.dataset.category === category));
      }
    }
    updateLines();
  }

  function reveal(element, delay) {
    seen.add(element);
    if (!canAnimate()) return;
    const animation = element.animate([
      { opacity: .52, transform: 'translateY(12px)' },
      { opacity: 1, transform: 'translateY(0)' },
    ], { duration: 370, delay, easing: ease, fill: 'backwards' });
    entering.add(animation);
    animation.finished.then(() => entering.delete(animation), () => entering.delete(animation));
  }

  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    let stagger = 0;
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting || target.hidden) continue;
      observer.unobserve(target);
      if (!seen.has(target)) reveal(target, Math.min(stagger++ * 60, 180));
    }
  }, { threshold: .10 }) : null;

  function show(kind, category, animate, firstDelay = 0) {
    const arranged = arrangedCards(kind);
    const visible = arranged.filter(card => category === 'all' || card.categories.includes(category))
      .map(card => card.element);
    const showing = new Set(visible);
    const ordered = new Set(arranged);
    // Keep the original nodes and their existing video, download and project listeners.
    grid.append(...arranged.map(card => card.element), ...cards.filter(card => !ordered.has(card)).map(card => card.element));
    for (const { element } of cards) element.hidden = !showing.has(element);
    arrangeRows(visible);
    status.textContent = visible.length ? '共 ' + visible.length + ' 件作品' : '这个分类暂未展示作品。';
    observer?.disconnect();
    let stagger = 0;
    for (const element of visible) {
      const bounds = element.getBoundingClientRect();
      if (bounds.bottom > 0 && bounds.top < innerHeight) {
        if (animate) reveal(element, firstDelay + Math.min(stagger++ * 60, 180));
        else seen.add(element);
      } else if (!seen.has(element)) observer?.observe(element);
    }
  }

  function choose(kind, category = 'all') {
    if (kind === selected.kind && category === selected.category) return;
    const change = ++revision;
    selected = { kind, category };
    leaving?.cancel();
    for (const animation of entering) animation.cancel();
    updateControls(kind, category);

    const commit = () => {
      if (change !== revision) return;
      leaving?.cancel();
      leaving = undefined;
      show(kind, category, true);
    };
    if (!canAnimate()) {
      commit();
      return;
    }
    leaving = grid.animate([
      { opacity: 1, transform: 'translateY(0)' },
      { opacity: .25, transform: 'translateY(-6px)' },
    ], { duration: 110, easing: 'ease-out', fill: 'forwards' });
    leaving.finished.then(commit, () => {});
  }

  for (const row of [primary, ...groups]) {
    const line = document.createElement('span');
    line.className = 'gallery-indicator';
    line.setAttribute('aria-hidden', 'true');
    row.append(line);
    row.classList.add('has-gallery-indicator');
    lines.set(row, line);
  }
  if ('ResizeObserver' in window) {
    const resize = new ResizeObserver(updateLines);
    for (const row of lines.keys()) resize.observe(row);
  } else {
    window.addEventListener('resize', updateLines, { passive: true });
  }
  document.fonts?.ready.then(updateLines);
  for (const button of tabs) button.addEventListener('click', () => choose(button.dataset.kind));
  for (const row of groups) {
    for (const button of row.querySelectorAll('[data-category]')) {
      button.addEventListener('click', () => choose(row.dataset.tags, button.dataset.category));
    }
  }

  updateControls('all', 'all');
  show('all', 'all', true, 110);

  function settleFilter() {
    ++revision;
    if (leaving) {
      leaving.cancel();
      leaving = undefined;
      show(selected.kind, selected.category, false);
    }
    for (const animation of entering) animation.cancel();
  }

  media.addEventListener('change', settleFilter);
  window.addEventListener('pagehide', settleFilter);
})();
