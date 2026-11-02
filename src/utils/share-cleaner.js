/**
 * Strip share-tracking query parameters (YouTube si, Instagram igsh, X s/t ...)
 * from URLs. Pure functions with no chrome.* dependency so they can run in the
 * page's MAIN world as well as in the isolated content-script world.
 * @module share-cleaner
 */

import { hostMatches } from '../config/config.js';

/**
 * @typedef {Object} ShareRule
 * @property {Array<string>} matches - Domains the rule applies to (subdomains included)
 * @property {Array<string>} stripParams - Param names to remove; a trailing "*" matches by prefix
 */

const URL_IN_TEXT = /https?:\/\/[^\s<>"'`]+/g;
const TRAILING_PUNCTUATION = /^(.*?)([.,!?;:)\]}、。！？」』）]*)$/su;

/**
 * @param {string} key - Query parameter name
 * @param {Array<string>} stripParams - Parameter patterns
 * @returns {boolean}
 */
const shouldStrip = (key, stripParams) =>
  stripParams.some(p => (p.endsWith('*') ? key.startsWith(p.slice(0, -1)) : key === p));

/**
 * Remove tracking params from a single URL. Returns the input unchanged when
 * it is not a URL, no rule matches its host, or nothing was removed.
 * @param {string} raw - URL string
 * @param {Array<ShareRule>} rules - Active rules
 * @returns {string}
 */
export const cleanShareUrl = (raw, rules) => {
  let url;
  try {
    url = new URL(raw);
  } catch {
    return raw;
  }

  const rule = rules.find(r => r.matches.some(m => hostMatches(url.hostname, m)));
  if (!rule) return raw;

  const keys = [...new Set(url.searchParams.keys())].filter(k => shouldStrip(k, rule.stripParams));
  if (keys.length === 0) return raw;

  keys.forEach(k => url.searchParams.delete(k));
  return url.toString();
};

/**
 * Clean every http(s) URL found in a block of text (share messages often wrap
 * the link in a sentence).
 * @param {string} text - Arbitrary text
 * @param {Array<ShareRule>} rules - Active rules
 * @returns {string}
 */
export const cleanShareText = (text, rules) => {
  if (!text || rules.length === 0) return text;
  return text.replace(URL_IN_TEXT, (match) => {
    // Sentence punctuation right after a link ("...?s=20." / "(https://...)") is not part of it
    const [, url, trailing] = match.match(TRAILING_PUNCTUATION);
    return cleanShareUrl(url, rules) + trailing;
  });
};
