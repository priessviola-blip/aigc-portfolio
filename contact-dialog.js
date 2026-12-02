(() => {
  const assetRoot = new URL('./stitch-18358134310995193695/', document.currentScript.src);
  const fragment = '#contact-section';
  const linkSelector = 'a[href$="#contact-section"]';
  let dialog;
  let opener;

  const icons = {
    mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 7.5 12 2.8l9.5 4.7v12.3c0 .9-.7 1.7-1.7 1.7H4.2c-1 0-1.7-.8-1.7-1.7z" fill="#d2e0ed" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M6 13V8h12v5M2.8 10.2 12 16l9.2-5.8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M10 11h4" stroke="#9a743f" stroke-width="1.5" stroke-linecap="round"/></svg>',
    phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.1 3.5c-.8-.1-1.5.4-1.6 1.1-.7 3.5 1.4 8.4 4.9 11.9s8.4 5.6 11.9 4.9c.8-.2 1.2-.8 1.1-1.6l-.5-3.1c-.1-.6-.5-1-1.1-1.2l-3.2-.9c-.6-.2-1.2.1-1.5.6l-.8 1.3a15 15 0 0 1-6.8-6.8l1.3-.8c.5-.3.8-.9.6-1.5l-.9-3.2c-.2-.6-.6-1-1.2-1.1z" fill="currentColor"/><path d="M14.5 4.2a6 6 0 0 1 5.3 5.3m-5.2-2a2.8 2.8 0 0 1 2.1 2.1" fill="none" stroke="#9a743f" stroke-width="1.5" stroke-linecap="round"/></svg>',
    wechat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.4 9c0 3.4-3.3 6.1-7.3 6.1H7l-3.5 1.8.9-2.8C2.9 13 2 11.3 2 9c0-3.4 3.2-6.1 7.1-6.1s7.3 2.7 7.3 6.1z" fill="currentColor"/><path d="M22.2 15.4c0 2.8-2.6 5-5.8 5l-1.8-.2-2.7 1.4.6-2.4c-1.3-.9-2-2.2-2-3.8 0-2.8 2.6-5 5.9-5s5.8 2.2 5.8 5z" fill="#5489b4" stroke="#edf3f8" stroke-width="1.25"/><path d="M6.9 8.3h.1m3.9 0h.1m3.8 6.8h.1m3.2 0h.1" stroke="#fff" stroke-width="1.65" stroke-linecap="round"/></svg>',
  };

  function row(label, icon, value, display, href) {
    const address = href ? '<a href="' + href + '">' + display + '</a>' : '<span>' + display + '</span>';
    return '<div class="contact-dialog-row"><dt><span class="contact-dialog-icon">' + icons[icon] + '</span>' + label +
      '</dt><dd>' + address + '<button type="button" class="copy-contact" data-copy="' + value +
      '" aria-label="复制' + label + '">复制</button></dd></div>';
  }

  function createDialog() {
    const element = document.createElement('dialog');
    element.id = 'contact-section';
    element.className = 'contact-dialog';
    element.setAttribute('aria-labelledby', 'contact-dialog-title');
    const qr = new URL('wechat-qr.png', assetRoot);
    const resume = new URL('resume.docx?v=20261201', assetRoot);
    element.innerHTML = '<button class="contact-dialog-close" type="button" aria-label="关闭联系方式" autofocus>' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>' +
      '<div class="contact-dialog-panel"><div class="contact-dialog-layout"><div><p class="contact-dialog-kicker" lang="en">CONTACT</p>' +
      '<h2 class="contact-dialog-heading" id="contact-dialog-title">联系我</h2>' +
      '<p class="contact-dialog-intro">如果你有 AIGC 短剧、视频生成或视觉设计项目，欢迎联系我。</p>' +
      '<dl class="contact-dialog-details">' +
      row('邮箱', 'mail', 'priessviola@gmail.com', 'priessviola@gmail.com', 'mailto:priessviola@gmail.com') +
      row('电话', 'phone', '15534984120', '155 3498 4120', 'tel:+8615534984120') +
      row('微信', 'wechat', 'L14797280632', 'L14797280632') +
      '</dl><a class="contact-dialog-resume" href="' + resume.href + '" download="个人简历.docx">个人简历</a></div>' +
      '<figure class="contact-dialog-qr"><img width="592" height="592" alt="李连凯的微信二维码" src="' + qr.href +
      '"><figcaption>微信扫码联系</figcaption></figure></div></div>';

    let pressedBackdrop = false;
    element.addEventListener('pointerdown', event => { pressedBackdrop = event.target === element; });
    element.addEventListener('click', event => {
      if (event.target === element && pressedBackdrop) element.close();
      if (event.target.closest('.contact-dialog-close')) element.close();
      const copy = event.target.closest('.copy-contact');
      if (copy) copyContact(copy);
    });
    element.addEventListener('close', () => {
      document.body.classList.remove('contact-dialog-open');
      if (location.hash === fragment) {
        const url = new URL(location.href);
        url.hash = '';
        history.replaceState(history.state, '', url);
      }
      const back = opener?.getClientRects().length ? opener : document.querySelector('.menu-toggle');
      back?.focus({ preventScroll: true });
      opener = undefined;
    });
    document.body.append(element);
    return element;
  }

  function open(trigger) {
    if (dialog?.open) return;
    dialog ??= createDialog();
    opener = trigger;
    dialog.showModal();
    document.body.classList.add('contact-dialog-open');
  }

  for (const link of document.querySelectorAll(linkSelector)) link.setAttribute('aria-haspopup', 'dialog');
  document.addEventListener('click', event => {
    const link = event.target.closest(linkSelector);
    if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    open(link);
  });
  function openFragment() {
    if (location.hash === fragment) open();
  }
  window.addEventListener('hashchange', openFragment);
  openFragment();
})();
