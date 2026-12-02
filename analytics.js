'use strict';

(() => {
  // Local event contract for a future approved analytics adapter.
  const report = (name, fields = {}) => document.dispatchEvent(
    new CustomEvent('israel:measurement', { detail: { name, ...fields } })
  );

  document.addEventListener('click', event => {
    if (event.defaultPrevented) return;
    const link = event.target.closest?.('a[href]');
    if (!link) return;
    if (link.hasAttribute('download')) report('booklet_download');
    if (link.protocol === 'tel:') report('contact_phone');
    if (link.protocol === 'mailto:' && !link.search) report('contact_email');
  });
  document.addEventListener('auxclick', event => {
    if (event.button === 1 && !event.defaultPrevented && event.target.closest?.('a[download]')) {
      report('booklet_download');
    }
  });
  document.addEventListener('israel:newsletter-subscribed', () => report('newsletter_subscribed'));

  if (document.querySelector('#reading-region')) report('booklet_reader_open');

  const services = document.querySelectorAll('.service h3');
  if (!services.length || !('IntersectionObserver' in window)) return;
  const seen = new Set();
  const observer = new IntersectionObserver(entries => {
    for (const { target, intersectionRatio } of entries) {
      if (intersectionRatio < .75 || document.hidden) continue;
      seen.add(target);
      report('service_view', { service: target.id.replace(/-title$/, '') });
      observer.unobserve(target);
    }
  }, { threshold: .75, rootMargin: '-100px 0px 0px' });
  const observeServices = () => {
    if (!document.hidden) services.forEach(heading => {
      if (!seen.has(heading)) observer.observe(heading);
    });
  };
  document.addEventListener('visibilitychange', () => {
    observer.disconnect();
    observeServices();
  });
  observeServices();
})();
