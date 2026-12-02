(() => {
  const grid = document.querySelector('.works-grid');
  const returnParam = 'work-view';
  const designs = new URL('./designs/', location.href);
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
  const designOrder = categoryOrder('design');
  const videoOrder = categoryOrder('video');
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
    grid.dataset.count = visible.length;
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

  for (const button of tabs) button.addEventListener('click', () => choose(button.dataset.kind));
  for (const row of groups) {
    for (const button of row.querySelectorAll('[data-category]')) {
      button.addEventListener('click', () => choose(row.dataset.tags, button.dataset.category));
    }
  }

  function validView(view) {
    if (!view || !Number.isFinite(view.top) || view.top < 0) return false;
    return tabs.some(button => button.dataset.kind === view.kind) &&
      (view.category === 'all' || groups.some(row => row.dataset.tags === view.kind &&
        Array.from(row.querySelectorAll('[data-category]')).some(button => button.dataset.category === view.category)));
  }

  function restoreView(view, render = true) {
    if (render) {
      selected = { kind: view.kind, category: view.category };
      updateControls(selected.kind, selected.category);
      show(selected.kind, selected.category, false);
    }
    const scrollToPosition = () => window.scrollTo({ top: view.top, behavior: 'instant' });
    scrollToPosition();
    requestAnimationFrame(scrollToPosition);
  }

  function rememberView() {
    const view = { ...selected, top: window.scrollY };
    history.replaceState({ ...history.state, workView: view }, '');
    return view;
  }

  grid.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 ||
        event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
        !(event.target instanceof Element)) return;
    const link = event.target.closest('[data-work^="design "] > a[href]');
    if (!link || (link.target && link.target !== '_self')) return;
    const detail = new URL(link.href);
    if (detail.origin !== designs.origin || !detail.pathname.startsWith(designs.pathname)) return;

    const view = rememberView();
    detail.searchParams.set(returnParam, [view.kind, view.category, view.top].join(','));
    event.preventDefault();
    location.assign(detail.href);
  });

  const url = new URL(location.href);
  const returnValue = url.searchParams.get(returnParam);
  const navigation = performance.getEntriesByType('navigation')[0];
  const [kind, category, top] = returnValue?.split(',') || [];
  const view = returnValue ? { kind, category, top: Number(top) }
    : navigation?.type === 'back_forward' ? history.state?.workView : null;
  if (returnValue) {
    url.searchParams.delete(returnParam);
    history.replaceState(history.state, '', url);
  }
  if (validView(view)) restoreView(view);
  else {
    updateControls('all', 'all');
    show('all', 'all', true, 110);
  }

  window.addEventListener('pageshow', event => {
    if (event.persisted && validView(history.state?.workView)) restoreView(history.state.workView, false);
  });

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
  window.addEventListener('pagehide', () => {
    settleFilter();
    if (history.state?.workView) rememberView();
  });
})();
