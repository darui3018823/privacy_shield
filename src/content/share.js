/**
 * Share-link cleaner, isolated world part.
 *
 * - Resolves which share rules are active (global pause + per-domain toggle)
 *   and hands them to share-main.js, which patches page clipboard APIs.
 * - Rewrites manual copies (Ctrl+C / context menu, and execCommand('copy')
 *   used by some share dialogs) through the DOM copy event.
 * @module share
 */

import { StorageManager } from '../utils/storage.js';
import { Logger } from '../utils/logger.js';
import { cleanShareText } from '../utils/share-cleaner.js';
import { getShareRules } from '../utils/share-rules.js';
import { hostMatches } from '../config/config.js';
import { initFxTwitterCopy } from './x-fxtwitter.js';

(() => {
  'use strict';

  const RULES_EVENT = 'ups:share-rules';
  const READY_EVENT = 'ups:share-ready';

  /** @type {Array<import('../utils/share-cleaner.js').ShareRule>} */
  let rules = [];

  const publishRules = () => {
    document.dispatchEvent(new CustomEvent(RULES_EVENT, { detail: JSON.stringify(rules) }));
  };

  const loadRules = async () => {
    try {
      const isPaused = await StorageManager.getIsPaused();
      rules = isPaused ? [] : getShareRules(await StorageManager.getDomainRules());
    } catch (error) {
      Logger.error('Failed to load share rules', error);
      rules = [];
    }
    publishRules();
  };

  /**
   * Text currently selected, including selections inside input/textarea
   * (window.getSelection() does not cover those).
   * @returns {string}
   */
  const getSelectedText = () => {
    const el = document.activeElement;
    if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA')) {
      try {
        if (typeof el.selectionStart === 'number' && el.selectionStart !== el.selectionEnd) {
          return el.value.slice(el.selectionStart, el.selectionEnd);
        }
      } catch {
        // Some input types (e.g. email) throw on selectionStart
      }
    }
    return String(window.getSelection() || '');
  };

  // Bubble phase on window runs after the page's own copy handlers, so links the
  // page placed into clipboardData itself can be cleaned too.
  window.addEventListener('copy', (e) => {
    if (rules.length === 0 || !e.clipboardData) return;

    const pageSetData = e.defaultPrevented;
    const text = pageSetData ? e.clipboardData.getData('text/plain') : getSelectedText();
    if (!text) return;

    const cleaned = cleanShareText(text, rules);
    if (cleaned === text) return;

    e.clipboardData.setData('text/plain', cleaned);
    if (pageSetData) {
      const html = e.clipboardData.getData('text/html');
      if (html) e.clipboardData.setData('text/html', cleanShareText(html, rules));
    }
    e.preventDefault();
  });

  document.addEventListener(READY_EVENT, publishRules);

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && (changes.domainRules || changes.isPaused)) {
      loadRules();
    }
  });

  // X: add "copy via FxTwitter" to the share menu while X's share rule is active
  if (window === window.top && ['x.com', 'twitter.com'].some(d => hostMatches(location.hostname, d))) {
    initFxTwitterCopy(() => rules.some(r => r.matches.includes('x.com')));
  }

  loadRules();
})();
