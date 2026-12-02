(() => {
  const map = document.querySelector('.hero-map');
  const credit = document.querySelector('.hero-map-credit');
  const source = new URL('haifa.svg?v=water-fade', document.currentScript.src);

  fetch(source)
    .then(response => {
      if (!response.ok) throw new Error('Local hero map unavailable');
      return response.text();
    })
    .then(markup => {
      const svg = new DOMParser().parseFromString(markup, 'image/svg+xml').documentElement;
      if (svg.localName !== 'svg') throw new Error('Invalid local hero map');
      svg.setAttribute('focusable', 'false');
      map.append(svg);
      credit.hidden = false;
    })
    .catch(error => console.warn(error.message));
})();
