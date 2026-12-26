export const PAGE_ASSETS = {
  theme: '/dist/material/themes/ocean.css',
  preupgrade: '/dist/material/elements/preupgrade.css',
  stylesheet: '/dist/css/main.css',
  script: '/dist/site.js',
};

// The build fingerprints the page assets. Bun fingerprints the split JS chunks.
export const VERSIONED_ASSET = /^\/dist\/(?:[^/]+\.[a-f0-9]{16}\.(?:css|js)|chunk-[a-z0-9]+\.js)$/;
export const IMMUTABLE_CACHE = 'public, max-age=31536000, immutable';
