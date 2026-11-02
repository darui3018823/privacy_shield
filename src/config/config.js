/**
 * Domain configuration for the Privacy Shield extension
 * @module config
 */

/**
 * Supported domains configuration
 * Each domain entry contains matching patterns, selectors, and settings
 * @constant {Object}
 */
export const SUPPORTED_DOMAINS = {
  google: {
    name: 'Google Search',
    matches: ['www.google.com', 'www.google.co.jp'],
    enabled: true,
    selectors: ['.O4T6Pe', '.vqkKIe', '.eKPi4', 'update-location', '.dfB0uf', '.VoqD8', '.eYSAde']
  },
  gemini: {
    name: 'Google Gemini',
    matches: ['gemini.google.com'],
    enabled: true,
    selectors: ['location-footer', '.location-menu-item-container', '.VoqD8', '.eYSAde']
  },
  amazon: {
    name: 'Amazon.co.jp',
    matches: ['www.amazon.co.jp'],
    enabled: true,
    selectors: [
      '#nav-global-location-popover-link',
      '#glow-ingress-block'
    ]
  },
  ogs: {
    name: 'Google Account Widget',
    matches: ['ogs.google.com'],
    enabled: true,
    selectors: ['.VoqD8', '.eYSAde']
  },
  youtube: {
    name: 'YouTube',
    matches: ['youtube.com', 'youtu.be'],
    enabled: true,
    selectors: [],
    // si: share tracking ID, pp: search/recommendation context, feature: share source
    stripParams: ['si', 'pp', 'feature']
  },
  instagram: {
    name: 'Instagram',
    matches: ['instagram.com'],
    enabled: true,
    selectors: [],
    stripParams: ['igsh', 'igshid', 'utm_*']
  },
  twitter: {
    name: 'X (Twitter)',
    matches: ['x.com', 'twitter.com'],
    enabled: true,
    selectors: [],
    // a: share tracking ID added in 2026 (e.g. /status/123?a=06Os6Mx...)
    stripParams: ['s', 't', 'a', 'ref_src', 'ref_url']
  }
};

/**
 * Domain display name mappings for friendly names
 * @constant {Object}
 */
export const DOMAIN_DISPLAY_NAMES = {
  'gemini.google.com': 'Google Gemini',
  'ogs.google.com': 'Google Account Widget',
  'google.com': 'Google Search',
  'google.co.jp': 'Google Search',
  'amazon.co.jp': 'Amazon.co.jp',
  'youtube.com': 'YouTube',
  'youtu.be': 'YouTube',
  'instagram.com': 'Instagram',
  'x.com': 'X (Twitter)',
  'twitter.com': 'X (Twitter)'
};

/**
 * Check whether a hostname is the given domain or one of its subdomains.
 * (Plain substring matching would make "x.com" match "netflix.com".)
 * @param {string} hostname - Hostname to test
 * @param {string} domain - Domain pattern such as "x.com" or "www.google.com"
 * @returns {boolean}
 */
export function hostMatches(hostname, domain) {
  return hostname === domain || hostname.endsWith(`.${domain}`);
}

/**
 * List of supported domain patterns for quick checks
 * @constant {Array<string>}
 */
export const SUPPORTED_DOMAIN_PATTERNS = Object.values(SUPPORTED_DOMAINS).flatMap(d => d.matches);

/**
 * Get the display name for a given domain
 * @param {string} domain - The domain hostname
 * @returns {string} The friendly display name or the original domain
 */
export function getDomainDisplayName(domain) {
  for (const [key, value] of Object.entries(DOMAIN_DISPLAY_NAMES)) {
    if (hostMatches(domain, key)) {
      return value;
    }
  }
  return domain;
}

/**
 * Check if a domain is supported
 * @param {string} domain - The domain hostname
 * @returns {boolean} True if the domain is supported
 */
export function isSupportedDomain(domain) {
  return SUPPORTED_DOMAIN_PATTERNS.some(pattern => hostMatches(domain, pattern));
}
