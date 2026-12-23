// The keyboard of a phone lies on the page and covers its lower half. The browser does not move the page away, because the page does not scroll.
// So while somebody writes, everything goes to the top, and the text field always stays above the keyboard.

/** So much of the screen is free at least above the keyboard, when the browser does not tell it. Some browsers do not, in full screen. */
const FREE = .55, SPACE = 14;

export function watchKeyboard(): void {
  if (!matchMedia('(any-pointer: coarse)').matches) return;
  const V = window.visualViewport, root = document.documentElement; let field: HTMLInputElement | null = null, timer = 0;
  const fit = (): void => {
    if (!field) return; const pan = V?.offsetTop ?? 0, free = Math.min(V?.height ?? Infinity, innerHeight * FREE); root.style.setProperty('--pan', `${pan}px`); root.style.setProperty('--lift', '0px');
    const { bottom } = field.getBoundingClientRect(); root.style.setProperty('--lift', `${Math.max(0, bottom + SPACE - pan - free)}px`);
  };
  const type = (q: HTMLInputElement | null): void => { field = q; document.body.classList.toggle('typing', !!q); fit(); };
  addEventListener('focusin', e => { clearTimeout(timer); if (e.target instanceof HTMLInputElement) type(e.target); });
  // A tap on a button takes the focus first. The page waits, or else the button moves away under the finger.
  addEventListener('focusout', () => { clearTimeout(timer); timer = window.setTimeout(() => type(null), 300); });
  V?.addEventListener('resize', fit); V?.addEventListener('scroll', fit); addEventListener('resize', fit);
  // A field that goes away does not lose the focus in all browsers.
  new MutationObserver(() => { if (field && !field.getClientRects().length) type(null); }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden'] });
}
