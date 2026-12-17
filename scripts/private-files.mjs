// One list of files that must never leave this machine in an archive (release ZIPs, migration snapshot).
// Paths are repository-relative with forward slashes. .gitignore keeps the same reports out of Git.
// Used by scripts/package.mjs, scripts/migration-sync.mjs and tests/package.test.mjs.

// Private reports that quote Search Console figures or audit details (see CLAUDE.md 4.6 "Private reports").
export const PRIVATE = [
  /^docs\/audits\/SEO-.*_REPORT\.md$/,
  /^docs\/audits\/GEO-AUDIT-REPORT-/,
  /^docs\/audits\/SEO-02_TECHNICAL_GEO_AUDIT\.md$/,
  /^docs\/audits\/SEO-02_M3_PROPOSAL\.md$/,   // owner decision REL-01A.1: kept private
  /^docs\/audits\/private\//,
  /(^|\/)search-console\//,
];

// Local artefacts, build output, credentials and machine settings: never in a release archive.
export const RELEASE_EXCLUDE = [
  /^\.git(\/|$)/, /(^|\/)node_modules\//, /^dist\//, /^release\//, /(^|\/)__pycache__\//, /(^|\/)\.venv\//, /(^|\/)(bin|obj)\//, /(^|\/)\.vs\//,
  /\.npz$/, /^qa\/bad\.json$/, /^qa\/screenshots\//, /(^|\/)\.env(\..*)?$/, /\.(pem|key|pfx|p12)$/i, /(^|\/)\.claude\//, /^qa\/mockups\//,
  /(^|\/)(credentials|secrets?)(\.[a-z]+)?$/i, /\.zip$/i, /(^|\/)Thumbs\.db$/, /(^|\/)\.DS_Store$/,
];

export const isPrivate = (rel) => PRIVATE.some((re) => re.test(rel));
export const excludedFromRelease = (rel) => isPrivate(rel) || RELEASE_EXCLUDE.some((re) => re.test(rel));

// Text that looks like a real secret. A match stops packaging.
export const SECRET_PATTERNS = [
  [/ca-pub-(?!1234567890123456\b)\d{10,}/, 'AdSense publisher id (only the documented fake test id 1234567890123456 is allowed)'],
  [/AKIA[0-9A-Z]{16}/, 'AWS access key'],
  [/-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/, 'private key'],
  [/\bsk-(proj-)?[A-Za-z0-9_-]{32,}/, 'API secret key'],
  [/\bghp_[A-Za-z0-9]{36}\b/, 'GitHub token'],
  [/\bxox[bp]-[A-Za-z0-9-]{20,}/, 'Slack token'],
];
