/**
 * Vita Dream — i18n DOM Controller & Accessible Navbar Language Switcher
 *
 * Features:
 * - Persists selected language in localStorage (`vitadream_lang`)
 * - Smooth cross-fade transition with zero layout shift
 * - Crisp inline SVG flags (renders consistently on Windows, macOS, iOS, Android)
 * - Keyboard accessible dropdown (Escape, ArrowDown, ArrowUp, Enter)
 * - Non-intrusive toast confirmation on language switch
 */
(function (global) {
  'use strict';

  class VitaI18nController {
    constructor() {
      this.config = global.VITA_I18N_CONFIG;
      this.languages = global.VITA_LANGUAGES;
      this.service = new global.VitaTranslationService(this.config, global.VITA_DICTIONARY);
      this.currentLang = this._resolveInitialLang();
      this.listeners = new Set();
      this.isOpen = false;
      this.toastTimer = null;
    }

    init() {
      this._buildDropdownMenu();
      this._bindDropdownEvents();
      this.applyLanguage(this.currentLang, { animate: false, notify: false, persist: true });
    }

    getLang() {
      return this.currentLang;
    }

    t(key) {
      return this.service.getKey(key, this.currentLang);
    }

    onChange(callback) {
      this.listeners.add(callback);
      return () => this.listeners.delete(callback);
    }

    /**
     * Switches the active language smoothly and persists to localStorage.
     */
    setLanguage(langCode) {
      if (!this.languages[langCode]) return;
      if (langCode === this.currentLang) {
        this.closeDropdown();
        return;
      }
      this.closeDropdown();
      this.applyLanguage(langCode, { animate: true, notify: true, persist: true });
    }

    applyLanguage(langCode, options = {}) {
      const { animate = true, notify = false, persist = true } = options;
      const langMeta = this.languages[langCode] || this.languages[this.config.defaultLang];
      this.currentLang = langMeta.code;

      if (persist) {
        try {
          localStorage.setItem(this.config.storageKey, this.currentLang);
        } catch {
          // Ignore private-browsing storage restrictions
        }
      }

      const updateDom = () => {
        // 1. Update document metadata
        document.documentElement.lang = langMeta.htmlLang;
        document.title = this.t('meta.title');

        // 2. Update all [data-i18n] text nodes
        document.querySelectorAll('[data-i18n]').forEach((el) => {
          const key = el.getAttribute('data-i18n');
          const value = this.t(key);
          if (typeof value === 'string') {
            el.textContent = value;
          }
        });

        // 3. Update placeholders & aria-labels
        document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
          const key = el.getAttribute('data-i18n-placeholder');
          el.setAttribute('placeholder', this.t(key));
        });

        document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
          const key = el.getAttribute('data-i18n-aria');
          el.setAttribute('aria-label', this.t(key));
        });

        // 4. Sync trigger button & active item checkmarks
        this._syncTriggerUI(langMeta);
        this._syncMenuSelection(langMeta.code);

        // 5. Notify subscribed components (e.g. rotating hero verbs, active brief demo)
        this.listeners.forEach((cb) => cb(this.currentLang, langMeta));
      };

      if (animate) {
        document.body.classList.add('i18n-switching');
        window.setTimeout(() => {
          updateDom();
          requestAnimationFrame(() => {
            document.body.classList.remove('i18n-switching');
          });
          if (notify) {
            this._showToast(langMeta);
          }
        }, Math.round(this.config.transitionDurationMs / 2));
      } else {
        updateDom();
        if (notify) {
          this._showToast(langMeta);
        }
      }
    }

    _resolveInitialLang() {
      // 1. Check localStorage first
      try {
        const saved = localStorage.getItem(this.config.storageKey);
        if (saved && this.languages[saved]) {
          return saved;
        }
      } catch {
        // Ignore storage access errors
      }

      // 2. Fallback to browser language if supported
      const navLang = (navigator.language || '').toLowerCase();
      for (const code of this.config.supportedLangs) {
        if (navLang === code || navLang.startsWith(code + '-')) {
          return code;
        }
      }

      // 3. Default language from config
      return this.config.defaultLang;
    }

    _buildDropdownMenu() {
      const listEl = document.getElementById('lang-dropdown-list');
      if (!listEl) return;

      listEl.innerHTML = '';
      this.config.supportedLangs.forEach((code) => {
        const meta = this.languages[code];
        if (!meta) return;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'lang-option';
        btn.setAttribute('role', 'menuitemradio');
        btn.setAttribute('data-lang-option', meta.code);
        btn.setAttribute('aria-checked', String(meta.code === this.currentLang));
        btn.innerHTML = `
          <span class="lang-option-flag">${meta.flagSvg}</span>
          <span class="lang-option-labels">
            <span class="lang-option-native">${meta.nativeName}</span>
            <span class="lang-option-en">${meta.englishName}</span>
          </span>
          <span class="lang-option-check" aria-hidden="true">
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="4 10.5 8 14.5 16 6.5"></polyline>
            </svg>
          </span>
        `;

        btn.addEventListener('click', () => this.setLanguage(meta.code));
        listEl.appendChild(btn);
      });
    }

    _bindDropdownEvents() {
      const trigger = document.getElementById('lang-trigger');
      const dropdown = document.getElementById('lang-dropdown');
      const wrapper = document.getElementById('lang-switcher');
      if (!trigger || !dropdown || !wrapper) return;

      trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleDropdown();
      });

      document.addEventListener('click', (e) => {
        if (this.isOpen && !wrapper.contains(e.target)) {
          this.closeDropdown();
        }
      });

      document.addEventListener('keydown', (e) => {
        if (!this.isOpen) return;
        if (e.key === 'Escape') {
          this.closeDropdown();
          trigger.focus();
          return;
        }
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          const items = Array.from(dropdown.querySelectorAll('.lang-option'));
          const idx = items.indexOf(document.activeElement);
          const nextIdx =
            e.key === 'ArrowDown'
              ? (idx + 1) % items.length
              : (idx - 1 + items.length) % items.length;
          items[nextIdx]?.focus();
        }
      });
    }

    toggleDropdown() {
      if (this.isOpen) {
        this.closeDropdown();
      } else {
        this.openDropdown();
      }
    }

    openDropdown() {
      const trigger = document.getElementById('lang-trigger');
      const dropdown = document.getElementById('lang-dropdown');
      if (!trigger || !dropdown) return;

      this.isOpen = true;
      trigger.setAttribute('aria-expanded', 'true');
      dropdown.classList.add('is-open');
    }

    closeDropdown() {
      const trigger = document.getElementById('lang-trigger');
      const dropdown = document.getElementById('lang-dropdown');
      if (!trigger || !dropdown) return;

      this.isOpen = false;
      trigger.setAttribute('aria-expanded', 'false');
      dropdown.classList.remove('is-open');
    }

    _syncTriggerUI(langMeta) {
      const flagEl = document.getElementById('lang-trigger-flag');
      const labelEl = document.getElementById('lang-trigger-label');
      if (flagEl) flagEl.innerHTML = langMeta.flagSvg;
      if (labelEl) labelEl.textContent = langMeta.nativeName;
    }

    _syncMenuSelection(activeCode) {
      document.querySelectorAll('[data-lang-option]').forEach((btn) => {
        const isActive = btn.getAttribute('data-lang-option') === activeCode;
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-checked', String(isActive));
      });
    }

    _showToast(langMeta) {
      const toast = document.getElementById('i18n-toast');
      if (!toast) return;

      const flagSlot = toast.querySelector('.toast-flag');
      const textSlot = toast.querySelector('.toast-text');
      if (flagSlot) flagSlot.innerHTML = langMeta.flagSvg;
      if (textSlot) textSlot.textContent = this.t('toast.switched');

      toast.classList.add('is-visible');
      if (this.toastTimer) window.clearTimeout(this.toastTimer);
      this.toastTimer = window.setTimeout(() => {
        toast.classList.remove('is-visible');
      }, 2400);
    }
  }

  global.vitaI18n = new VitaI18nController();
})(window);
