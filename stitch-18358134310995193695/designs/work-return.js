(() => {
  const param = 'work-view';
  const view = new URLSearchParams(location.search).get(param);
  if (!view) return;

  for (const link of document.querySelectorAll(':is(.project-back, .project-end) a[href*="portfolio-desktop.html"]')) {
    const url = new URL(link.href);
    url.searchParams.set(param, view);
    url.hash = '';
    link.href = url.href;
  }
})();
