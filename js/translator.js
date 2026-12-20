/**
 * Vita Dream — Translation Service Adapter
 *
 * Supports:
 * - Local Dictionary Provider (instant, zero-latency demo mode)
 * - Google Cloud Translation API v2 (when googleCloudApiKey or proxyEndpoint is configured)
 * - Automatic localStorage caching for API responses
 */
(function (global) {
  'use strict';

  class TranslationService {
    constructor(config, dictionary) {
      this.config = config;
      this.dictionary = dictionary;
      this.cache = this._loadCache();
    }

    /**
     * Returns the active translation mode for diagnostics & UI status.
     */
    getActiveProvider() {
      if (this.config.proxyEndpoint && this.config.proxyEndpoint.trim() !== '') {
        return {
          id: 'proxy-api',
          label: 'Google Cloud Translation (Backend Proxy)',
          isLiveApi: true,
        };
      }
      if (this.config.googleCloudApiKey && this.config.googleCloudApiKey.trim() !== '') {
        return {
          id: 'google-cloud-v2',
          label: 'Google Cloud Translation API v2',
          isLiveApi: true,
        };
      }
      return {
        id: 'local-dictionary',
        label: 'Local Dictionary (Demo Mode)',
        isLiveApi: false,
      };
    }

    /**
     * Looks up a structured i18n key from the local dictionary.
     * Falls back gracefully to English, then Vietnamese, then the raw key.
     */
    getKey(key, lang) {
      const langPack = this.dictionary[lang];
      if (langPack && Object.prototype.hasOwnProperty.call(langPack, key)) {
        return langPack[key];
      }
      if (this.dictionary.en && Object.prototype.hasOwnProperty.call(this.dictionary.en, key)) {
        return this.dictionary.en[key];
      }
      if (this.dictionary.vi && Object.prototype.hasOwnProperty.call(this.dictionary.vi, key)) {
        return this.dictionary.vi[key];
      }
      return key;
    }

    /**
     * Translates arbitrary dynamic text (e.g., user-typed brief or CMS content).
     * Uses Google Cloud Translation API / Proxy if configured; otherwise returns
     * a localized demo translation or cached value.
     */
    async translateDynamicText(text, targetLang, sourceLang = 'auto') {
      const trimmed = (text || '').trim();
      if (!trimmed) return '';

      const cacheKey = `${targetLang}::${trimmed}`;
      if (this.cache[cacheKey]) {
        return this.cache[cacheKey];
      }

      const provider = this.getActiveProvider();

      // 1. Backend Proxy Mode (Recommended for Next.js production)
      if (provider.id === 'proxy-api') {
        try {
          const res = await fetch(this.config.proxyEndpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              texts: [trimmed],
              targetLang: this._mapToGoogleCode(targetLang),
              sourceLang: sourceLang === 'auto' ? undefined : this._mapToGoogleCode(sourceLang),
            }),
          });
          if (res.ok) {
            const data = await res.json();
            const translated = data?.translations?.[0];
            if (translated) {
              this._saveCacheEntry(cacheKey, translated);
              return translated;
            }
          }
        } catch (err) {
          console.warn('[Vita i18n] Proxy translation failed, falling back to local mode:', err);
        }
      }

      // 2. Direct Google Cloud Translation API v2 Mode
      if (provider.id === 'google-cloud-v2') {
        try {
          const url = `${this.config.googleTranslateEndpoint}?key=${encodeURIComponent(this.config.googleCloudApiKey)}`;
          const payload = {
            q: [trimmed],
            target: this._mapToGoogleCode(targetLang),
            format: 'text',
          };
          if (sourceLang !== 'auto') {
            payload.source = this._mapToGoogleCode(sourceLang);
          }
          const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          if (res.ok) {
            const data = await res.json();
            const translated = data?.data?.translations?.[0]?.translatedText;
            if (translated) {
              this._saveCacheEntry(cacheKey, translated);
              return translated;
            }
          }
        } catch (err) {
          console.warn('[Vita i18n] Google Cloud Translation API call failed:', err);
        }
      }

      // 3. Fallback: Demo mode (no fake API key)
      return trimmed;
    }

    _mapToGoogleCode(lang) {
      const map = { vi: 'vi', en: 'en', zh: 'zh-CN', ko: 'ko', ja: 'ja' };
      return map[lang] || 'en';
    }

    _loadCache() {
      try {
        const raw = localStorage.getItem(this.config.cacheStorageKey);
        return raw ? JSON.parse(raw) : {};
      } catch {
        return {};
      }
    }

    _saveCacheEntry(key, value) {
      this.cache[key] = value;
      try {
        // Keep cache bounded to 100 entries
        const keys = Object.keys(this.cache);
        if (keys.length > 100) {
          delete this.cache[keys[0]];
        }
        localStorage.setItem(this.config.cacheStorageKey, JSON.stringify(this.cache));
      } catch {
        // Ignore storage quota errors
      }
    }
  }

  global.VitaTranslationService = TranslationService;
})(window);
