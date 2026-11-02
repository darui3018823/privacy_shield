/**
 * Share-link cleaner, MAIN world part.
 *
 * Share buttons on YouTube / Instagram / X copy links with page-side APIs
 * (navigator.clipboard, navigator.share) that the isolated content script
 * cannot intercept, so this script patches them in the page's own world.
 * It has no access to chrome.storage: the isolated script (share.js) sends
 * the active rules over a DOM event, and nothing is rewritten until it does.
 * @module share-main
 */

import { cleanShareText } from '../utils/share-cleaner.js';

(() => {
  'use strict';

  const RULES_EVENT = 'ups:share-rules';
  const READY_EVENT = 'ups:share-ready';

  /** @type {Array<import('../utils/share-cleaner.js').ShareRule>} */
  let rules = [];

  document.addEventListener(RULES_EVENT, (e) => {
    try {
      const parsed = JSON.parse(e.detail);
      rules = Array.isArray(parsed) ? parsed : [];
    } catch {
      rules = [];
    }
  });

  const clean = (value) => (typeof value === 'string' ? cleanShareText(value, rules) : value);

  // navigator.clipboard.writeText
  if (typeof Clipboard !== 'undefined' && Clipboard.prototype.writeText) {
    const originalWriteText = Clipboard.prototype.writeText;
    Clipboard.prototype.writeText = function (text) {
      return originalWriteText.call(this, clean(text));
    };
  }

  // navigator.clipboard.write (ClipboardItem with text/plain or text/html)
  if (typeof Clipboard !== 'undefined' && Clipboard.prototype.write && typeof ClipboardItem !== 'undefined') {
    const originalWrite = Clipboard.prototype.write;
    Clipboard.prototype.write = async function (items) {
      if (rules.length === 0 || !Array.isArray(items)) {
        return originalWrite.call(this, items);
      }
      try {
        const cleanedItems = await Promise.all(items.map(async (item) => {
          if (!item.types.some(t => t === 'text/plain' || t === 'text/html')) return item;
          const data = {};
          for (const type of item.types) {
            const blob = await item.getType(type);
            data[type] = (type === 'text/plain' || type === 'text/html')
              ? new Blob([clean(await blob.text())], { type })
              : blob;
          }
          return new ClipboardItem(data);
        }));
        return originalWrite.call(this, cleanedItems);
      } catch {
        return originalWrite.call(this, items);
      }
    };
  }

  // navigator.share (mobile / PWA share sheet)
  if (typeof Navigator !== 'undefined' && Navigator.prototype.share) {
    const originalShare = Navigator.prototype.share;
    Navigator.prototype.share = function (data) {
      if (data && typeof data === 'object' && rules.length > 0) {
        data = { ...data, url: clean(data.url), text: clean(data.text) };
        if (data.url === undefined) delete data.url;
        if (data.text === undefined) delete data.text;
      }
      return originalShare.call(this, data);
    };
  }

  // Ask the isolated script for rules in case it loaded first
  document.dispatchEvent(new CustomEvent(READY_EVENT));
})();
