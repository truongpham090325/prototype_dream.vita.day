/**
 * Vita Dream — Multilingual (i18n) Configuration
 *
 * Priority order:
 * 1. Backend Proxy Endpoint (RECOMMENDED for production — keeps API key secure on server)
 * 2. Direct Google Cloud Translation API v2 key (only for restricted internal testing)
 * 3. Local Curated Dictionary (active by default when no API key is configured)
 *
 * NOTE: Never commit real API keys to public repositories.
 */
window.VITA_I18N_CONFIG = {
  // Default language when localStorage has no saved preference
  defaultLang: 'vi',

  // LocalStorage keys
  storageKey: 'vitadream_lang',
  cacheStorageKey: 'vitadream_tx_cache_v1',

  // Supported languages (order shown in Navbar dropdown)
  supportedLangs: ['vi', 'en', 'zh', 'ko', 'ja'],

  // Optional: Recommended production backend proxy (e.g. '/api/translate' in Next.js)
  // Expects POST { texts: string[], targetLang: string, sourceLang?: string }
  // Returns { translations: string[] }
  proxyEndpoint: '',

  // Optional: Google Cloud Translation API v2 Key
  // Leave empty to use the built-in 5-language demo dictionary (no fake keys).
  googleCloudApiKey: '',
  googleTranslateEndpoint: 'https://translation.googleapis.com/language/translate/v2',

  // Smooth transition duration in milliseconds
  transitionDurationMs: 180,
};
