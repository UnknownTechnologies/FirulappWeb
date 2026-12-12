/**
 * Firulapp Web - Resolución dinámica de Backend URL vía Firebase Remote Config
 * Proyecto: firulappoauth2 (mismas llaves que firulapp y firulapp_admin: backend_api_url / backend_api_url_qa)
 */
(function () {
  const FALLBACK_QA_API_BASE = 'https://vinicio973-001-site5.ftempurl.com/api';
  const FALLBACK_LOCAL_API_BASE = 'http://localhost:5165/api';
  const FALLBACK_PORTAL_URL = 'https://portal.firulapp.com';

  const FIREBASE_WEB_CONFIG = {
    apiKey: 'AIzaSyDe7gaPFEK2w7QY5_wV7NoZdspRkUqA9ZM',
    authDomain: 'firulappoauth2.firebaseapp.com',
    projectId: 'firulappoauth2',
    storageBucket: 'firulappoauth2.firebasestorage.app',
    messagingSenderId: '105364537080',
    appId: '1:105364537080:web:b517f94aa307f34daac50d'
  };

  function isLocalHost() {
    const h = window.location.hostname;
    return h === 'localhost' || h === '127.0.0.1';
  }

  function isProdHost() {
    const h = window.location.hostname.toLowerCase();
    return h === 'firulapp.com' || h === 'www.firulapp.com';
  }

  function normalizeApiBase(rawInput) {
    let input = String(rawInput || '').trim();
    if (!input) return FALLBACK_QA_API_BASE;

    if (!/^https?:\/\//i.test(input)) {
      input = `https://${input}`;
    } else if (/^http:\/\//i.test(input) && !isLocalHost()) {
      input = input.replace(/^http:\/\//i, 'https://');
    }

    try {
      const url = new URL(input);
      let path = url.pathname.replace(/\/+$/, '');
      if (!path || path === '') {
        path = '/api';
      } else if (!path.endsWith('/api') && !path.includes('/api/')) {
        path = `${path}/api`;
      }
      return `${url.origin}${path}`;
    } catch (_) {
      return input.replace(/\/+$/, '');
    }
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const existing = document.querySelector(`script[src="${src}"]`);
      if (existing) {
        if (existing.dataset.loaded === 'true') {
          resolve();
          return;
        }
        existing.addEventListener('load', () => resolve(), { once: true });
        existing.addEventListener('error', () => reject(new Error(`Error loading ${src}`)), { once: true });
        return;
      }

      const script = document.createElement('script');
      script.src = src;
      script.async = true;
      script.onload = () => {
        script.dataset.loaded = 'true';
        resolve();
      };
      script.onerror = () => reject(new Error(`Error loading ${src}`));
      document.head.appendChild(script);
    });
  }

  let resolvedPromise = null;
  let cachedRecaptchaSiteKey = null;
  let cachedPortalUrl = FALLBACK_PORTAL_URL;

  async function resolveRemoteConfig() {
    if (isLocalHost()) {
      return FALLBACK_LOCAL_API_BASE;
    }

    try {
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Remote Config timeout')), 4000)
      );

      const fetchPromise = (async () => {
        await loadScript('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
        await loadScript('https://www.gstatic.com/firebasejs/10.14.1/firebase-remote-config-compat.js');

        if (!window.firebase) return FALLBACK_QA_API_BASE;

        if (!window.firebase.apps.length) {
          window.firebase.initializeApp(FIREBASE_WEB_CONFIG);
        }

        const rc = window.firebase.remoteConfig();
        rc.settings.minimumFetchIntervalMillis = 60000;
        rc.settings.fetchTimeoutMillis = 4000;
        rc.defaultConfig = {
          backend_api_url: FALLBACK_QA_API_BASE,
          backend_api_url_qa: FALLBACK_QA_API_BASE,
          recaptcha_site_key: '',
          b2b_portal_url: FALLBACK_PORTAL_URL
        };

        await rc.fetchAndActivate();

        const prodUrl = rc.getValue('backend_api_url').asString().trim();
        const qaUrl = rc.getValue('backend_api_url_qa').asString().trim();
        const rcSiteKey = rc.getValue('recaptcha_site_key').asString().trim();
        const rcPortalUrl = rc.getValue('b2b_portal_url').asString().trim();
        if (rcSiteKey) {
          cachedRecaptchaSiteKey = rcSiteKey;
        }
        if (rcPortalUrl) {
          cachedPortalUrl = /^https?:\/\//i.test(rcPortalUrl) ? rcPortalUrl.replace(/\/+$/, '') : `https://${rcPortalUrl.replace(/\/+$/, '')}`;
        }

        const chosen = isProdHost() ? (prodUrl || qaUrl) : (qaUrl || prodUrl);
        return normalizeApiBase(chosen || FALLBACK_QA_API_BASE);
      })();

      return await Promise.race([fetchPromise, timeoutPromise]);
    } catch (_) {
      return FALLBACK_QA_API_BASE;
    }
  }

  window.FirulappConfig = {
    getApiBase() {
      if (!resolvedPromise) {
        resolvedPromise = resolveRemoteConfig();
      }
      return resolvedPromise;
    },
    async getRecaptchaSiteKey() {
      await this.getApiBase();
      return cachedRecaptchaSiteKey;
    },
    async getPortalUrl() {
      await this.getApiBase();
      return cachedPortalUrl || FALLBACK_PORTAL_URL;
    }
  };
})();
