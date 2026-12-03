'use strict';

(() => {
  const config = window.ISRAEL_LEADS_CONFIG;
  function formEndpoint() {
    try {
      const url = new URL(config?.webAppUrl);
      if (url.origin === 'https://script.google.com' && /^\/macros\/s\/[A-Za-z0-9_-]{20,}\/exec$/.test(url.pathname) && !url.username && !url.password && !url.hash) return url;
    } catch { /* The booklet offer can still work without the subscription service. */ }
    return null;
  }
  const endpoint = formEndpoint();
  const booklet = document.querySelector('#booklet-dialog');
  const newsletter = document.querySelector('#updates-dialog');
  const notice = document.createElement('p');
  notice.className = 'updates-notice';
  notice.setAttribute('role', 'status');
  notice.tabIndex = -1;
  notice.hidden = true;
  document.body.append(notice);
  const bookletKey = 'israel-portnoy:booklet-offered:v1';
  const newsletterKey = 'israel-portnoy:reader-invite:v1';
  const subscribedKey = 'israel-updates:subscribed:v1';
  const successMessage = 'נרשמתם לעדכונים מישראל. שמחים שתישארו בקשר.';
  const offered = new Set([bookletKey, newsletterKey].filter(readSession));
  let subscribed = readSession(subscribedKey);

  function readSession(key) {
    try { return window.sessionStorage?.getItem(key) === '1'; }
    catch { return false; }
  }
  function writeSession(key) {
    try { window.sessionStorage?.setItem(key, '1'); }
    catch { /* In-memory flags still suppress repetition when storage is blocked. */ }
  }
  function rememberShown(key) { offered.add(key); writeSession(key); }
  function googleScriptOrigin(origin) {
    try {
      const value = new URL(origin);
      return value.protocol === 'https:' && value.port === '' &&
        (['script.google.com', 'script.googleusercontent.com'].includes(value.hostname) || /^[a-z0-9-]+-script\.googleusercontent\.com$/.test(value.hostname));
    } catch { return false; }
  }
  function belongsToFrame(source, frame) {
    if (!source || !frame.contentWindow) return false;
    try {
      let current = source;
      for (let depth = 0; depth < 8; depth++) {
        if (current === frame.contentWindow) return true;
        if (current.parent === current) return false;
        current = current.parent;
      }
    } catch { /* Ignore frame ancestry that cannot be verified. */ }
    return false;
  }

  function embed(shell) {
    shell.innerHTML = `
      <p class="signup-privacy">ההרשמה לבחירתכם. ישראל פורטנוי ישתמש בדוא״ל שתמסרו כדי לשלוח לכם תוכן ועדכונים. השם לבחירתכם. הפרטים ותיעוד ההסכמה נשמרים אצל Google לצורך ניהול הרשימה. אפשר לקרוא את החוברת גם בלי להירשם.
        <a href="privacy.html" target="_blank" rel="noopener">מדיניות פרטיות וזכויות עיון, תיקון והסרה (בלשונית חדשה)</a>
      </p>
      <p data-lead-frame-status role="status">טוענים את טופס ההרשמה…</p>
      <div class="lead-frame-wrap"><iframe title="הצטרפות לרשימת התפוצה של ישראל פורטנוי" sandbox="allow-scripts allow-same-origin allow-forms allow-popups" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
      <p class="signup-direct"><a target="_blank" rel="noopener">פתיחת טופס ההרשמה המאובטח בלשונית חדשה</a></p>
      <button type="button" class="updates-retry" hidden>לטעון את הטופס מחדש</button>
      <p class="signup-fallback" hidden>אם הטופס חסום, אפשר לשלוח <a href="mailto:ysrael305@gmail.com?subject=הצטרפות%20לרשימת%20התפוצה&amp;body=אני%20מבקש%2Fת%20לקבל%20מישראל%20פורטנוי%20תוכן%20ועדכונים%20בדוא״ל.">בקשת הצטרפות מפורשת במייל לישראל</a>.</p>`;
    const frame = shell.querySelector('iframe');
    const status = shell.querySelector('[data-lead-frame-status]');
    const retry = shell.querySelector('.updates-retry');
    const fallback = shell.querySelector('.signup-fallback');
    const direct = shell.querySelector('.signup-direct');
    const popup = Boolean(shell.closest('#updates-dialog'));
    const url = new URL(endpoint.href);
    url.search = '';
    url.searchParams.set('mode', 'updates');
    url.searchParams.set('source', 'updates');
    direct.querySelector('a').href = url.href;
    url.searchParams.set('embed', '1');
    const standalone = location.protocol === 'http:' &&
      ['israelportnoy.co.il', 'www.israelportnoy.co.il'].includes(location.hostname);
    if (standalone) {
      status.hidden = true;
      frame.hidden = true;
      fallback.hidden = false;
    }
    const context = { shell, frame, status, retry, fallback, direct, popup, sender: null, nonce: null, loaded: false, initialized: false, failed: false, timer: null };
    context.initialize = () => {
      if (context.initialized && !context.failed) return;
      clearTimeout(context.timer);
      context.initialized = true;
      context.failed = false;
      context.loaded = false;
      context.sender = null;
      context.nonce = null;
      if (!popup) shell.hidden = false;
      if (standalone) return;
      retry.hidden = true;
      direct.hidden = false;
      status.hidden = false;
      status.textContent = 'טוענים את טופס ההרשמה…';
      status.setAttribute('role', 'status');
      frame.hidden = false;
      frame.classList.remove('lead-frame-ready');
      context.timer = setTimeout(() => {
        if (context.loaded) return;
        context.failed = true;
        status.hidden = false;
        status.textContent = 'טופס ההרשמה לא נטען.';
        retry.hidden = false;
        fallback.hidden = false;
        status.setAttribute('role', 'alert');
        frame.hidden = true;
      }, Math.min(60000, Math.max(5000, Number(config.loadTimeoutMs) || 25000)));
      frame.src = url.href;
    };
    retry.addEventListener('click', context.initialize);
    return context;
  }

  const contexts = endpoint ? [...document.querySelectorAll('[data-updates-form]')].map(embed) : [];
  const popupContexts = contexts.filter(context => context.popup);
  const inlineContexts = contexts.filter(context => !context.popup);
  const inlineFallback = document.querySelector('#newsletter-fallback');
  if (inlineFallback && (inlineContexts.length || subscribed)) inlineFallback.hidden = true;

  function displaySubscription() {
    inlineContexts.forEach(context => {
      clearTimeout(context.timer);
      context.shell.hidden = false;
      context.shell.classList.add('updates-subscribed');
      context.frame.hidden = true;
      context.retry.hidden = true;
      context.fallback.hidden = true;
      context.direct.hidden = true;
      context.status.textContent = successMessage;
      context.status.setAttribute('role', 'status');
      context.status.hidden = false;
    });
  }
  function completeSubscription() {
    subscribed = true;
    writeSession(subscribedKey);
    document.dispatchEvent(new Event('israel:newsletter-subscribed'));
    displaySubscription();
    if (newsletter?.open) newsletter.close();
    if (notice) {
      notice.textContent = successMessage;
      notice.hidden = false;
      notice.focus({ preventScroll: true });
    }
  }

  addEventListener('message', event => {
    const data = event.data;
    if (!data || typeof data !== 'object' || !googleScriptOrigin(event.origin)) return;
    const context = contexts.find(candidate => candidate.initialized && belongsToFrame(event.source, candidate.frame));
    if (!context) return;
    if (subscribed) return;
    if (data.type === 'israel-leads:hello') {
      if (typeof data.nonce !== 'string' || !/^[A-Za-z0-9_-]{16,80}$/.test(data.nonce)) return;
      context.sender = event.source;
      context.nonce = data.nonce;
      context.sender.postMessage({ type: 'israel-leads:authorize', nonce: context.nonce }, event.origin);
      return;
    }
    if (event.source !== context.sender || data.nonce !== context.nonce) return;
    if (data.type === 'israel-leads:ready') {
      context.loaded = true;
      context.failed = false;
      clearTimeout(context.timer);
      context.frame.hidden = false;
      context.retry.hidden = true;
      context.fallback.hidden = true;
      context.direct.hidden = true;
      context.status.hidden = true;
      context.frame.classList.add('lead-frame-ready');
    }
    if (context.loaded && ['israel-leads:ready', 'israel-leads:height'].includes(data.type) && Number.isFinite(data.height)) {
      context.frame.style.height = String(Math.min(1800, Math.max(350, Math.ceil(data.height)))) + 'px';
    }
    if (context.loaded && data.type === 'israel-leads:subscribed') completeSubscription();
  });

  function editing() {
    const active = document.activeElement;
    return Boolean(active && (active.isContentEditable || active.tagName === 'IFRAME' || active.closest?.('input, textarea, select, [contenteditable="true"]')));
  }
  function openBanner(dialog, destination) {
    const key = dialog === booklet ? bookletKey : newsletterKey;
    if (!dialog?.showModal || offered.has(key) || document.hidden || document.querySelector('dialog[open]')) return;
    if (dialog === newsletter && (subscribed || !endpoint)) return;
    if (booklet && (editing() || document.activeElement?.closest('#contact a'))) return;
    if (dialog === booklet) {
      const onward = booklet.querySelector('.updates-continue');
      onward.hidden = !destination;
      if (destination) onward.href = destination;
    }
    try { dialog.showModal(); }
    catch { return; }
    if (dialog === newsletter) {
      popupContexts.forEach(context => context.initialize());
    }
    rememberShown(key);
  }
  function offerOnExit() { openBanner(offered.has(bookletKey) ? newsletter : booklet); }
  function exitIntent(event) {
    if (!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches || event.relatedTarget || !Number.isFinite(event.clientY) || event.clientY > 0 || event.buttons) return;
    offerOnExit();
  }

  for (const dialog of [booklet, newsletter].filter(Boolean)) {
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
    });
  }
  if (newsletter) {
    document.addEventListener('booklet-reading-end', () => openBanner(newsletter));
    const join = newsletter.querySelector('.updates-join');
    join.addEventListener('click', () => {
      if (subscribed || !popupContexts.length) return;
      popupContexts.forEach(context => {
        context.initialize();
        context.shell.hidden = false;
      });
      join.setAttribute('aria-expanded', 'true');
      const { shell, status } = popupContexts[0];
      const focusTarget = status.hidden ? shell : status;
      focusTarget.tabIndex = -1;
      focusTarget.focus();
      join.hidden = true;
    });
  }
  if (booklet) {
    addEventListener('mouseout', exitIntent);
    document.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest?.('a[href]');
      if (link?.closest('#booklet, #booklet-dialog') && (link.hasAttribute('download') || link.getAttribute('href') === 'read.html')) {
        rememberShown(bookletKey);
        if (link.hasAttribute('download') && booklet.open) booklet.close();
        return;
      }
      if (!link || link.closest('#contact') || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
      if (link.origin === location.origin || !['http:', 'https:'].includes(link.protocol)) return;
      if (offered.has(bookletKey) || booklet.open) return;
      openBanner(booklet, link.href);
      if (booklet.open) event.preventDefault();
    });
    // On touch screens, a deliberate swipe back to the beginning after reading.
    let touchScroll = null;
    document.addEventListener('touchstart', event => {
      touchScroll = null;
      if ((offered.has(bookletKey) && offered.has(newsletterKey)) || event.touches.length !== 1) return;
      const container = document.scrollingElement;
      if (container && container.scrollTop > window.innerHeight) touchScroll = container;
    }, { passive: true });
    document.addEventListener('scroll', event => {
      if (!touchScroll || (event.target !== document && event.target !== touchScroll)) return;
      if (touchScroll.scrollTop <= 2) {
        touchScroll = null;
        offerOnExit();
      }
    }, { capture: true, passive: true });
    document.addEventListener('touchcancel', () => { touchScroll = null; }, { passive: true });
  }
  if (subscribed) displaySubscription();
  else if (inlineContexts.length && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        if (!subscribed) inlineContexts.find(context => context.shell === target).initialize();
      }
    }, { rootMargin: '1200px 0px' });
    for (const { shell } of inlineContexts) {
      shell.hidden = false;
      observer.observe(shell);
    }
  } else inlineContexts.forEach(context => context.initialize());
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    for (const key of [bookletKey, newsletterKey]) if (readSession(key)) offered.add(key);
    subscribed = subscribed || readSession(subscribedKey);
    if (subscribed) displaySubscription();
    for (const dialog of [booklet, newsletter]) if (dialog?.open) dialog.close();
  });
})();
