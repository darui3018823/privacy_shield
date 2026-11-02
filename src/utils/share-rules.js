/**
 * Domain-rule helpers shared by the options page and the share cleaner.
 * @module share-rules
 */

import { SUPPORTED_DOMAINS } from '../config/config.js';

/**
 * Merge stored domain rules with built-in defaults.
 * - Domains added in newer versions (absent from older saved settings) are appended.
 * - stripParams always comes from the built-in list so tracker updates ship with
 *   the extension; the user's enabled flag is kept.
 * @param {Object|null} stored - Domain rules from storage
 * @returns {Object} Merged domain rules
 */
export const mergeDomainRules = (stored) => {
  const merged = { ...(stored || {}) };
  for (const [key, def] of Object.entries(SUPPORTED_DOMAINS)) {
    if (!merged[key]) {
      merged[key] = JSON.parse(JSON.stringify(def));
    } else if (def.stripParams) {
      merged[key] = { ...merged[key], stripParams: [...def.stripParams] };
    }
  }
  return merged;
};

/**
 * Active share-cleaning rules: enabled domains that define stripParams.
 * @param {Object|null} stored - Domain rules from storage
 * @returns {Array<{matches: Array<string>, stripParams: Array<string>}>}
 */
export const getShareRules = (stored) =>
  Object.values(mergeDomainRules(stored))
    .filter(d => d.enabled !== false && Array.isArray(d.stripParams) && d.stripParams.length > 0)
    .map(d => ({ matches: d.matches, stripParams: d.stripParams }));
