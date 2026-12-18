/**
 * Firulapp Web - Resolución dinámica de Backend URL vía Firebase Remote Config
 * Proyecto: firulappoauth2 (mismas llaves que firulapp y firulapp_admin:
 *   backend_api_url / backend_api_url_pilot / backend_api_url_qa)
 */
(function () {
  const FALLBACK_PROD_API_BASE = 'https://api.firulapp.com/api';
  const FALLBACK_PILOT_API_BASE = 'https://firulapp-gateway-pilot-105364537080.us-south1.run.app/api';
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

  function getHost(hostname) {
    return String(hostname != null ? hostname : window.location.hostname).trim().toLowerCase();
  }

  function isLocalHost(hostname) {
    const h = getHost(hostname);
    return h === 'localhost' || h === '127.0.0.1';
  }

  function isProdHost(hostname) {
    const h = getHost(hostname);
    return h === 'firulapp.com' || h === 'www.firulapp.com';
  }

  function isPilotHost(hostname) {
    const h = getHost(hostname);
    return h === 'pilot.firulapp.com' || h === 'piloto.firulapp.com';
  }

  function isQaHost(hostname) {
    const h = getHost(hostname);
    return h === 'qa.firulapp.com';
  }

  function resolveEnvironment(hostname) {
    if (isLocalHost(hostname)) return 'local';
    if (isProdHost(hostname)) return 'prod';
    if (isPilotHost(hostname)) return 'pilot';
    if (isQaHost(hostname)) return 'qa';
    return 'qa';
  }

  function getFallbackApiBaseForEnv(env) {
    if (env === 'local') return FALLBACK_LOCAL_API_BASE;
    if (env === 'prod') return FALLBACK_PROD_API_BASE;
    if (env === 'pilot') return FALLBACK_PILOT_API_BASE;
    return FALLBACK_QA_API_BASE;
  }

  function normalizePortalUrl(rawInput) {
    const trimmed = String(rawInput || '').trim().replace(/\/+$/, '');
    if (!trimmed) return FALLBACK_PORTAL_URL;
    return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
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
    const env = resolveEnvironment();
    if (env === 'local') {
      return FALLBACK_LOCAL_API_BASE;
    }

    const envFallback = getFallbackApiBaseForEnv(env);

    try {
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Remote Config timeout')), 4000)
      );

      const fetchPromise = (async () => {
        await loadScript('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
        await loadScript('https://www.gstatic.com/firebasejs/10.14.1/firebase-remote-config-compat.js');

        if (!window.firebase) return envFallback;

        if (!window.firebase.apps.length) {
          window.firebase.initializeApp(FIREBASE_WEB_CONFIG);
        }

        const rc = window.firebase.remoteConfig();
        rc.settings.minimumFetchIntervalMillis = 60000;
        rc.settings.fetchTimeoutMillis = 4000;
        rc.defaultConfig = {
          backend_api_url: FALLBACK_PROD_API_BASE,
          backend_api_url_pilot: FALLBACK_PILOT_API_BASE,
          backend_api_url_qa: FALLBACK_QA_API_BASE,
          recaptcha_site_key: '',
          b2b_portal_url: FALLBACK_PORTAL_URL,
          b2b_portal_url_pilot: FALLBACK_PORTAL_URL,
          b2b_portal_url_qa: FALLBACK_PORTAL_URL
        };

        await rc.fetchAndActivate();

        const prodUrl = rc.getValue('backend_api_url').asString().trim();
        const pilotUrl = rc.getValue('backend_api_url_pilot').asString().trim();
        const qaUrl = rc.getValue('backend_api_url_qa').asString().trim();
        const rcSiteKey = rc.getValue('recaptcha_site_key').asString().trim();
        const rcPortalProd = rc.getValue('b2b_portal_url').asString().trim();
        const rcPortalPilot = rc.getValue('b2b_portal_url_pilot').asString().trim();
        const rcPortalQa = rc.getValue('b2b_portal_url_qa').asString().trim();

        if (rcSiteKey) {
          cachedRecaptchaSiteKey = rcSiteKey;
        }

        if (env === 'prod') {
          cachedPortalUrl = normalizePortalUrl(rcPortalProd);
          return normalizeApiBase(prodUrl || FALLBACK_PROD_API_BASE);
        }

        if (env === 'pilot') {
          cachedPortalUrl = normalizePortalUrl(rcPortalPilot || rcPortalProd);
          return normalizeApiBase(pilotUrl || FALLBACK_PILOT_API_BASE);
        }

        cachedPortalUrl = normalizePortalUrl(rcPortalQa || rcPortalProd);
        return normalizeApiBase(qaUrl || FALLBACK_QA_API_BASE);
      })();

      return await Promise.race([fetchPromise, timeoutPromise]);
    } catch (_) {
      return envFallback;
    }
  }

  window.FirulappConfig = {
    getEnvironment() {
      return resolveEnvironment();
    },
    isProdHost,
    isPilotHost,
    isQaHost,
    resolveEnvironment,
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
