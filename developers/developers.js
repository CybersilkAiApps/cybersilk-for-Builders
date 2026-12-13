(() => {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const studies = document.querySelector('.miniatures');
  const title = document.getElementById('study-name');
  const hero = document.getElementById('hero-image');

  function reveal(image) {
    if (!reduceMotion.matches && image.animate) {
      image.animate([{opacity: .7}, {opacity: 1}], {duration: 320, easing: 'ease-out'});
    }
  }

  studies.hidden = false;
  let requestedStudy;
  studies.addEventListener('click', event => {
    const study = event.target.closest('button');
    if (!study) return;
    requestedStudy = study;
    if (study.getAttribute('aria-pressed') === 'true') {
      title.textContent = study.getAttribute('aria-label');
      return;
    }
    const small = study.querySelector('img');
    const next = new Image();
    next.sizes = hero.sizes;
    next.onload = () => {
      if (requestedStudy !== study) return;
      hero.srcset = next.srcset;
      hero.src = next.src;
      reveal(hero);
      for (const option of studies.querySelectorAll('button')) {
        option.setAttribute('aria-pressed', String(option === study));
      }
      title.textContent = study.getAttribute('aria-label');
    };
    next.onerror = () => {
      if (requestedStudy === study) title.textContent = 'View unavailable. Try again.';
    };
    next.srcset = small.src + ' ' + small.getAttribute('width') + 'w, ' + study.dataset.large + ' ' + study.dataset.width + 'w';
    next.src = study.dataset.large;
  });

  const options = document.getElementById('options');
  const kitchen = document.getElementById('kitchen');
  const status = document.getElementById('preview-status');
  const names = {warm: 'travertine and oak', coastal: 'Calacatta and white', dark: 'Nero and charcoal'};
  let lastView = {finish: 'warm', light: 'am'};
  let requestedImage;
  function showKitchen() {
    const finish = options.querySelector('[name="finish"]:checked').value;
    const light = options.querySelector('[name="light"]:checked').value;
    const next = new Image();
    requestedImage = next;
    status.textContent = '';
    kitchen.setAttribute('aria-busy', 'true');
    next.onload = () => {
      if (requestedImage !== next) return;
      kitchen.src = next.src;
      kitchen.alt = 'Sample kitchen with ' + names[finish] + (light === 'am' ? ' in daylight' : ' at dusk');
      kitchen.removeAttribute('aria-busy');
      reveal(kitchen);
      lastView = {finish, light};
    };
    next.onerror = () => {
      if (requestedImage !== next) return;
      for (const radio of options.querySelectorAll('input')) {
        radio.checked = radio.value === lastView[radio.name];
      }
      kitchen.removeAttribute('aria-busy');
      status.textContent = 'That view could not load. Please try again.';
    };
    next.src = '/finishes/residence-a/img/' + finish + '-' + light + '.jpg';
  }

  options.hidden = false;
  options.addEventListener('change', showKitchen);
  // Browsers may restore a visitor’s choices when returning from the full selector.
  window.addEventListener('pageshow', () => {
    if (options.querySelector(':checked:not([checked])')) showKitchen();
  });
})();
