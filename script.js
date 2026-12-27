// A visible navigation is the fallback when JavaScript is unavailable.
document.documentElement.classList.add('js');
const header = document.querySelector('.site-header');
const menuButton = header?.querySelector('.menu-button');
const nav = header?.querySelector('.main-nav');

if (menuButton && nav) {
  function setMenu(open, restoreFocus = false) {
    nav.classList.toggle('open', open);
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    const icon = menuButton.querySelector('path');
    if (icon) icon.setAttribute('d', open ? 'm6 6 12 12M18 6 6 18' : 'M5 7h14M5 12h14M5 17h14');
    if (restoreFocus) menuButton.focus();
  }
  menuButton.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
  nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));
  document.addEventListener('pointerdown', event => {
    if (!header.contains(event.target) && menuButton.getAttribute('aria-expanded') === 'true') setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') setMenu(false, true);
  });
  const wider = window.matchMedia('(min-width:801px)');
  const onWidth = event => { if (event.matches) setMenu(false); };
  if (typeof wider.addEventListener === 'function') wider.addEventListener('change', onWidth);
  else if (typeof wider.addListener === 'function') wider.addListener(onWidth);
}
