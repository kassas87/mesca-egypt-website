(() => {
  'use strict';
  const button = document.querySelector('.mobile-menu-btn');
  const nav = document.querySelector('.nav-links');
  if (!button || !nav) return;
  function setOpen(open) {
    nav.classList.toggle('active', open);
    button.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
  }
  button.addEventListener('click', () => setOpen(!nav.classList.contains('active')));
  nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setOpen(false)));
  document.addEventListener('click', event => {
    if (nav.classList.contains('active') && !nav.contains(event.target) && !button.contains(event.target)) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('active')) {
      setOpen(false);
      button.focus();
    }
  });
  const desktop = window.matchMedia('(min-width: 1101px)');
  desktop.addEventListener('change', event => { if (event.matches) setOpen(false); });
})();
