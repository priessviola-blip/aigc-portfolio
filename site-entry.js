(() => {
  // Directly opening an old portfolio link starts at the homepage.
  if (!/^https?:$/.test(location.protocol)) return;
  const home = new URL('../', location.href);
  let fromThisSite = false;
  try {
    const referrer = new URL(document.referrer);
    fromThisSite = referrer.origin === home.origin &&
      referrer.pathname.startsWith(home.pathname);
  } catch {}
  const navigation = performance.getEntriesByType('navigation')[0];
  const continuingVisit = navigation &&
    ['reload', 'back_forward'].includes(navigation.type);
  if (!fromThisSite && !continuingVisit) {
    if (location.hash === '#contact-section') home.hash = location.hash;
    location.replace(home.href);
  }
})();
