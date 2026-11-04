/**
 * Adds a "copy via FxTwitter" item to X's post share menu, right above
 * "Copy link". The copied URL is rebuilt from the post's path only
 * (https://fxtwitter.com/<user>/status/<id>), so it never carries share
 * tracking params, and it embeds properly on Discord and similar services.
 * @module x-fxtwitter
 */

const FX_HOST = 'https://fxtwitter.com';
const ITEM_ATTR = 'data-ups-fxtwitter';
const STATUS_PATH = /^\/([A-Za-z0-9_]+)\/status\/(\d+)/;
// "Copy link" label across the locales most likely to be used
const COPY_LINK_LABEL = /^(リンクをコピー|Copy link|링크 복사하기|复制链接|複製連結)$/;

/**
 * Canonical status path ("/user/status/123") from an href or pathname.
 * @param {string|null} href
 * @returns {string|null}
 */
const toStatusPath = (href) => {
  if (!href) return null;
  try {
    const m = new URL(href, location.origin).pathname.match(STATUS_PATH);
    return m ? `/${m[1]}/status/${m[2]}` : null;
  } catch {
    return null;
  }
};

/**
 * Status path of a post article: its timestamp link is the permalink.
 * @param {Element|null} article
 * @returns {string|null}
 */
const statusPathOf = (article) => {
  if (!article) return null;
  for (const time of article.querySelectorAll('a[href*="/status/"] time')) {
    const path = toStatusPath(time.closest('a').getAttribute('href'));
    if (path) return path;
  }
  return null;
};

const closeMenu = () => {
  const opts = { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true, cancelable: true };
  document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', opts));
  document.dispatchEvent(new KeyboardEvent('keydown', opts));
};

/**
 * Replace the label text of a cloned menu item, keeping its markup/styles.
 * @param {Element} item
 * @param {string} label
 */
const setLabel = (item, label) => {
  const walker = document.createTreeWalker(item, NodeFilter.SHOW_TEXT);
  let node;
  let done = false;
  while ((node = walker.nextNode())) {
    if (!node.nodeValue.trim()) continue;
    node.nodeValue = done ? '' : label;
    done = true;
  }
};

/**
 * @param {() => boolean} isEnabled - Whether the X share rule is currently active
 */
export const initFxTwitterCopy = (isEnabled) => {
  /** Post whose share button was clicked last */
  let lastArticle = null;

  document.addEventListener('click', (e) => {
    const target = e.target instanceof Element ? e.target : null;
    if (!target || target.closest(`[${ITEM_ATTR}]`)) return;
    if (target.closest('[role="menu"]')) return;
    lastArticle = target.closest('article') || null;
  }, true);

  const decorate = (menu) => {
    const copyItem = [...menu.querySelectorAll(`[role="menuitem"]:not([${ITEM_ATTR}])`)]
      .find(el => COPY_LINK_LABEL.test(el.textContent.trim()));
    if (!copyItem) return;

    // React may insert items (e.g. "Send via chat") after ours renders, landing
    // them between our item and "Copy link"; move ours back next to it.
    const existing = menu.querySelector(`[${ITEM_ATTR}]`);
    if (existing) {
      if (existing.nextElementSibling !== copyItem) copyItem.before(existing);
      return;
    }

    const path = statusPathOf(lastArticle) || toStatusPath(location.pathname);
    if (!path) return;

    const item = copyItem.cloneNode(true);
    item.setAttribute(ITEM_ATTR, '');
    item.removeAttribute('data-testid');
    item.removeAttribute('id');
    const ja = (document.documentElement.lang || navigator.language).startsWith('ja');
    setLabel(item, ja ? 'FxTwitter経由でリンクをコピー' : 'Copy link via FxTwitter');

    // X applies the hover background from React state, which a clone does not
    // get; tint with the label color the way X's own highlight looks.
    const label = [...item.querySelectorAll('*')].find(el => el.childElementCount === 0 && el.textContent.trim()) || item;
    const setHover = (on) => {
      if (!on) return item.style.removeProperty('background-color');
      // Computed lazily: the clone has no computed style until it is in the DOM
      const hoverBg = `color-mix(in srgb, ${getComputedStyle(label).color} 3.5%, transparent)`;
      item.style.setProperty('background-color', hoverBg, 'important');
    };
    item.addEventListener('mouseenter', () => setHover(true));
    item.addEventListener('mouseleave', () => setHover(false));
    item.addEventListener('focus', () => setHover(true));
    item.addEventListener('blur', () => setHover(false));
    setHover(false);

    item.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      try {
        await navigator.clipboard.writeText(FX_HOST + path);
      } catch {
        // Clipboard can be denied (e.g. document not focused); nothing to fall back to
      }
      closeMenu();
    });

    copyItem.before(item);
  };

  const scan = () => {
    if (!isEnabled()) return;
    document.querySelectorAll('[role="menu"]').forEach(decorate);
  };

  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
};
