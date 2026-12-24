/**
 * The menu button is in the server HTML, so on a slow phone it can be tapped before React is
 * listening. This inline script holds such taps back from React (which replays only some of them)
 * and remembers whether the menu should be open; the navbar picks that up once it is ready.
 */
export const earlyMenuScript = `(function(){
  var early = (window.__earlyMenu = { open: false });
  function onClick(event) {
    var target = event.target;
    if (!target || !target.closest || !target.closest('[aria-controls="mobile-menu"]')) return;
    event.stopImmediatePropagation();
    early.open = !early.open;
  }
  early.stop = function () { window.removeEventListener('click', onClick, true); };
  window.addEventListener('click', onClick, true);
})();`;

/** Hands taps over to React for good. Returns true if the visitor had already opened the menu. */
export function takeEarlyMenu() {
  const early = window.__earlyMenu;
  if (!early) return false;
  early.stop();
  delete window.__earlyMenu;
  return early.open;
}
