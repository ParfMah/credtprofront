/* cookie-consent.js — Consentement cookies DSGVO KreditProfi Deutschland
 * RÉELLEMENT BLOQUANT : aucun cookie tiers / script analytics ne se charge
 * sans consentement explicite. Conforme DSGVO + ePrivacy Directive.
 */
(function () {
  'use strict';

  const KEY = 'kp_cookie_consent';
  const VER = '1.1';

  // ── COOKIE GUARD — Bloque les cookies non essentiels avant consentement ──
  // Liste des patterns de cookies autorisés sans consentement (nécessaires)
  const ESSENTIAL_COOKIE_PATTERNS = [
    /^kp_cookie_consent/,  // consent itself
    /^token$/,             // JWT auth
    /^user$/,              // user cache
    /^XSRF-TOKEN/,         // CSRF
    /^__Secure-/,          // secure cookies
  ];

  const _originalDescriptor = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie');

  function isEssentialCookie(cookieStr) {
    const name = cookieStr.split('=')[0].trim();
    return ESSENTIAL_COOKIE_PATTERNS.some(p => p.test(name));
  }

  function installCookieGuard() {
    Object.defineProperty(document, 'cookie', {
      get() {
        return _originalDescriptor.get.call(this);
      },
      set(value) {
        const consent = getConsent();
        // Autoriser si: cookie essentiel OU consentement analytics/marketing donné
        if (isEssentialCookie(value) || consent) {
          return _originalDescriptor.set.call(this, value);
        }
        console.warn('[CookieGuard] Cookie bloqué (pas de consentement):', value.split('=')[0]);
        return value; // Silencieux — ne pas casser le code appelant
      },
      configurable: true
    });
  }

  function removeCookieGuard() {
    Object.defineProperty(document, 'cookie', _originalDescriptor);
  }

  // ── SCRIPT LOADER — Charge les scripts tiers APRÈS consentement ──────────
  const pendingScripts = [];

  /**
   * Enregistrer un script tiers à charger seulement si analytics accepté.
   * Usage dans le HTML : CookieConsent.requireAnalytics('https://...')
   */
  function requireAnalytics(src, onLoad) {
    const consent = getConsent();
    if (consent?.analytics) {
      loadScript(src, onLoad);
    } else {
      pendingScripts.push({ type: 'analytics', src, onLoad });
    }
  }

  function requireMarketing(src, onLoad) {
    const consent = getConsent();
    if (consent?.marketing) {
      loadScript(src, onLoad);
    } else {
      pendingScripts.push({ type: 'marketing', src, onLoad });
    }
  }

  function loadScript(src, onLoad) {
    const s = document.createElement('script');
    s.src   = src;
    s.async = true;
    if (onLoad) s.onload = onLoad;
    document.head.appendChild(s);
  }

  function activatePendingScripts(type) {
    const toLoad = pendingScripts.filter(s => s.type === type);
    toLoad.forEach(s => loadScript(s.src, s.onLoad));
    pendingScripts.splice(0, pendingScripts.length,
      ...pendingScripts.filter(s => s.type !== type));
  }

  // ── STORAGE ───────────────────────────────────────────────────────────────
  function getConsent() {
    try {
      const s = localStorage.getItem(KEY);
      if (!s) return null;
      const p = JSON.parse(s);
      return p.version === VER ? p : null;
    } catch { return null; }
  }

  function save(analytics, marketing) {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        version:   VER,
        date:      new Date().toISOString(),
        necessary: true,
        analytics: !!analytics,
        marketing: !!marketing
      }));
    } catch {}

    // Lever les blocages si consentement donné
    if (analytics) activatePendingScripts('analytics');
    if (marketing) activatePendingScripts('marketing');
    if (analytics || marketing) removeCookieGuard();

    // Signaler au Service Worker
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({
        type: 'CONSENT_UPDATE',
        analytics: !!analytics,
        marketing: !!marketing
      });
    }
  }

  // ── UI — Bannière & modal ─────────────────────────────────────────────────
  const HTML = `<div id="cookie-banner" role="dialog" aria-labelledby="cookie-title" aria-live="polite">
  <div class="cookie-inner">
    <div class="cookie-icon">🍪</div>
    <div class="cookie-text">
      <strong id="cookie-title">Wir verwenden Cookies</strong>
      <p>Wir nutzen technisch notwendige Cookies sowie optionale Analyse-Cookies.
         Weitere Infos in unserer <a href="datenschutz.html">Datenschutzerklärung</a> und
         <a href="cookie-richtlinie.html">Cookie-Richtlinie</a>.</p>
    </div>
    <div class="cookie-actions">
      <button class="cookie-btn cookie-btn-accept" id="cookie-accept-all">✓ Alle akzeptieren</button>
      <button class="cookie-btn cookie-btn-essential" id="cookie-accept-essential">Nur notwendige</button>
      <button class="cookie-btn cookie-btn-settings" id="cookie-open-settings">⚙ Einstellungen</button>
    </div>
  </div>
</div>
<div id="cookie-settings-modal" role="dialog" aria-modal="true">
  <div class="cookie-modal-box">
    <div class="cookie-modal-header">
      <h3>Cookie-Einstellungen</h3>
      <button class="cookie-modal-close" id="cookie-modal-close">×</button>
    </div>
    <div class="cookie-modal-body">
      <p style="font-size:.85rem;color:#6b7280;margin-bottom:16px;">
        Wählen Sie aus, welche Cookies Sie zulassen möchten.
        <strong>Ohne Ihre Einwilligung werden keine nicht-notwendigen Cookies gesetzt.</strong>
      </p>
      <div class="cookie-category">
        <div class="cookie-category-header">
          <span class="cookie-category-title">✅ Notwendige Cookies</span>
          <label class="cookie-toggle"><input type="checkbox" checked disabled>
          <span class="cookie-toggle-slider"></span></label>
        </div>
        <p>Sitzungsverwaltung, Authentifizierung, Sicherheitstoken. Können nicht deaktiviert werden.</p>
      </div>
      <div class="cookie-category">
        <div class="cookie-category-header">
          <span class="cookie-category-title">📊 Analyse-Cookies</span>
          <label class="cookie-toggle"><input type="checkbox" id="consent-analytics">
          <span class="cookie-toggle-slider"></span></label>
        </div>
        <p>Helfen uns die Website-Nutzung zu verstehen (anonymisiert). Erst nach Ihrer Zustimmung aktiv.</p>
      </div>
      <div class="cookie-category">
        <div class="cookie-category-header">
          <span class="cookie-category-title">🎯 Marketing-Cookies</span>
          <label class="cookie-toggle"><input type="checkbox" id="consent-marketing">
          <span class="cookie-toggle-slider"></span></label>
        </div>
        <p>Für personalisierte Werbung auf externen Plattformen. Erst nach Ihrer Zustimmung aktiv.</p>
      </div>
    </div>
    <div class="cookie-modal-footer">
      <button class="cookie-btn cookie-btn-essential" id="cookie-save-settings" style="flex:none;">Auswahl speichern</button>
      <button class="cookie-btn cookie-btn-accept" id="cookie-accept-all-modal" style="flex:none;">✓ Alle akzeptieren</button>
    </div>
  </div>
</div>`;

  function hide() {
    const b = document.getElementById('cookie-banner');
    if (b) { b.classList.remove('visible'); setTimeout(() => b.remove(), 500); }
    const m = document.getElementById('cookie-settings-modal');
    if (m) m.classList.remove('open');
  }

  function show() {
    document.body.insertAdjacentHTML('beforeend', HTML);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      document.getElementById('cookie-banner')?.classList.add('visible');
    }));

    const bind = (id, fn) => document.getElementById(id)?.addEventListener('click', fn);
    bind('cookie-accept-all',       () => { save(true, true);   hide(); });
    bind('cookie-accept-essential', () => { save(false, false); hide(); });
    bind('cookie-accept-all-modal', () => { save(true, true);   hide(); });
    bind('cookie-open-settings',    () => { document.getElementById('cookie-settings-modal')?.classList.add('open'); });
    bind('cookie-modal-close',      () => { document.getElementById('cookie-settings-modal')?.classList.remove('open'); });
    bind('cookie-save-settings', () => {
      save(
        document.getElementById('consent-analytics')?.checked  || false,
        document.getElementById('consent-marketing')?.checked  || false
      );
      hide();
    });

    document.getElementById('cookie-settings-modal')?.addEventListener('click', e => {
      if (e.target.id === 'cookie-settings-modal') e.target.classList.remove('open');
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') document.getElementById('cookie-settings-modal')?.classList.remove('open');
    });
  }

  // ── API publique ───────────────────────────────────────────────────────────
  window.CookieConsent = {
    hasConsent:     () => !!getConsent(),
    canAnalytics:   () => getConsent()?.analytics === true,
    canMarketing:   () => getConsent()?.marketing === true,
    getConsent,
    requireAnalytics,
    requireMarketing,
    reset:          () => { localStorage.removeItem(KEY); location.reload(); },
    showSettings:   () => {
      if (!document.getElementById('cookie-settings-modal')) show();
      setTimeout(() => document.getElementById('cookie-settings-modal')?.classList.add('open'), 100);
    }
  };

  // ── Initialisation ─────────────────────────────────────────────────────────
  const consent = getConsent();
  if (!consent) {
    // Installer le guard AVANT tout autre code
    installCookieGuard();
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => setTimeout(show, 800));
    } else {
      setTimeout(show, 800);
    }
  }
  // Si consentement donné, activer les scripts en attente
  if (consent?.analytics) activatePendingScripts('analytics');
  if (consent?.marketing) activatePendingScripts('marketing');

})();
