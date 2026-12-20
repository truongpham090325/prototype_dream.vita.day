/**
 * Vita Dream — Interactive Prototype Logic
 * Handles:
 * - Rotating Hero Verb Animation (auto-syncs with active language)
 * - Interactive Brief Composer + Quick Prompt Chips
 * - Library Category Tabs
 * - FAQ Accordion
 * - Mobile Navigation Drawer
 * - Behind-the-Scenes & Translation Engine Status Modals
 */
(function () {
  'use strict';

  const i18n = window.vitaI18n;
  let verbIndex = 0;
  let verbTimer = null;
  let lastUserPrompt = '';
  let activeLibraryTab = 'tab1';

  document.addEventListener('DOMContentLoaded', () => {
    // 1. Initialize i18n controller first
    i18n.init();

    // 2. Wire interactive modules
    initHeroRotatingVerb();
    initHeroBriefComposer();
    initLibraryTabs();
    initFaqAccordion();
    initMobileMenu();
    initModals();

    // 3. Re-render dynamic JS-driven UI whenever language changes
    i18n.onChange(() => {
      updateRotatingVerbImmediate();
      renderBriefOutput();
      updateLibraryTabDescription();
      updateEngineStatusModal();
    });

    // Initial sync
    updateRotatingVerbImmediate();
    renderBriefOutput();
    updateLibraryTabDescription();
    updateEngineStatusModal();
  });

  /* ---------------------------------------------------------
   * 1. Hero Rotating Verb
   * --------------------------------------------------------- */
  function initHeroRotatingVerb() {
    const verbEl = document.getElementById('hero-rotating-verb');
    if (!verbEl) return;

    verbTimer = window.setInterval(() => {
      const verbs = i18n.t('hero.verbs');
      if (!Array.isArray(verbs) || verbs.length === 0) return;
      verbEl.classList.add('is-changing');
      window.setTimeout(() => {
        verbIndex = (verbIndex + 1) % verbs.length;
        verbEl.textContent = verbs[verbIndex];
        verbEl.classList.remove('is-changing');
      }, 180);
    }, 2600);
  }

  function updateRotatingVerbImmediate() {
    const verbEl = document.getElementById('hero-rotating-verb');
    const verbs = i18n.t('hero.verbs');
    if (!verbEl || !Array.isArray(verbs) || verbs.length === 0) return;
    verbEl.textContent = verbs[verbIndex % verbs.length];
  }

  /* ---------------------------------------------------------
   * 2. Hero Interactive Brief Composer
   * --------------------------------------------------------- */
  function initHeroBriefComposer() {
    const form = document.getElementById('hero-prompt-form');
    const input = document.getElementById('hero-prompt-input');
    const chips = document.querySelectorAll('[data-prompt-chip]');

    chips.forEach((chip) => {
      chip.addEventListener('click', () => {
        const text = chip.textContent.trim();
        if (input) {
          input.value = text;
          input.focus();
        }
        lastUserPrompt = text;
        renderBriefOutput(true);
      });
    });

    if (form && input) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const val = input.value.trim();
        if (!val) {
          input.focus();
          return;
        }
        lastUserPrompt = val;
        renderBriefOutput(true);
      });
    }
  }

  function renderBriefOutput(highlight = false) {
    const box = document.getElementById('hero-demo-output');
    const body = document.getElementById('hero-demo-body');
    if (!box || !body) return;

    if (!lastUserPrompt) {
      body.innerHTML = `<p class="demo-placeholder">${escapeHtml(i18n.t('hero.demoDefault'))}</p>`;
      return;
    }

    body.innerHTML = `
      <p class="demo-reply-lead"><strong>${escapeHtml(i18n.t('hero.demoReplyPrefix'))}</strong> “${escapeHtml(lastUserPrompt)}”</p>
      <ul class="demo-steps">
        <li>${escapeHtml(i18n.t('hero.demoStep1'))}</li>
        <li>${escapeHtml(i18n.t('hero.demoStep2'))}</li>
        <li>${escapeHtml(i18n.t('hero.demoStep3'))}</li>
      </ul>
    `;

    if (highlight) {
      box.classList.remove('pulse-highlight');
      void box.offsetWidth;
      box.classList.add('pulse-highlight');
    }
  }

  /* ---------------------------------------------------------
   * 3. Library Category Tabs
   * --------------------------------------------------------- */
  function initLibraryTabs() {
    const tabs = document.querySelectorAll('[data-library-tab]');
    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        activeLibraryTab = tab.getAttribute('data-library-tab');
        tabs.forEach((t) => {
          const active = t === tab;
          t.classList.toggle('is-active', active);
          t.setAttribute('aria-selected', String(active));
        });
        updateLibraryTabDescription();
      });
    });
  }

  function updateLibraryTabDescription() {
    const descEl = document.getElementById('library-tab-desc');
    if (!descEl) return;
    descEl.textContent = i18n.t(`library.${activeLibraryTab}.desc`);
  }

  /* ---------------------------------------------------------
   * 4. FAQ Accordion
   * --------------------------------------------------------- */
  function initFaqAccordion() {
    const triggers = document.querySelectorAll('.faq-trigger');
    triggers.forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = btn.closest('.faq-item');
        const isOpen = item.classList.contains('is-open');

        // Close siblings for tidy vertical layout
        document.querySelectorAll('.faq-item.is-open').forEach((openItem) => {
          openItem.classList.remove('is-open');
          openItem.querySelector('.faq-trigger')?.setAttribute('aria-expanded', 'false');
        });

        if (!isOpen) {
          item.classList.add('is-open');
          btn.setAttribute('aria-expanded', 'true');
        }
      });
    });
  }

  /* ---------------------------------------------------------
   * 5. Mobile Navigation Drawer
   * --------------------------------------------------------- */
  function initMobileMenu() {
    const toggleBtn = document.getElementById('mobile-menu-toggle');
    const drawer = document.getElementById('mobile-drawer');
    if (!toggleBtn || !drawer) return;

    const closeDrawer = () => {
      drawer.classList.remove('is-open');
      toggleBtn.setAttribute('aria-expanded', 'false');
    };

    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !drawer.classList.contains('is-open');
      drawer.classList.toggle('is-open', willOpen);
      toggleBtn.setAttribute('aria-expanded', String(willOpen));
    });

    drawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeDrawer);
    });

    document.addEventListener('click', (e) => {
      if (drawer.classList.contains('is-open') && !drawer.contains(e.target) && !toggleBtn.contains(e.target)) {
        closeDrawer();
      }
    });
  }

  /* ---------------------------------------------------------
   * 6. Behind-the-Scenes & Translation Engine Modals
   * --------------------------------------------------------- */
  function initModals() {
    const btsModal = document.getElementById('bts-modal');
    const btsCampaignTitle = document.getElementById('bts-campaign-title');
    const engineModal = document.getElementById('engine-modal');

    document.querySelectorAll('[data-open-bts]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const titleKey = btn.getAttribute('data-open-bts');
        if (btsCampaignTitle) {
          btsCampaignTitle.textContent = i18n.t(titleKey);
        }
        btsModal?.classList.add('is-open');
      });
    });

    document.getElementById('open-engine-status')?.addEventListener('click', () => {
      i18n.closeDropdown();
      updateEngineStatusModal();
      engineModal?.classList.add('is-open');
    });

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        btn.closest('.modal-backdrop')?.classList.remove('is-open');
      });
    });

    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) {
          backdrop.classList.remove('is-open');
        }
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-backdrop.is-open').forEach((m) => m.classList.remove('is-open'));
      }
    });
  }

  function updateEngineStatusModal() {
    const providerEl = document.getElementById('engine-provider-value');
    const storageEl = document.getElementById('engine-storage-value');
    if (!providerEl || !storageEl) return;

    const provider = i18n.service.getActiveProvider();
    providerEl.textContent = provider.label;

    let saved = '';
    try {
      saved = localStorage.getItem(window.VITA_I18N_CONFIG.storageKey) || '';
    } catch {
      saved = '(unavailable)';
    }
    storageEl.textContent = `${window.VITA_I18N_CONFIG.storageKey} = "${saved}"`;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
})();
