/* ==========================================================================
   FirulappWeb - Flujos Guest en Subpáginas Dedicadas (FEAT-086 / FIX-124)
   - comprar.html  : Checkout Pick-up como Invitado
   - reservar.html : Reservación de Cita como Invitado (Stepper 3 pasos)
   - mi-reserva.html: Seguimiento por Enlace Mágico
   ========================================================================== */
(function () {
  'use strict';

  const STORAGE_PRODUCT_KEY = 'firulapp_guest_product_v1';
  const STORAGE_BRANCH_KEY = 'firulapp_guest_branch_v1';

  let cachedApiBase = null;
  let recaptchaConfig = { enabled: false, siteKey: null };
  let recaptchaScriptPromise = null;
  let activeRecaptchaWidgetId = null;

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(msg) {
    const el = document.getElementById('firulappToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._hideTimer);
    el._hideTimer = setTimeout(() => el.classList.remove('show'), 3600);
  }

  async function getApiBase() {
    if (cachedApiBase) return cachedApiBase;
    if (window.FirulappRemoteConfig && typeof window.FirulappRemoteConfig.resolveApiBase === 'function') {
      cachedApiBase = await window.FirulappRemoteConfig.resolveApiBase();
      return cachedApiBase;
    }
    if (window.FirulappConfig && typeof window.FirulappConfig.getApiBase === 'function') {
      cachedApiBase = await window.FirulappConfig.getApiBase();
      return cachedApiBase;
    }
    const h = window.location.hostname;
    cachedApiBase = (h === 'localhost' || h === '127.0.0.1')
      ? 'http://localhost:5165/api'
      : 'https://vinicio973-001-site5.ftempurl.com/api';
    return cachedApiBase;
  }

  async function loadRecaptchaConfig() {
    try {
      const api = await getApiBase();
      const resp = await fetch(`${api}/Public/contacto/config`);
      if (!resp.ok) return;
      const json = await resp.json();
      if (json?.code === 1 && json?.data) {
        recaptchaConfig = {
          enabled: !!json.data.recaptchaEnabled,
          siteKey: json.data.recaptchaSiteKey || null
        };
      }
    } catch (_) {
      // Fallback silencioso
    }
  }

  function bindDigitsOnlyInput(id, maxLen) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', () => {
      const clean = el.value.replace(/\D/g, '').slice(0, maxLen);
      if (el.value !== clean) {
        el.value = clean;
      }
    });
  }

  function ensureRecaptchaScript() {
    if (window.grecaptcha && typeof window.grecaptcha.render === 'function') {
      return Promise.resolve();
    }
    if (recaptchaScriptPromise) return recaptchaScriptPromise;
    recaptchaScriptPromise = new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = 'https://www.google.com/recaptcha/api.js?render=explicit';
      s.async = true;
      s.defer = true;
      s.onload = () => {
        if (window.grecaptcha && window.grecaptcha.ready) {
          window.grecaptcha.ready(resolve);
        } else {
          resolve();
        }
      };
      s.onerror = () => resolve();
      document.head.appendChild(s);
    });
    return recaptchaScriptPromise;
  }

  async function renderRecaptchaInto(containerId) {
    activeRecaptchaWidgetId = null;
    const container = document.getElementById(containerId);
    if (!container) return;
    if (!recaptchaConfig.enabled || !recaptchaConfig.siteKey) {
      container.innerHTML = '';
      container.classList.add('hidden');
      return;
    }
    container.classList.remove('hidden');
    container.innerHTML = '';
    await ensureRecaptchaScript();
    if (window.grecaptcha && typeof window.grecaptcha.render === 'function') {
      activeRecaptchaWidgetId = window.grecaptcha.render(container, {
        sitekey: recaptchaConfig.siteKey
      });
    }
  }

  function getRecaptchaToken() {
    if (!recaptchaConfig.enabled || activeRecaptchaWidgetId === null) return null;
    if (!window.grecaptcha || typeof window.grecaptcha.getResponse !== 'function') return null;
    return window.grecaptcha.getResponse(activeRecaptchaWidgetId) || null;
  }

  function resetRecaptcha() {
    if (!recaptchaConfig.enabled || activeRecaptchaWidgetId === null) return;
    if (window.grecaptcha && typeof window.grecaptcha.reset === 'function') {
      window.grecaptcha.reset(activeRecaptchaWidgetId);
    }
  }

  function drawQrOnCanvas(canvas, text, sizePx, fgColor = '#2C003E') {
    if (!canvas || !text || typeof window.qrcode !== 'function') return false;
    try {
      const qr = window.qrcode(0, 'M');
      qr.addData(String(text));
      qr.make();
      const count = qr.getModuleCount();
      const quietModules = 2;
      const totalModules = count + quietModules * 2;
      const ctx = canvas.getContext('2d');
      canvas.width = sizePx;
      canvas.height = sizePx;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, sizePx, sizePx);
      const cell = sizePx / totalModules;
      ctx.fillStyle = fgColor;
      for (let r = 0; r < count; r += 1) {
        for (let c = 0; c < count; c += 1) {
          if (qr.isDark(r, c)) {
            const x = Math.floor((c + quietModules) * cell);
            const y = Math.floor((r + quietModules) * cell);
            const w = Math.ceil((c + quietModules + 1) * cell) - x;
            const h = Math.ceil((r + quietModules + 1) * cell) - y;
            ctx.fillRect(x, y, w, h);
          }
        }
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  function downloadPickupQrPng({ codigoPickup, sucursal, total }) {
    if (!codigoPickup || typeof window.qrcode !== 'function') return;
    const width = 680;
    const height = 840;
    const ticketCanvas = document.createElement('canvas');
    ticketCanvas.width = width;
    ticketCanvas.height = height;
    const ctx = ticketCanvas.getContext('2d');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);

    const grad = ctx.createLinearGradient(0, 0, width, 130);
    grad.addColorStop(0, '#7713B5');
    grad.addColorStop(1, '#FB3E63');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, 130);

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
    ctx.fillText('Firulapp • Click & Collect', width / 2, 62);
    ctx.font = '20px system-ui, -apple-system, sans-serif';
    ctx.fillText('Presenta este código QR al retirar tu pedido', width / 2, 100);

    const qrCanvas = document.createElement('canvas');
    drawQrOnCanvas(qrCanvas, codigoPickup, 440, '#2C003E');
    ctx.drawImage(qrCanvas, (width - 440) / 2, 175);

    ctx.fillStyle = '#7713B5';
    ctx.font = 'bold 42px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(codigoPickup, width / 2, 675);

    ctx.fillStyle = '#2C003E';
    ctx.font = '600 22px system-ui, -apple-system, sans-serif';
    if (sucursal) {
      ctx.fillText(sucursal.slice(0, 42), width / 2, 730);
    }
    if (total != null && total !== '') {
      ctx.fillStyle = '#009E89';
      ctx.font = 'bold 24px system-ui, -apple-system, sans-serif';
      ctx.fillText(`Total: Q${Number(total).toFixed(2)}`, width / 2, 772);
    }

    const link = document.createElement('a');
    link.download = `firulapp-pickup-${codigoPickup.replace(/[^a-zA-Z0-9_-]/g, '')}.png`;
    link.href = ticketCanvas.toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    link.remove();
    showToast('Código QR descargado.');
  }

  function hydratePickupQrSlots(rootEl) {
    if (!rootEl) return;
    rootEl.querySelectorAll('.guest-qr-slot[data-qr-code]').forEach((slot) => {
      const code = slot.getAttribute('data-qr-code') || '';
      const sucursal = slot.getAttribute('data-qr-sucursal') || '';
      const total = slot.getAttribute('data-qr-total') || '';
      if (!code || typeof window.qrcode !== 'function') return;

      slot.innerHTML = `
        <div class="guest-qr-box">
          <div class="guest-qr-canvas-wrap">
            <canvas aria-label="Código QR de retiro ${escapeHtml(code)}"></canvas>
          </div>
          <div class="guest-qr-code-text">${escapeHtml(code)}</div>
          <p class="guest-qr-hint">Presenta este QR o el código en sucursal para retirar tu pedido.</p>
          <button type="button" class="btn btn-primary guest-qr-download-btn">⬇️ Descargar QR (.png)</button>
        </div>
      `;
      const canvas = slot.querySelector('canvas');
      drawQrOnCanvas(canvas, code, 376);
      slot.querySelector('.guest-qr-download-btn')?.addEventListener('click', () => {
        downloadPickupQrPng({ codigoPickup: code, sucursal, total });
      });
    });
  }

  function buildSuccessCardHtml({ badge, title, subtitle, rows, trackingUrl, magicToken, checkoutUrl, backUrl, backLabel, qrCode, qrSucursal, qrTotal }) {
    const rowsHtml = rows
      .map((r) => `<div class="guest-summary-row"><span>${escapeHtml(r.label)}</span><strong>${escapeHtml(r.value)}</strong></div>`)
      .join('');
    const qrSlotHtml = qrCode
      ? `<div class="guest-qr-slot" data-qr-code="${escapeHtml(qrCode)}" data-qr-sucursal="${escapeHtml(qrSucursal || '')}" data-qr-total="${escapeHtml(qrTotal != null ? String(qrTotal) : '')}"></div>`
      : '';
    const checkoutBtn = checkoutUrl
      ? `<a href="${escapeHtml(checkoutUrl)}" class="btn btn-primary guest-btn-full">💳 Completar pago en Recurrente →</a>`
      : '';
    const backBtn = backUrl
      ? `<a href="${escapeHtml(backUrl)}" class="btn btn-glass-purple guest-btn-full">${escapeHtml(backLabel || 'Volver')}</a>`
      : '';

    return `
      <article class="guest-tracking-card guest-success-page-card">
        <div class="guest-tracking-head">
          <span class="guest-pill-badge">${escapeHtml(badge)}</span>
          <span class="dir-badge">Enlace Mágico Listo</span>
        </div>
        <div class="guest-success-banner">
          <div class="guest-success-icon">🎉</div>
          <h2>${escapeHtml(title)}</h2>
          <p class="guest-muted">${escapeHtml(subtitle)}</p>
        </div>
        ${qrSlotHtml}
        <div class="guest-summary-card">${rowsHtml}</div>
        <div class="guest-actions-stack">
          ${checkoutBtn}
          <a href="${escapeHtml(trackingUrl)}" class="btn btn-teal guest-btn-full">🔗 Ver seguimiento en vivo</a>
          ${backBtn}
        </div>
        <div class="guest-app-upsell">
          <strong>🐾 ¿Quieres ver a tu mascota en vivo?</strong>
          <p>Descarga la app <b>Firulapp</b> e inicia sesión con el <b>mismo correo electrónico</b> para desbloquear streaming LiveKit, expediente clínico, firulAIs y tu animación estilo Ghibli con IA.</p>
        </div>
        <p class="guest-token-note">Código de enlace mágico: <code>${escapeHtml((magicToken || '').slice(0, 12))}…</code></p>
      </article>
    `;
  }

  async function requestGuestOtp({ correo, nombre, recaptchaToken, website, statusEl, btnEl }) {
    if (!correo || !correo.includes('@')) {
      statusEl.textContent = 'Ingresa un correo electrónico válido primero.';
      statusEl.className = 'guest-inline-msg error';
      return false;
    }
    if (recaptchaConfig.enabled && !recaptchaToken) {
      statusEl.textContent = 'Marca la casilla "No soy un robot" antes de solicitar el código.';
      statusEl.className = 'guest-inline-msg error';
      return false;
    }
    btnEl.disabled = true;
    const origText = btnEl.textContent;
    btnEl.textContent = 'Enviando...';
    statusEl.textContent = '';

    try {
      const api = await getApiBase();
      const resp = await fetch(`${api}/Public/guest/otp-solicitar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ correo, nombre, recaptchaToken, website })
      });
      const json = await resp.json();
      resetRecaptcha();
      if (!resp.ok || json?.code !== 1) {
        statusEl.textContent = json?.message || 'No se pudo enviar el código.';
        statusEl.className = 'guest-inline-msg error';
        return false;
      }
      statusEl.textContent = recaptchaConfig.enabled
        ? '✅ Código enviado a tu correo. Vuelve a marcar "No soy un robot" para confirmar.'
        : '✅ Código enviado a tu correo (revisa bandeja o spam).';
      statusEl.className = 'guest-inline-msg ok';
      return true;
    } catch (_) {
      resetRecaptcha();
      statusEl.textContent = 'Error de conexión al enviar el código.';
      statusEl.className = 'guest-inline-msg error';
      return false;
    } finally {
      btnEl.disabled = false;
      btnEl.textContent = origText;
    }
  }

  /* ========================================================================
     NAVEGACIÓN HACIA SUBPÁGINAS DEDICADAS (FIX-124)
     ======================================================================== */
  function slugifySeo(text, maxLength = 80) {
    if (!text) return 'producto';
    const normalized = String(text)
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    if (!normalized) return 'producto';
    return normalized.slice(0, maxLength).replace(/-+$/g, '') || 'producto';
  }

  function buildProductUrl(product, options) {
    const prodId = (product && (product.productoPublicId || product.productoSucursalPublicId)) || '';
    const sucursalId = (product && (product.sucursalPublicId || product.sucursalId)) || '';
    const from = (options && options.from) || (window.location.pathname.includes('explorar') ? 'explorar' : 'tienda');
    const isLocalStatic = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

    if (isLocalStatic || !prodId) {
      const qs = new URLSearchParams();
      if (sucursalId) qs.set('sucursal', sucursalId);
      if (prodId) qs.set('producto', prodId);
      if (from) qs.set('from', from);
      return `/producto.html?${qs.toString()}`;
    }

    const empresa = product.nombreEmpresa || '';
    const slug = slugifySeo(empresa ? `${product.nombre || ''} ${empresa}` : (product.nombre || 'producto'));
    const qs = new URLSearchParams();
    if (from === 'explorar') qs.set('from', 'explorar');
    if (sucursalId && from === 'explorar') qs.set('sucursal', sucursalId);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return `/p/${slug}--${encodeURIComponent(prodId)}${suffix}`;
  }

  function openProductDetail(product, options) {
    if (!product) {
      showToast('Selecciona un producto primero.');
      return;
    }
    try {
      sessionStorage.setItem(STORAGE_PRODUCT_KEY, JSON.stringify(product));
    } catch (_) {
      // Continuar mediante ruta SEO / query params
    }
    window.location.href = buildProductUrl(product, options);
  }

  function openPickupCheckout(product, options) {
    if (!product) {
      showToast('Selecciona un producto primero.');
      return;
    }
    try {
      sessionStorage.setItem(STORAGE_PRODUCT_KEY, JSON.stringify(product));
    } catch (_) {
      // Continuar mediante query params
    }
    const sucursalId = product.sucursalPublicId || product.sucursalId || '';
    const prodId = product.productoPublicId || product.productoSucursalPublicId || '';
    const from = (options && options.from) || (window.location.pathname.includes('explorar') ? 'explorar' : 'tienda');
    const qs = new URLSearchParams();
    if (sucursalId) qs.set('sucursal', sucursalId);
    if (prodId) qs.set('producto', prodId);
    if (options && options.varianteId) qs.set('variante', options.varianteId);
    if (options && options.cantidad && Number(options.cantidad) > 1) qs.set('cantidad', String(options.cantidad));
    if (from) qs.set('from', from);
    window.location.href = `/comprar.html?${qs.toString()}`;
  }

  function openBookingModal(branch) {
    if (!branch || !branch.publicId) {
      showToast('Selecciona una sucursal primero.');
      return;
    }
    try {
      sessionStorage.setItem(STORAGE_BRANCH_KEY, JSON.stringify(branch));
    } catch (_) {
      // Continuar mediante query params
    }
    window.location.href = `reservar.html?sucursal=${encodeURIComponent(branch.publicId)}`;
  }

  /* ========================================================================
     1. SUBPÁGINA COMPRAR.HTML — COMPRA PICK-UP COMO GUEST
     ======================================================================== */
  async function resolveCheckoutProduct(params) {
    const sucursalParam = params.get('sucursal') || '';
    const productoParam = params.get('producto') || '';

    try {
      const raw = sessionStorage.getItem(STORAGE_PRODUCT_KEY);
      if (raw) {
        const cached = JSON.parse(raw);
        const cachedSuc = cached.sucursalPublicId || cached.sucursalId || '';
        const cachedProd = cached.productoPublicId || cached.productoSucursalPublicId || '';
        if ((!sucursalParam || cachedSuc === sucursalParam) && (!productoParam || cachedProd === productoParam)) {
          return cached;
        }
      }
    } catch (_) {
      // Continuar con consulta al API
    }

    if (!sucursalParam || !productoParam) return null;

    try {
      const api = await getApiBase();
      const [storeResp, dirResp] = await Promise.all([
        fetch(`${api}/Public/directorio/${encodeURIComponent(sucursalParam)}/tienda`),
        fetch(`${api}/Public/directorio`).catch(() => null)
      ]);
      if (!storeResp.ok) return null;
      const storeJson = await storeResp.json();
      const items = Array.isArray(storeJson?.data) ? storeJson.data : [];
      const found = items.find((p) => (p.productoPublicId || p.productoSucursalPublicId) === productoParam);
      if (!found) return null;

      let branchInfo = null;
      if (dirResp && dirResp.ok) {
        const dirJson = await dirResp.json();
        const branches = Array.isArray(dirJson?.data) ? dirJson.data : [];
        branchInfo = branches.find((b) => b.publicId === sucursalParam) || null;
      }

      return {
        ...found,
        sucursalPublicId: sucursalParam,
        nombreSucursal: found.nombreSucursal || branchInfo?.nombre || 'Sucursal Firulapp',
        nombreEmpresa: found.nombreEmpresa || branchInfo?.nombreEmpresa || 'Veterinaria Afiliada'
      };
    } catch (_) {
      return null;
    }
  }

  async function initCheckoutPage() {
    const root = document.getElementById('guestCheckoutPageRoot');
    if (!root) return;

    const params = new URLSearchParams(window.location.search);
    const from = params.get('from') || 'tienda';
    const sucursalParam = params.get('sucursal') || '';
    const backHref = from === 'explorar' && sucursalParam
      ? `explorar.html?sucursal=${encodeURIComponent(sucursalParam)}`
      : (from === 'explorar' ? 'explorar.html' : 'tienda.html');

    const backBtn = document.getElementById('guestBuyBackBtn');
    if (backBtn) {
      backBtn.href = backHref;
      backBtn.textContent = from === 'explorar' ? '← Volver al mapa' : '← Volver a la tienda';
    }

    const [product] = await Promise.all([
      resolveCheckoutProduct(params),
      loadRecaptchaConfig()
    ]);

    if (!product) {
      root.innerHTML = `
        <div class="guest-empty-card">
          <h2>Selecciona un producto para continuar</h2>
          <p class="guest-muted">No encontramos un producto activo en esta sesión. Explora el catálogo en vivo para elegir el artículo que deseas comprar o apartar.</p>
          <a href="tienda.html" class="btn btn-primary">🛍️ Ir a Tienda Global →</a>
        </div>
      `;
      return;
    }

    const variantes = Array.isArray(product.variantes) ? product.variantes : [];
    const hasVariants = !!product.tieneVariantes && variantes.length > 0;
    const preVarId = params.get('variante') || '';
    const preQty = Math.max(1, Math.min(20, Number(params.get('cantidad') || 1) || 1));
    let selectedVariant = hasVariants
      ? (variantes.find((v) => v.variantePublicId === preVarId && v.existencia > 0) || variantes.find((v) => v.existencia > 0) || variantes[0])
      : null;
    let qty = preQty;
    let paymentMethod = 'RecurrenteCheckout';

    const variantHtml = hasVariants
      ? `
        <div class="guest-field">
          <label>Elige presentación / talla / color</label>
          <div class="guest-variant-chips" id="guestVariantChips">
            ${variantes.map((v, i) => `
              <button type="button" class="guest-var-chip ${selectedVariant === v ? 'active' : ''}" data-var-idx="${i}" ${v.existencia <= 0 ? 'disabled' : ''}>
                ${v.colorHex ? `<span class="guest-color-dot" style="background:${escapeHtml(v.colorHex)}"></span>` : ''}
                <span>${escapeHtml(v.nombreVariante)}</span>
                <b>Q${Number(v.precio || 0).toFixed(2)}</b>
              </button>
            `).join('')}
          </div>
        </div>
      `
      : '';

    root.innerHTML = `
      <div class="guest-page-grid">
        <div class="guest-page-card">
          <div class="guest-product-mini">
            <div class="guest-product-thumb">
              ${product.imagenUrl ? `<img src="${escapeHtml(product.imagenUrl)}" alt="${escapeHtml(product.nombre)}" />` : '<span>🐾</span>'}
            </div>
            <div class="guest-product-meta">
              <strong>${escapeHtml(product.nombre)}</strong>
              <small>🏢 ${escapeHtml(product.nombreEmpresa || 'Veterinaria Afiliada')} — ${escapeHtml(product.nombreSucursal || '')}</small>
              <div class="guest-qty-row">
                <strong class="guest-price-live" id="guestLivePrice">Q0.00</strong>
                <div class="guest-qty-ctrl">
                  <button type="button" id="guestQtyMinus" aria-label="Disminuir cantidad">−</button>
                  <span id="guestQtyVal">1</span>
                  <button type="button" id="guestQtyPlus" aria-label="Aumentar cantidad">+</button>
                </div>
              </div>
            </div>
          </div>

          ${variantHtml}

          <div class="guest-field">
            <label>Modalidad de pago</label>
            <div class="guest-method-grid">
              <button type="button" class="guest-method-card active" data-method="RecurrenteCheckout">
                <strong>💳 Pagar en línea</strong>
                <span>Tarjeta / Recurrente • Confirmación inmediata</span>
              </button>
              <button type="button" class="guest-method-card" data-method="PagoEnTienda">
                <strong>🏪 Pagar al recoger</strong>
                <span>Apartado 4 horas • Requiere código por correo</span>
              </button>
            </div>
          </div>

          <form id="guestPickupForm" class="guest-form" novalidate>
            <input type="text" name="website" id="guestPickupWebsite" class="guest-hp" tabindex="-1" autocomplete="off" />
            <div class="guest-form-grid">
              <div class="guest-field">
                <label for="gpNombre">Nombre completo *</label>
                <input type="text" id="gpNombre" required maxlength="150" placeholder="Ej. María López" />
              </div>
              <div class="guest-field">
                <label for="gpTelefono">Teléfono / WhatsApp *</label>
                <input type="tel" id="gpTelefono" required maxlength="15" inputmode="numeric" pattern="[0-9]{7,15}" placeholder="Ej. 55551234" />
              </div>
            </div>
            <div class="guest-form-grid">
              <div class="guest-field">
                <label for="gpCorreo">Correo electrónico *</label>
                <input type="email" id="gpCorreo" required maxlength="180" placeholder="tu@correo.com" />
              </div>
              <div class="guest-field">
                <label for="gpNit">NIT para factura FEL (opcional)</label>
                <input type="text" id="gpNit" maxlength="20" placeholder="CF por defecto" />
              </div>
            </div>

            <div class="guest-otp-box hidden" id="gpOtpBox">
              <div class="guest-otp-head">
                <span>🔐 Verificación de apartado por correo</span>
                <button type="button" class="btn btn-glass-purple guest-otp-btn" id="gpSendOtpBtn">Enviar código</button>
              </div>
              <input type="text" id="gpOtpInput" maxlength="6" inputmode="numeric" pattern="[0-9]{6}" placeholder="Código de 6 dígitos" />
              <div class="guest-inline-msg" id="gpOtpStatus"></div>
            </div>

            <div class="recaptcha-box hidden" id="gpRecaptchaContainer"></div>
            <div class="guest-inline-msg" id="gpFormStatus"></div>

            <button type="submit" class="btn btn-primary guest-btn-full" id="gpSubmitBtn">💳 Ir a pagar en línea</button>
          </form>
        </div>

        <aside class="guest-summary-aside">
          <div class="guest-page-card">
            <span class="guest-pill-badge">Resumen del pedido</span>
            <h3>Detalle Click &amp; Collect</h3>
            <div class="guest-summary-card">
              <div class="guest-summary-row"><span>Producto</span><strong>${escapeHtml(product.nombre)}</strong></div>
              <div class="guest-summary-row"><span>Vendedor</span><strong>${escapeHtml(product.nombreEmpresa || 'Veterinaria Afiliada')}</strong></div>
              <div class="guest-summary-row"><span>Sucursal</span><strong>${escapeHtml(product.nombreSucursal || 'Sucursal')}</strong></div>
              <div class="guest-summary-row" id="gpSummaryVarRow" style="${hasVariants ? '' : 'display:none;'}">
                <span>Opción</span><strong id="gpSummaryVarVal">${escapeHtml(selectedVariant ? selectedVariant.nombreVariante : '')}</strong>
              </div>
              <div class="guest-summary-row"><span>Cantidad</span><strong id="gpSummaryQtyVal">1</strong></div>
              <div class="guest-summary-row"><span>Modalidad</span><strong id="gpSummaryMethodVal">Pago en línea (Recurrente)</strong></div>
              <div class="guest-summary-row guest-summary-total"><span>Total estimado</span><strong id="gpSummaryTotalVal">Q0.00</strong></div>
            </div>
            <div class="guest-app-upsell">
              <strong>🛍️ Retiro sin filas</strong>
              <p>Al confirmar recibirás tu <b>código de retiro</b> y enlace de seguimiento en tiempo real directamente en tu correo.</p>
            </div>
          </div>
        </aside>
      </div>
    `;

    await renderRecaptchaInto('gpRecaptchaContainer');
    bindDigitsOnlyInput('gpTelefono', 15);
    bindDigitsOnlyInput('gpOtpInput', 6);

    const updatePrice = () => {
      const unit = selectedVariant ? Number(selectedVariant.precio || 0) : Number(product.precio || 0);
      const totalStr = `Q${(unit * qty).toFixed(2)}`;
      const el = document.getElementById('guestLivePrice');
      if (el) el.textContent = totalStr;
      const qEl = document.getElementById('guestQtyVal');
      if (qEl) qEl.textContent = String(qty);
      const sqEl = document.getElementById('gpSummaryQtyVal');
      if (sqEl) sqEl.textContent = String(qty);
      const stEl = document.getElementById('gpSummaryTotalVal');
      if (stEl) stEl.textContent = totalStr;
      const svEl = document.getElementById('gpSummaryVarVal');
      if (svEl && selectedVariant) svEl.textContent = selectedVariant.nombreVariante;
    };
    updatePrice();

    document.querySelectorAll('#guestVariantChips .guest-var-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedVariant = variantes[Number(btn.dataset.varIdx)];
        document.querySelectorAll('#guestVariantChips .guest-var-chip').forEach((b) => b.classList.toggle('active', b === btn));
        const maxStock = selectedVariant ? Number(selectedVariant.existencia || 99) : 99;
        if (qty > maxStock) qty = Math.max(1, maxStock);
        updatePrice();
      });
    });

    document.getElementById('guestQtyMinus')?.addEventListener('click', () => {
      if (qty > 1) { qty--; updatePrice(); }
    });
    document.getElementById('guestQtyPlus')?.addEventListener('click', () => {
      const maxStock = selectedVariant ? Number(selectedVariant.existencia || 99) : 99;
      if (qty < maxStock) { qty++; updatePrice(); }
    });

    const otpBox = document.getElementById('gpOtpBox');
    const submitBtn = document.getElementById('gpSubmitBtn');
    const summaryMethodEl = document.getElementById('gpSummaryMethodVal');
    document.querySelectorAll('.guest-method-card').forEach((card) => {
      card.addEventListener('click', () => {
        paymentMethod = card.dataset.method;
        document.querySelectorAll('.guest-method-card').forEach((c) => c.classList.toggle('active', c === card));
        if (paymentMethod === 'PagoEnTienda') {
          otpBox?.classList.remove('hidden');
          if (submitBtn) submitBtn.textContent = '🏪 Apartar pedido en tienda';
          if (summaryMethodEl) summaryMethodEl.textContent = 'Pagar al recoger (4h)';
        } else {
          otpBox?.classList.add('hidden');
          if (submitBtn) submitBtn.textContent = '💳 Ir a pagar en línea';
          if (summaryMethodEl) summaryMethodEl.textContent = 'Pago en línea (Recurrente)';
        }
      });
    });

    document.getElementById('gpSendOtpBtn')?.addEventListener('click', async (e) => {
      await requestGuestOtp({
        correo: document.getElementById('gpCorreo')?.value.trim(),
        nombre: document.getElementById('gpNombre')?.value.trim(),
        recaptchaToken: getRecaptchaToken(),
        website: document.getElementById('guestPickupWebsite')?.value,
        statusEl: document.getElementById('gpOtpStatus'),
        btnEl: e.currentTarget
      });
    });

    document.getElementById('guestPickupForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const statusEl = document.getElementById('gpFormStatus');
      const nombre = document.getElementById('gpNombre')?.value.trim();
      const telefono = document.getElementById('gpTelefono')?.value.trim();
      const correo = document.getElementById('gpCorreo')?.value.trim();
      const rawNit = (document.getElementById('gpNit')?.value || '').trim().toUpperCase();
      const nit = (!rawNit || rawNit === 'C/F' || rawNit === 'C.F.') ? 'CF' : rawNit;
      const otpCodigo = document.getElementById('gpOtpInput')?.value.trim();
      const website = document.getElementById('guestPickupWebsite')?.value;
      const qtyVal = Math.max(1, parseInt(document.getElementById('gpQty')?.value || '1', 10));
      const estTotal = Number(product?.precio || 0) * qtyVal;

      if (nit !== 'CF' && !/^[A-Z0-9\-]{5,20}$/.test(nit)) {
        statusEl.textContent = 'Ingresa un NIT válido (ej. 1234567-8) o CF.';
        statusEl.className = 'guest-inline-msg error';
        return;
      }
      if (estTotal > 2500 && nit === 'CF') {
        statusEl.textContent = 'Por normativa SAT, compras mayores a Q2,500.00 requieren un NIT válido (no CF).';
        statusEl.className = 'guest-inline-msg error';
        return;
      }

      if (!nombre || !telefono || !correo) {
        statusEl.textContent = 'Completa nombre, teléfono y correo.';
        statusEl.className = 'guest-inline-msg error';
        return;
      }
      if (paymentMethod === 'PagoEnTienda' && !otpCodigo) {
        statusEl.textContent = 'Solicita e ingresa el código de 6 dígitos enviado a tu correo.';
        statusEl.className = 'guest-inline-msg error';
        return;
      }
      const recaptchaToken = getRecaptchaToken();
      if (recaptchaConfig.enabled && !recaptchaToken) {
        statusEl.textContent = 'Marca la casilla "No soy un robot" para continuar.';
        statusEl.className = 'guest-inline-msg error';
        return;
      }

      const otpStatusEl = document.getElementById('gpOtpStatus');
      if (otpStatusEl) { otpStatusEl.textContent = ''; otpStatusEl.className = 'guest-inline-msg'; }
      submitBtn.disabled = true;
      const origLabel = submitBtn.textContent;
      submitBtn.textContent = 'Procesando pedido...';
      statusEl.textContent = '';

      try {
        const api = await getApiBase();
        const sucursalId = product.sucursalPublicId || product.sucursalId;
        const prodId = product.productoPublicId || product.productoSucursalPublicId;
        const trackingBase = `${window.location.origin}/mi-reserva.html`;

        const resp = await fetch(`${api}/Public/tienda/guest-orden`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sucursalPublicId: sucursalId,
            nombre,
            correo,
            telefono,
            nit,
            metodoPago: paymentMethod,
            items: [{
              productoSucursalPublicId: prodId,
              cantidad: qty,
              productoVariantePublicId: selectedVariant ? selectedVariant.variantePublicId : null
            }],
            otpCodigo: paymentMethod === 'PagoEnTienda' ? otpCodigo : null,
            recaptchaToken,
            website,
            successUrl: trackingBase,
            cancelUrl: trackingBase
          })
        });

        const json = await resp.json();
        if (!resp.ok || json?.code !== 1 || !json?.data) {
          resetRecaptcha();
          statusEl.textContent = json?.message || 'No se pudo procesar tu pedido.';
          statusEl.className = 'guest-inline-msg error';
          submitBtn.disabled = false;
          submitBtn.textContent = origLabel;
          return;
        }

        const d = json.data;
        const localTracking = `mi-reserva.html?token=${encodeURIComponent(d.magicToken)}`;
        root.innerHTML = buildSuccessCardHtml({
          badge: 'Pedido Pick-up Confirmado',
          title: `Código ${d.codigoPickup}`,
          subtitle: paymentMethod === 'RecurrenteCheckout'
            ? 'Tu pedido está listo para completar el pago seguro en Recurrente.'
            : 'Tu producto quedó apartado por 4 horas. Presenta este código en sucursal.',
          rows: [
            { label: 'Código de retiro', value: d.codigoPickup },
            { label: 'Sucursal', value: product.nombreSucursal || 'Sucursal Firulapp' },
            { label: 'Total', value: `Q${Number(d.totalCobrar || 0).toFixed(2)}` },
            { label: 'Estado', value: d.estado }
          ],
          trackingUrl: localTracking,
          magicToken: d.magicToken,
          checkoutUrl: d.checkoutUrl,
          qrCode: d.codigoPickup,
          qrSucursal: product.nombreSucursal || 'Sucursal Firulapp',
          qrTotal: d.totalCobrar,
          backUrl: backHref,
          backLabel: from === 'explorar' ? '← Seguir explorando el mapa' : '← Seguir comprando en Tienda'
        });
        hydratePickupQrSlots(root);
        root.scrollIntoView({ behavior: 'smooth', block: 'start' });
        showToast('¡Pedido Pick-up registrado!');
      } catch (_) {
        statusEl.textContent = 'Error de conexión. Inténtalo nuevamente.';
        statusEl.className = 'guest-inline-msg error';
        submitBtn.disabled = false;
        submitBtn.textContent = origLabel;
      }
    });
  }

  /* ========================================================================
     2. SUBPÁGINA RESERVAR.HTML — RESERVACIÓN DE CITA COMO GUEST (STEPPER 3 PASOS)
     ======================================================================== */
  async function resolveBookingBranch(params) {
    const sucursalParam = params.get('sucursal') || '';
    try {
      const raw = sessionStorage.getItem(STORAGE_BRANCH_KEY);
      if (raw) {
        const cached = JSON.parse(raw);
        if (cached && (!sucursalParam || cached.publicId === sucursalParam)) {
          return cached;
        }
      }
    } catch (_) {
      // Continuar con consulta al API
    }

    if (!sucursalParam) return null;

    try {
      const api = await getApiBase();
      const resp = await fetch(`${api}/Public/directorio`);
      if (!resp.ok) return null;
      const json = await resp.json();
      const branches = Array.isArray(json?.data) ? json.data : [];
      return branches.find((b) => b.publicId === sucursalParam) || null;
    } catch (_) {
      return null;
    }
  }

  async function initBookingPage() {
    const root = document.getElementById('guestBookingPageRoot');
    if (!root) return;

    const params = new URLSearchParams(window.location.search);
    const sucursalParam = params.get('sucursal') || '';
    const backHref = sucursalParam
      ? `explorar.html?sucursal=${encodeURIComponent(sucursalParam)}`
      : 'explorar.html';

    const backBtn = document.getElementById('guestBookBackBtn');
    if (backBtn) backBtn.href = backHref;

    const [branch] = await Promise.all([
      resolveBookingBranch(params),
      loadRecaptchaConfig()
    ]);

    if (!branch || !branch.publicId) {
      root.innerHTML = `
        <div class="guest-empty-card">
          <h2>Elige una veterinaria o sucursal para agendar</h2>
          <p class="guest-muted">Selecciona una clínica en el mapa interactivo para consultar sus servicios y horarios disponibles en tiempo real.</p>
          <a href="explorar.html" class="btn btn-primary">🗺️ Explorar Mapa de Clínicas →</a>
        </div>
      `;
      return;
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    const requiereAnticipo = !!branch.requiereAnticipoCitaGuest && Number(branch.montoAnticipoCitaGuest || 0) > 0;
    const montoAnticipo = Number(branch.montoAnticipoCitaGuest || 0);
    const confirmLabelDefault = requiereAnticipo
      ? `💳 Pagar anticipo Q${montoAnticipo.toFixed(2)} y reservar`
      : '✅ Confirmar cita';
    let servicios = [];
    let selectedServicios = new Set();
    let selectedSlot = null;

    const anticipoNoticeHtml = requiereAnticipo
      ? `
        <div class="guest-app-upsell" id="gbAnticipoNotice">
          <strong>💳 Anticipo de reservación: Q${montoAnticipo.toFixed(2)}</strong>
          <p>Esta sucursal solicita un anticipo en línea (Recurrente) para confirmar tu horario. El monto se <b>descuenta automáticamente</b> del total de tu cita.</p>
        </div>
      `
      : '';

    root.innerHTML = `
      <div class="guest-page-grid">
        <div class="guest-page-card">
          <div class="guest-stepper-bar">
            <span class="guest-step-pill active" data-step="1">1. Servicio y Hora</span>
            <span class="guest-step-pill" data-step="2">2. Tus Datos</span>
            <span class="guest-step-pill" data-step="3">3. Confirmar</span>
          </div>

          <div id="gbStep1" class="guest-step-panel active">
            ${anticipoNoticeHtml}
            <div class="guest-field">
              <label>Selecciona servicio(s)</label>
              <div class="guest-services-grid" id="gbServicesList">
                <span class="guest-muted">Cargando servicios...</span>
              </div>
            </div>
            <div class="guest-field">
              <label for="gbDate">Fecha de la cita</label>
              <input type="date" id="gbDate" min="${todayStr}" value="${todayStr}" />
            </div>
            <div class="guest-field">
              <label>Horarios disponibles</label>
              <div class="guest-slots-grid" id="gbSlotsGrid">
                <span class="guest-muted">Cargando horarios...</span>
              </div>
            </div>
            <div class="guest-inline-msg" id="gbStep1Msg"></div>
            <button type="button" class="btn btn-primary guest-btn-full" id="gbToStep2Btn">Continuar →</button>
          </div>

          <div id="gbStep2" class="guest-step-panel">
            <div class="guest-form-grid">
              <div class="guest-field">
                <label for="gbNombre">Tu nombre *</label>
                <input type="text" id="gbNombre" maxlength="150" placeholder="Ej. Laura Gómez" />
              </div>
              <div class="guest-field">
                <label for="gbTelefono">Teléfono / WhatsApp *</label>
                <input type="tel" id="gbTelefono" maxlength="15" inputmode="numeric" pattern="[0-9]{7,15}" placeholder="Ej. 55112233" />
              </div>
            </div>
            <div class="guest-form-grid">
              <div class="guest-field">
                <label for="gbCorreo">Correo electrónico *</label>
                <input type="email" id="gbCorreo" maxlength="180" placeholder="tu@correo.com" />
              </div>
              <div class="guest-field">
                <label for="gbMascota">Nombre de tu mascota *</label>
                <input type="text" id="gbMascota" maxlength="100" placeholder="Ej. Max" />
              </div>
            </div>
            <div class="guest-field">
              <label for="gbNit">NIT para factura FEL (opcional)</label>
              <input type="text" id="gbNit" maxlength="20" placeholder="CF por defecto (obligatorio > Q2,500)" />
            </div>
            <div class="guest-field">
              <label for="gbNotas">Motivo o notas adicionales (opcional)</label>
              <textarea id="gbNotas" rows="3" maxlength="400" placeholder="Ej. Vacuna anual / baño"></textarea>
            </div>
            <div class="guest-inline-msg" id="gbStep2Msg"></div>
            <div class="guest-nav-btns">
              <button type="button" class="btn btn-glass-purple" id="gbBack1Btn">← Atrás</button>
              <button type="button" class="btn btn-primary" id="gbToStep3Btn">Continuar →</button>
            </div>
          </div>

          <div id="gbStep3" class="guest-step-panel">
            <input type="text" id="gbWebsite" class="guest-hp" tabindex="-1" autocomplete="off" />
            <div class="guest-summary-card" id="gbReviewSummary"></div>
            <div class="recaptcha-box hidden" id="gbRecaptchaContainer"></div>
            <div class="guest-otp-box ${requiereAnticipo ? 'hidden' : ''}" id="gbOtpBox">
              <div class="guest-otp-head">
                <span>🔐 Confirma tu correo para evitar spam</span>
                <button type="button" class="btn btn-glass-purple guest-otp-btn" id="gbSendOtpBtn">Enviar código</button>
              </div>
              <input type="text" id="gbOtpInput" maxlength="6" inputmode="numeric" pattern="[0-9]{6}" placeholder="Código de 6 dígitos" />
              <div class="guest-inline-msg" id="gbOtpStatus"></div>
            </div>
            <div class="guest-inline-msg" id="gbStep3Msg"></div>
            <div class="guest-nav-btns">
              <button type="button" class="btn btn-glass-purple" id="gbBack2Btn">← Atrás</button>
              <button type="button" class="btn btn-primary" id="gbConfirmBtn">${confirmLabelDefault}</button>
            </div>
          </div>
        </div>

        <aside class="guest-summary-aside">
          <div class="guest-page-card">
            <span class="guest-pill-badge">Clínica seleccionada</span>
            <h3>${escapeHtml(branch.nombre || 'Sucursal')}</h3>
            ${branch.nombreEmpresa ? `<p class="guest-muted">🏢 ${escapeHtml(branch.nombreEmpresa)}</p>` : ''}
            ${branch.direccion ? `<p class="guest-muted">📍 ${escapeHtml(branch.direccion)}</p>` : ''}
            <div class="guest-summary-card">
              <div class="guest-summary-row"><span>Servicios</span><strong id="gbSideServices">Por elegir</strong></div>
              <div class="guest-summary-row"><span>Fecha</span><strong id="gbSideDate">${escapeHtml(todayStr)}</strong></div>
              <div class="guest-summary-row"><span>Horario</span><strong id="gbSideSlot">Por elegir</strong></div>
              ${requiereAnticipo ? `<div class="guest-summary-row"><span>Anticipo requerido</span><strong>Q${montoAnticipo.toFixed(2)}</strong></div>` : ''}
              <div class="guest-summary-row guest-summary-total"><span>Costo estimado</span><strong id="gbSideTotal">Q0.00</strong></div>
            </div>
            <div class="guest-app-upsell">
              <strong>🎥 Seguimiento en la app Firulapp</strong>
              <p>Al registrarte en la app con el mismo correo heredarás tu cita, el expediente de tu mascota y acceso a streaming en vivo.</p>
            </div>
          </div>
        </aside>
      </div>
    `;

    const updateAsideSummary = () => {
      const chosen = servicios.filter((s) => selectedServicios.has(s.publicId));
      const names = chosen.map((s) => s.nombre).join(', ') || 'Por elegir';
      const total = chosen.reduce((acc, s) => acc + Number(s.precio || 0), 0);
      const fecha = document.getElementById('gbDate')?.value || todayStr;
      const srvEl = document.getElementById('gbSideServices');
      if (srvEl) srvEl.textContent = names;
      const dateEl = document.getElementById('gbSideDate');
      if (dateEl) dateEl.textContent = fecha;
      const slotEl = document.getElementById('gbSideSlot');
      if (slotEl) slotEl.textContent = selectedSlot || 'Por elegir';
      const totEl = document.getElementById('gbSideTotal');
      if (totEl) totEl.textContent = `Q${total.toFixed(2)}`;
    };

    const setStep = async (step) => {
      document.querySelectorAll('.guest-step-pill').forEach((p) => {
        p.classList.toggle('active', Number(p.dataset.step) === step);
      });
      document.querySelectorAll('.guest-step-panel').forEach((panel, idx) => {
        panel.classList.toggle('active', idx + 1 === step);
      });
      if (step === 3) {
        bindDigitsOnlyInput('gbTelefono', 15);
        bindDigitsOnlyInput('gbOtpInput', 6);
        await renderRecaptchaInto('gbRecaptchaContainer');
      }
      root.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const loadServicios = async () => {
      const box = document.getElementById('gbServicesList');
      try {
        const api = await getApiBase();
        const resp = await fetch(`${api}/Public/directorio/${encodeURIComponent(branch.publicId)}/servicios`);
        const json = await resp.json();
        servicios = Array.isArray(json?.data) ? json.data : [];
        if (servicios.length === 0) {
          box.innerHTML = '<span class="guest-muted">Esta sucursal aún no publica servicios web.</span>';
          return;
        }
        box.innerHTML = servicios.map((s) => `
          <button type="button" class="guest-srv-chip" data-srv-id="${escapeHtml(s.publicId)}">
            <span>${escapeHtml(s.nombre)}</span>
            <b>Q${Number(s.precio || 0).toFixed(2)}</b>
          </button>
        `).join('');
        box.querySelectorAll('.guest-srv-chip').forEach((btn) => {
          btn.addEventListener('click', () => {
            const id = btn.dataset.srvId;
            if (selectedServicios.has(id)) selectedServicios.delete(id);
            else selectedServicios.add(id);
            btn.classList.toggle('active', selectedServicios.has(id));
            updateAsideSummary();
          });
        });
      } catch (_) {
        box.innerHTML = '<span class="guest-muted">Error al cargar servicios.</span>';
      }
    };

    const loadSlots = async (fechaStr) => {
      const grid = document.getElementById('gbSlotsGrid');
      grid.innerHTML = '<span class="guest-muted">Consultando disponibilidad...</span>';
      selectedSlot = null;
      updateAsideSummary();
      try {
        const api = await getApiBase();
        const resp = await fetch(`${api}/Public/directorio/${encodeURIComponent(branch.publicId)}/disponibilidad?fecha=${encodeURIComponent(fechaStr)}`);
        const json = await resp.json();
        const franjas = Array.isArray(json?.data?.franjas) ? json.data.franjas : [];
        if (franjas.length === 0) {
          grid.innerHTML = '<span class="guest-muted">Sin horarios disponibles para esta fecha.</span>';
          return;
        }
        grid.innerHTML = franjas.map((f) => `
          <button type="button" class="guest-slot-btn" data-hora="${escapeHtml(f.hora)}" ${!f.disponible ? 'disabled' : ''}>
            ${escapeHtml(f.hora)}
          </button>
        `).join('');
        grid.querySelectorAll('.guest-slot-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            selectedSlot = btn.dataset.hora;
            grid.querySelectorAll('.guest-slot-btn').forEach((b) => b.classList.toggle('active', b === btn));
            updateAsideSummary();
          });
        });
      } catch (_) {
        grid.innerHTML = '<span class="guest-muted">No se pudo cargar la disponibilidad.</span>';
      }
    };

    loadServicios();
    loadSlots(todayStr);

    document.getElementById('gbDate')?.addEventListener('change', (e) => {
      loadSlots(e.target.value);
    });

    document.getElementById('gbToStep2Btn')?.addEventListener('click', () => {
      const msg = document.getElementById('gbStep1Msg');
      if (selectedServicios.size === 0) {
        msg.textContent = 'Selecciona al menos un servicio.';
        msg.className = 'guest-inline-msg error';
        return;
      }
      if (!selectedSlot) {
        msg.textContent = 'Elige un horario disponible.';
        msg.className = 'guest-inline-msg error';
        return;
      }
      msg.textContent = '';
      setStep(2);
    });

    document.getElementById('gbBack1Btn')?.addEventListener('click', () => setStep(1));
    document.getElementById('gbBack2Btn')?.addEventListener('click', () => setStep(2));

    document.getElementById('gbToStep3Btn')?.addEventListener('click', () => {
      const msg = document.getElementById('gbStep2Msg');
      const nombre = document.getElementById('gbNombre')?.value.trim();
      const tel = document.getElementById('gbTelefono')?.value.trim();
      const correo = document.getElementById('gbCorreo')?.value.trim();
      const mascota = document.getElementById('gbMascota')?.value.trim();
      if (!nombre || !tel || !correo || !mascota) {
        msg.textContent = 'Completa nombre, teléfono, correo y nombre de tu mascota.';
        msg.className = 'guest-inline-msg error';
        return;
      }
      msg.textContent = '';
      const fecha = document.getElementById('gbDate')?.value;
      const srvNames = servicios.filter((s) => selectedServicios.has(s.publicId)).map((s) => s.nombre).join(', ');
      document.getElementById('gbReviewSummary').innerHTML = `
        <div class="guest-summary-row"><span>Sucursal</span><strong>${escapeHtml(branch.nombre)}</strong></div>
        <div class="guest-summary-row"><span>Servicio(s)</span><strong>${escapeHtml(srvNames)}</strong></div>
        <div class="guest-summary-row"><span>Fecha y Hora</span><strong>${escapeHtml(fecha)} • ${escapeHtml(selectedSlot)}</strong></div>
        <div class="guest-summary-row"><span>Mascota</span><strong>${escapeHtml(mascota)}</strong></div>
        ${requiereAnticipo ? `<div class="guest-summary-row guest-summary-total"><span>Anticipo a pagar (Recurrente)</span><strong>Q${montoAnticipo.toFixed(2)}</strong></div>` : ''}
      `;
      setStep(3);
    });

    document.getElementById('gbSendOtpBtn')?.addEventListener('click', async (e) => {
      await requestGuestOtp({
        correo: document.getElementById('gbCorreo')?.value.trim(),
        nombre: document.getElementById('gbNombre')?.value.trim(),
        recaptchaToken: getRecaptchaToken(),
        website: document.getElementById('gbWebsite')?.value,
        statusEl: document.getElementById('gbOtpStatus'),
        btnEl: e.currentTarget
      });
    });

    document.getElementById('gbConfirmBtn')?.addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      const msg = document.getElementById('gbStep3Msg');
      const otp = document.getElementById('gbOtpInput')?.value.trim();
      if (!requiereAnticipo && !otp) {
        msg.textContent = 'Ingresa el código de 6 dígitos enviado a tu correo.';
        msg.className = 'guest-inline-msg error';
        return;
      }
      const recaptchaToken = getRecaptchaToken();
      if (recaptchaConfig.enabled && !recaptchaToken) {
        msg.textContent = 'Marca la casilla "No soy un robot" para continuar.';
        msg.className = 'guest-inline-msg error';
        return;
      }

      const otpStatusEl = document.getElementById('gbOtpStatus');
      if (otpStatusEl) { otpStatusEl.textContent = ''; otpStatusEl.className = 'guest-inline-msg'; }
      btn.disabled = true;
      btn.textContent = requiereAnticipo ? 'Generando pago...' : 'Reservando...';
      msg.textContent = '';

      try {
        const api = await getApiBase();
        const fechaStr = document.getElementById('gbDate')?.value;
        const fechaHora = `${fechaStr}T${selectedSlot}:00`;
        const trackingBase = `${window.location.origin}/mi-reserva.html`;
        const resp = await fetch(`${api}/Public/citas/guest-reservar`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sucursalPublicId: branch.publicId,
            fechaHora,
            serviciosPublicIds: Array.from(selectedServicios),
            nombreTutor: document.getElementById('gbNombre')?.value.trim(),
            correo: document.getElementById('gbCorreo')?.value.trim(),
            telefono: document.getElementById('gbTelefono')?.value.trim(),
            nombreMascota: document.getElementById('gbMascota')?.value.trim(),
            nit: (() => {
              const raw = (document.getElementById('gbNit')?.value || '').trim().toUpperCase();
              return (!raw || raw === 'C/F' || raw === 'C.F.') ? 'CF' : raw;
            })(),
            notas: document.getElementById('gbNotas')?.value.trim(),
            otpCodigo: requiereAnticipo ? null : otp,
            recaptchaToken,
            website: document.getElementById('gbWebsite')?.value,
            successUrl: trackingBase,
            cancelUrl: trackingBase
          })
        });

        const json = await resp.json();
        if (!resp.ok || json?.code !== 1 || !json?.data) {
          resetRecaptcha();
          msg.textContent = json?.message || 'No se pudo completar la reserva.';
          msg.className = 'guest-inline-msg error';
          btn.disabled = false;
          btn.textContent = confirmLabelDefault;
          return;
        }

        const d = json.data;
        const localTracking = `mi-reserva.html?token=${encodeURIComponent(d.magicToken)}`;
        const tieneCheckout = !!(d.requiereAnticipo && d.checkoutUrl);
        const rows = [
          { label: 'Sucursal', value: branch.nombre },
          { label: 'Fecha y Hora', value: `${fechaStr} ${selectedSlot}` },
          { label: 'Costo estimado', value: `Q${Number(d.costoEstimado || 0).toFixed(2)}` }
        ];
        if (d.requiereAnticipo) {
          rows.push({ label: 'Anticipo abonable', value: `Q${Number(d.montoAnticipo || montoAnticipo).toFixed(2)}` });
          rows.push({ label: 'Total a pagar (con tarifa)', value: `Q${Number(d.totalAnticipoCobrar || montoAnticipo).toFixed(2)}` });
        }
        rows.push({ label: 'Estado', value: d.estado });

        root.innerHTML = buildSuccessCardHtml({
          badge: tieneCheckout ? 'Anticipo Pendiente' : 'Cita Reservada',
          title: tieneCheckout ? 'Completa el anticipo para confirmar tu cita' : '¡Tu cita está registrada!',
          subtitle: tieneCheckout
            ? 'Tu horario fue pre-reservado. Completa el pago seguro en Recurrente para confirmarlo con la clínica.'
            : 'La clínica ya recibió tu solicitud. Puedes consultar su estado en cualquier momento.',
          rows,
          trackingUrl: localTracking,
          magicToken: d.magicToken,
          checkoutUrl: d.checkoutUrl,
          backUrl: backHref,
          backLabel: '← Volver al mapa de clínicas'
        });
        root.scrollIntoView({ behavior: 'smooth', block: 'start' });
        showToast(tieneCheckout ? '¡Horario pre-reservado! Completa el anticipo.' : '¡Cita reservada exitosamente!');
      } catch (_) {
        msg.textContent = 'Error de conexión al confirmar la cita.';
        msg.className = 'guest-inline-msg error';
        btn.disabled = false;
        btn.textContent = confirmLabelDefault;
      }
    });
  }

  /* ========================================================================
     3. PÁGINA MI-RESERVA.HTML (SEGUIMIENTO POR ENLACE MÁGICO)
     ======================================================================== */
  async function initTrackingPage() {
    const container = document.getElementById('guestTrackingResult');
    if (!container) return;

    const params = new URLSearchParams(window.location.search);
    const tokenInput = document.getElementById('guestTokenInput');
    const lookupForm = document.getElementById('guestTokenForm');
    const initialToken = params.get('token') || '';
    if (tokenInput && initialToken) tokenInput.value = initialToken;

    const loadTracking = async (token) => {
      if (!token) {
        container.innerHTML = '<div class="guest-empty-card">Ingresa tu token de seguimiento o abre el enlace enviado a tu correo.</div>';
        return;
      }
      container.innerHTML = '<div class="guest-empty-card">Consultando estado de tu reserva...</div>';
      try {
        const api = await getApiBase();
        const resp = await fetch(`${api}/Public/guest/seguimiento?token=${encodeURIComponent(token)}`);
        const json = await resp.json();
        if (!resp.ok || json?.code !== 1 || !json?.data) {
          container.innerHTML = `<div class="guest-empty-card error">${escapeHtml(json?.message || 'No encontramos una reserva activa con ese enlace.')}</div>`;
          return;
        }
        const d = json.data;
        const isPickup = d.tipoEntidad === 'ORDEN_PICKUP';
        container.innerHTML = `
          <article class="guest-tracking-card">
            <div class="guest-tracking-head">
              <span class="guest-pill-badge">${isPickup ? '🛍️ Pedido Pick-up' : '🩺 Cita Veterinaria'}</span>
              <span class="dir-badge">${escapeHtml(d.estado)}</span>
            </div>
            <h2>${escapeHtml(d.nombreSucursal)}</h2>
            ${d.direccionSucursal ? `<p class="guest-muted">📍 ${escapeHtml(d.direccionSucursal)}</p>` : ''}
            ${isPickup && d.codigoPickup ? `<div class="guest-qr-slot" data-qr-code="${escapeHtml(d.codigoPickup)}" data-qr-sucursal="${escapeHtml(d.nombreSucursal || '')}" data-qr-total="${escapeHtml(d.total != null ? String(d.total) : '')}"></div>` : ''}
            <div class="guest-summary-card">
              ${d.codigoPickup ? `<div class="guest-summary-row"><span>Código de retiro</span><strong>${escapeHtml(d.codigoPickup)}</strong></div>` : ''}
              ${d.nombreMascota ? `<div class="guest-summary-row"><span>Mascota</span><strong>${escapeHtml(d.nombreMascota)}</strong></div>` : ''}
              <div class="guest-summary-row"><span>Fecha</span><strong>${new Date(d.fechaReferencia).toLocaleString('es-GT')}</strong></div>
              ${d.total != null ? `<div class="guest-summary-row"><span>Total</span><strong>Q${Number(d.total).toFixed(2)}</strong></div>` : ''}
              ${d.resumen ? `<div class="guest-summary-row"><span>Detalle</span><strong>${escapeHtml(d.resumen)}</strong></div>` : ''}
            </div>
            <div class="guest-actions-stack">
              ${d.checkoutUrl ? `<a href="${escapeHtml(d.checkoutUrl)}" class="btn btn-primary guest-btn-full">💳 Completar pago en Recurrente</a>` : ''}
              ${d.puedeCancelar ? `<button type="button" class="btn btn-glass-purple guest-btn-full" id="guestCancelReservationBtn">Cancelar ${isPickup ? 'pedido' : 'cita'}</button>` : ''}
            </div>
            <div class="guest-app-upsell">
              <strong>🐾 Lleva el control completo en tu teléfono</strong>
              <p>Descarga <b>Firulapp</b> e inicia sesión con el mismo correo para ver <b>video en vivo</b>, recibir notificaciones y consultar su expediente.</p>
            </div>
          </article>
        `;
        hydratePickupQrSlots(container);

        document.getElementById('guestCancelReservationBtn')?.addEventListener('click', async () => {
          const btn = document.getElementById('guestCancelReservationBtn');
          btn.disabled = true;
          btn.textContent = 'Cancelando...';
          const cResp = await fetch(`${api}/Public/guest/cancelar`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token, motivo: 'Cancelado desde enlace mágico web' })
          });
          const cJson = await cResp.json();
          if (cResp.ok && cJson?.code === 1) {
            showToast('Reserva cancelada correctamente.');
            loadTracking(token);
          } else {
            showToast(cJson?.message || 'No se pudo cancelar.');
            btn.disabled = false;
            btn.textContent = 'Cancelar';
          }
        });
      } catch (_) {
        container.innerHTML = '<div class="guest-empty-card error">Error de conexión al consultar tu reserva.</div>';
      }
    };

    if (lookupForm) {
      lookupForm.addEventListener('submit', (e) => {
        e.preventDefault();
        loadTracking(tokenInput?.value.trim() || '');
      });
    }

    loadTracking(initialToken);
  }

  /* ========================================================================
     4. SUBPÁGINA PRODUCTO.HTML — DETALLE DE PRODUCTO, RESEÑAS Y RELACIONADOS (FIX-127)
     ======================================================================== */
  function renderStarsText(rating) {
    const n = Math.max(1, Math.min(5, Math.round(Number(rating) || 0)));
    return '★'.repeat(n) + '☆'.repeat(5 - n);
  }

  function formatReviewDate(dateStr) {
    try {
      const d = new Date(dateStr);
      if (Number.isNaN(d.getTime())) return '';
      return d.toLocaleDateString('es-GT', { year: 'numeric', month: 'short', day: 'numeric' });
    } catch (_) {
      return '';
    }
  }

  async function initProductDetailPage() {
    const root = document.getElementById('productDetailPageRoot');
    if (!root) return;

    const params = new URLSearchParams(window.location.search);
    const pathGuidMatch = window.location.pathname.match(/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i);
    const productoParam = (root.dataset.productId || '').trim()
      || (pathGuidMatch ? pathGuidMatch[1] : '')
      || params.get('producto')
      || params.get('id')
      || '';
    const sucursalParam = params.get('sucursal') || '';
    const from = params.get('from') || 'tienda';
    const guestTokenParam = params.get('token') || '';

    const backBtn = document.getElementById('pdpBackBtn');
    if (backBtn) {
      backBtn.href = from === 'explorar' && sucursalParam
        ? `/explorar.html?sucursal=${encodeURIComponent(sucursalParam)}`
        : (from === 'explorar' ? '/explorar.html' : '/tienda.html');
      backBtn.textContent = from === 'explorar' ? '← Volver al mapa' : '← Volver a la tienda';
    }

    if (!productoParam) {
      root.innerHTML = `
        <div class="guest-empty-card">
          <h2>Selecciona un producto para ver su detalle</h2>
          <p class="guest-muted">Explora nuestra tienda Click &amp; Collect para ver precios, presentaciones y reseñas.</p>
          <a href="/tienda.html" class="btn btn-primary">🛍️ Ir a Tienda Global →</a>
        </div>
      `;
      return;
    }

    let detail = null;
    try {
      const api = await getApiBase();
      const [resp] = await Promise.all([
        fetch(`${api}/Public/tienda/productos/${encodeURIComponent(productoParam)}/detalle`),
        loadRecaptchaConfig()
      ]);
      if (resp.ok) {
        const json = await resp.json();
        if (json?.code === 1 && json?.data) {
          detail = json.data;
        }
      }
    } catch (_) {
      detail = null;
    }

    if (!detail) {
      root.innerHTML = `
        <div class="guest-empty-card">
          <h2>Producto no encontrado</h2>
          <p class="guest-muted">Este artículo ya no está disponible o el enlace es inválido.</p>
          <a href="/tienda.html" class="btn btn-primary">🛍️ Volver a Tienda Global →</a>
        </div>
      `;
      return;
    }

    document.title = `${detail.nombre} — Firulapp`;

    const variantes = Array.isArray(detail.variantes) ? detail.variantes : [];
    const hasVariants = !!detail.tieneVariantes && variantes.length > 0;
    let selectedVariant = hasVariants ? (variantes.find((v) => v.existencia > 0) || variantes[0]) : null;
    let qty = 1;
    let activeReviewTab = 'producto';
    let selectedStars = 5;
    let currentProductReviews = detail.resenasProducto || { calificacionPromedio: 0, totalResenas: 0, resenas: [] };
    const branchReviews = detail.resenasSucursal || { calificacionPromedio: 0, totalResenas: 0, resenas: [] };
    const related = Array.isArray(detail.productosRelacionados) ? detail.productosRelacionados : [];

    const mapHref = `/explorar.html?sucursal=${encodeURIComponent(detail.sucursalPublicId || '')}`;

    function currentImage() {
      return (selectedVariant && selectedVariant.imagenUrl) || detail.imagenUrl || '';
    }

    function currentPrice() {
      return selectedVariant ? Number(selectedVariant.precio || 0) : Number(detail.precio || 0);
    }

    function currentAvailable() {
      if (selectedVariant) return Number(selectedVariant.existencia || 0) > 0;
      return !!detail.disponible;
    }

    function renderReviewsList(summary, emptyText) {
      const list = Array.isArray(summary?.resenas) ? summary.resenas : [];
      if (!list.length) {
        return `<div class="guest-empty-card" style="padding: 20px;"><p class="guest-muted" style="margin:0;">${escapeHtml(emptyText)}</p></div>`;
      }
      return `
        <div class="pdp-reviews-grid">
          ${list.map((r) => `
            <article class="pdp-review-card">
              <div class="pdp-review-top">
                <span class="pdp-review-author">${escapeHtml(r.autor || 'Cliente Firulapp')}</span>
                <span class="pdp-review-stars" aria-label="${r.calificacion} de 5 estrellas">${renderStarsText(r.calificacion)}</span>
              </div>
              <p style="margin:0;color:#463858;font-size:0.93rem;line-height:1.5;">${escapeHtml(r.comentario || '')}</p>
              <div class="pdp-review-meta">
                ${r.verificada ? '<span class="pdp-review-badge">✓ Compra verificada</span>' : ''}
                ${r.nombreSucursalCompra ? `<span>Sede: ${escapeHtml(r.nombreSucursalCompra)}</span>` : ''}
                <span>${formatReviewDate(r.fecha)}</span>
              </div>
            </article>
          `).join('')}
        </div>
      `;
    }

    function renderPage() {
      const imgUrl = currentImage();
      const avail = currentAvailable();
      const priceVal = currentPrice();
      const prodAvg = Number(currentProductReviews.calificacionPromedio || 0);
      const prodCount = Number(currentProductReviews.totalResenas || 0);
      const branchAvg = Number(branchReviews.calificacionPromedio || 0);
      const branchCount = Number(branchReviews.totalResenas || 0);

      root.innerHTML = `
        <div class="pdp-hero-grid">
          <div class="pdp-media-card">
            <div class="pdp-media-frame" id="pdpMediaFrame">
              ${imgUrl
                ? `<img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(detail.nombre)}" />`
                : '<div class="pdp-media-placeholder">🐾</div>'}
            </div>
            <div class="pdp-media-badges">
              <span class="dir-badge">${escapeHtml(detail.categoria || 'Tienda')}</span>
              <span class="dir-store-stock ${avail ? 'ok' : 'out'}">${avail ? 'Disponible para Pick-up' : 'Agotado'}</span>
            </div>
          </div>

          <div class="pdp-info-card">
            <h1 class="pdp-title">${escapeHtml(detail.nombre)}</h1>

            <div class="pdp-rating-row">
              <a href="#pdpResenasSection" class="pdp-rating-pill">
                <span>★ ${prodCount > 0 ? prodAvg.toFixed(1) : 'Nuevo'}</span>
                <span>(${prodCount} ${prodCount === 1 ? 'reseña de producto' : 'reseñas de producto'})</span>
              </a>
              ${branchCount > 0 ? `<span class="dir-badge">🏢 Sucursal: ★ ${branchAvg.toFixed(1)} (${branchCount})</span>` : ''}
            </div>

            <div class="pdp-price-block">
              <strong class="pdp-price-main" id="pdpPriceMain">Q${priceVal.toFixed(2)}</strong>
              ${hasVariants && typeof detail.precioMinimo === 'number' && typeof detail.precioMaximo === 'number' && detail.precioMinimo !== detail.precioMaximo
                ? `<span class="pdp-price-range">Rango: Q${Number(detail.precioMinimo).toFixed(2)} – Q${Number(detail.precioMaximo).toFixed(2)}</span>`
                : ''}
            </div>

            ${detail.descripcion
              ? `<p class="pdp-description">${escapeHtml(detail.descripcion)}</p>`
              : '<p class="pdp-description">Artículo disponible para retiro rápido en sucursal (Click &amp; Collect) con pago en línea o apartado en tienda.</p>'}

            ${hasVariants ? `
              <div class="pdp-variants-box">
                <h4>Elige presentación / talla / color</h4>
                <div class="guest-variant-chips" id="pdpVariantChips">
                  ${variantes.map((v, i) => `
                    <button type="button" class="guest-var-chip ${selectedVariant === v ? 'active' : ''}" data-var-idx="${i}" ${v.existencia <= 0 ? 'disabled' : ''}>
                      ${v.colorHex ? `<span class="guest-color-dot" style="background:${escapeHtml(v.colorHex)}"></span>` : ''}
                      <span>${escapeHtml(v.nombreVariante)}</span>
                      <b>Q${Number(v.precio || 0).toFixed(2)}</b>
                    </button>
                  `).join('')}
                </div>
              </div>
            ` : ''}

            <div class="pdp-qty-actions">
              <div class="pdp-qty-stepper" aria-label="Cantidad">
                <button type="button" id="pdpQtyMinus" aria-label="Disminuir cantidad">−</button>
                <span id="pdpQtyVal">${qty}</span>
                <button type="button" id="pdpQtyPlus" aria-label="Aumentar cantidad">+</button>
              </div>
              <button type="button" class="btn btn-primary pdp-buy-cta" id="pdpBuyNowBtn" ${!avail ? 'disabled' : ''}>
                ${avail ? '🛒 Comprar / Apartar ahora →' : 'Producto agotado'}
              </button>
            </div>

            <div class="pdp-seller-box">
              <strong>🏢 ${escapeHtml(detail.nombreEmpresa || 'Veterinaria Afiliada')}</strong>
              <span>Sede de retiro: <b>${escapeHtml(detail.nombreSucursal || '')}</b></span>
              ${detail.direccionSucursal ? `<small>📍 ${escapeHtml(detail.direccionSucursal)}</small>` : ''}
              ${detail.horarioSucursal ? `<small>🕒 Horario: ${escapeHtml(detail.horarioSucursal)}</small>` : ''}
              ${detail.telefonoSucursal ? `<small>📞 ${escapeHtml(detail.telefonoSucursal)}</small>` : ''}
              <div class="pdp-seller-actions">
                <button type="button" class="dir-card-detail-btn" id="pdpOpenMapModalBtn">🗺️ Ver sucursal en mapa</button>
              </div>
            </div>
          </div>
        </div>

        <section class="pdp-section-card" id="pdpResenasSection">
          <div class="pdp-section-head">
            <div>
              <h2>Comentarios y Reseñas</h2>
              <p class="guest-muted" style="margin:4px 0 0;font-size:0.9rem;">Las reseñas del producto se comparten entre todas las sucursales de ${escapeHtml(detail.nombreEmpresa || 'esta empresa')} para evitar duplicación.</p>
            </div>
          </div>

          <div class="pdp-reviews-tabs" role="tablist">
            <button type="button" class="dir-chip ${activeReviewTab === 'producto' ? 'active' : ''}" data-rev-tab="producto">
              Reseñas del producto (${prodCount})
            </button>
            <button type="button" class="dir-chip ${activeReviewTab === 'sucursal' ? 'active' : ''}" data-rev-tab="sucursal">
              Reseñas de la sucursal (${branchCount})
            </button>
          </div>

          <div id="pdpReviewsListContainer">
            ${activeReviewTab === 'producto'
              ? renderReviewsList(currentProductReviews, 'Aún no hay reseñas para este producto. ¡Sé el primero en compartir tu experiencia después de tu compra!')
              : renderReviewsList(branchReviews, 'Aún no hay reseñas registradas para esta sucursal.')}
          </div>

          <form class="pdp-review-form" id="pdpReviewForm" novalidate>
            <h3 style="margin:0 0 6px;color:#2C003E;font-size:1.05rem;">Deja tu reseña verificada del producto</h3>
            <p class="guest-muted" style="margin:0 0 10px;font-size:0.86rem;">Para evitar spam, validamos que hayas comprado este artículo usando tu correo y código de retiro (o tu enlace de seguimiento).</p>

            <div>
              <label style="font-weight:700;font-size:0.88rem;color:#2C003E;">Calificación</label>
              <div class="pdp-star-picker" id="pdpStarPicker">
                ${[1, 2, 3, 4, 5].map((s) => `
                  <button type="button" class="pdp-star-btn ${s <= selectedStars ? 'active' : ''}" data-star="${s}" aria-label="${s} estrellas">★</button>
                `).join('')}
              </div>
            </div>

            <div class="guest-form-grid">
              <div class="guest-field">
                <label for="pdpRevAutor">Tu nombre (opcional)</label>
                <input type="text" id="pdpRevAutor" maxlength="80" placeholder="Ej. Ana M." />
              </div>
              <div class="guest-field">
                <label for="pdpRevCorreo">Correo de tu compra ${guestTokenParam ? '(opcional con enlace)' : '*'}</label>
                <input type="email" id="pdpRevCorreo" maxlength="160" placeholder="tu@correo.com" />
              </div>
              <div class="guest-field">
                <label for="pdpRevCodigo">Código de retiro Pick-up ${guestTokenParam ? '(opcional con enlace)' : '*'}</label>
                <input type="text" id="pdpRevCodigo" maxlength="32" placeholder="Ej. PK-8A2F1C" />
              </div>
              <div class="guest-field" style="grid-column: 1 / -1;">
                <label for="pdpRevComentario">Tu comentario *</label>
                <textarea id="pdpRevComentario" rows="3" maxlength="1000" placeholder="¿Qué te pareció la calidad, presentación o resultado para tu mascota?" required></textarea>
              </div>
            </div>

            <input type="text" id="pdpRevWebsite" style="display:none;" tabindex="-1" autocomplete="off" />
            ${recaptchaConfig.enabled && !guestTokenParam ? '<div id="pdpRevRecaptchaBox" style="margin: 12px 0;"></div>' : ''}

            <div class="guest-inline-status" id="pdpRevStatus" style="margin-bottom:10px;"></div>
            <button type="submit" class="btn btn-teal" id="pdpRevSubmitBtn">Publicar reseña verificada</button>
          </form>
        </section>

        <section class="pdp-section-card" id="pdpRelacionadosSection">
          <div class="pdp-section-head">
            <div>
              <h2>Productos relacionados</h2>
              <p class="guest-muted" style="margin:4px 0 0;font-size:0.9rem;">Otros artículos disponibles en esta sucursal y de la misma categoría.</p>
            </div>
            <a href="tienda.html" class="dir-card-detail-btn">Ver toda la tienda →</a>
          </div>
          ${related.length ? `
            <div class="pdp-related-grid">
              ${related.map((rel, idx) => {
                const relImg = rel.imagenUrl
                  ? `<img src="${escapeHtml(rel.imagenUrl)}" alt="${escapeHtml(rel.nombre)}" loading="lazy" />`
                  : '<div class="dir-store-placeholder">🐾</div>';
                const relPrice = rel.tieneVariantes && typeof rel.precioMinimo === 'number'
                  ? `Desde Q${Number(rel.precioMinimo).toFixed(2)}`
                  : `Q${Number(rel.precio || 0).toFixed(2)}`;
                return `
                  <article class="store-global-card is-clickable js-pdp-related-card" data-rel-idx="${idx}" tabindex="0" role="link">
                    <div class="store-global-top">
                      <div class="dir-store-thumb">${relImg}</div>
                      <div class="store-global-head">
                        <span class="dir-badge">${escapeHtml(rel.categoria || 'Tienda')}</span>
                        <h3 style="font-size:1rem;">${escapeHtml(rel.nombre)}</h3>
                        <strong class="dir-store-price">${relPrice}</strong>
                      </div>
                    </div>
                    <small style="color:#5b4b6b;">🏢 ${escapeHtml(rel.nombreEmpresa || '')} • ${escapeHtml(rel.nombreSucursal || '')}</small>
                  </article>
                `;
              }).join('')}
            </div>
          ` : `
            <div class="guest-empty-card" style="padding:18px;text-align:left;">
              <p style="margin:0 0 10px;color:#5b4b6b;">Por el momento no hay otros artículos relacionados en esta sucursal o categoría.</p>
              <a href="tienda.html" class="btn btn-glass-purple" style="padding:8px 16px;font-size:0.86rem;">Explorar catálogo completo →</a>
            </div>
          `}
        </section>
      `;

      // Variantes
      root.querySelectorAll('#pdpVariantChips .guest-var-chip').forEach((btn) => {
        btn.addEventListener('click', () => {
          const v = variantes[Number(btn.dataset.varIdx)];
          if (v) {
            selectedVariant = v;
            renderPage();
          }
        });
      });

      // Cantidad
      const minus = document.getElementById('pdpQtyMinus');
      const plus = document.getElementById('pdpQtyPlus');
      if (minus) {
        minus.addEventListener('click', () => {
          if (qty > 1) {
            qty -= 1;
            const valEl = document.getElementById('pdpQtyVal');
            if (valEl) valEl.textContent = String(qty);
          }
        });
      }
      if (plus) {
        plus.addEventListener('click', () => {
          const maxStock = selectedVariant ? Math.min(20, Number(selectedVariant.existencia || 20)) : 20;
          if (qty < maxStock) {
            qty += 1;
            const valEl = document.getElementById('pdpQtyVal');
            if (valEl) valEl.textContent = String(qty);
          }
        });
      }

      // Comprar / Apartar
      const buyBtn = document.getElementById('pdpBuyNowBtn');
      if (buyBtn) {
        buyBtn.addEventListener('click', () => {
          openPickupCheckout(detail, {
            from,
            varianteId: selectedVariant ? selectedVariant.variantePublicId : '',
            cantidad: qty
          });
        });
      }

      // Modal mapa de sucursal
      const mapModalBtn = document.getElementById('pdpOpenMapModalBtn');
      if (mapModalBtn) {
        mapModalBtn.addEventListener('click', () => {
          openBranchMapModal({
            sucursalPublicId: detail.sucursalPublicId,
            nombreEmpresa: detail.nombreEmpresa,
            nombreSucursal: detail.nombreSucursal,
            direccionSucursal: detail.direccionSucursal,
            latitud: detail.latitudSucursal,
            longitud: detail.longitudSucursal
          });
        });
      }

      // Tabs de reseñas
      root.querySelectorAll('[data-rev-tab]').forEach((tab) => {
        tab.addEventListener('click', () => {
          activeReviewTab = tab.dataset.revTab || 'producto';
          renderPage();
        });
      });

      // Estrellas
      root.querySelectorAll('.pdp-star-btn').forEach((starBtn) => {
        starBtn.addEventListener('click', () => {
          selectedStars = Number(starBtn.dataset.star || 5);
          root.querySelectorAll('.pdp-star-btn').forEach((b) => {
            b.classList.toggle('active', Number(b.dataset.star) <= selectedStars);
          });
        });
      });

      // reCAPTCHA para reseña
      const revRecaptchaBox = document.getElementById('pdpRevRecaptchaBox');
      let revRecaptchaWidget = null;
      if (revRecaptchaBox && recaptchaConfig.enabled) {
        renderRecaptchaInto('pdpRevRecaptchaBox').then((wid) => {
          revRecaptchaWidget = wid;
        });
      }

      // Submit reseña verificada
      const revForm = document.getElementById('pdpReviewForm');
      if (revForm) {
        revForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          const statusEl = document.getElementById('pdpRevStatus');
          const submitBtn = document.getElementById('pdpRevSubmitBtn');
          const comentario = (document.getElementById('pdpRevComentario')?.value || '').trim();
          const autor = (document.getElementById('pdpRevAutor')?.value || '').trim();
          const correo = (document.getElementById('pdpRevCorreo')?.value || '').trim();
          const codigoPickup = (document.getElementById('pdpRevCodigo')?.value || '').trim();
          const website = (document.getElementById('pdpRevWebsite')?.value || '').trim();

          if (!comentario) {
            if (statusEl) {
              statusEl.textContent = 'Escribe tu comentario antes de publicar.';
              statusEl.className = 'guest-inline-status error';
            }
            return;
          }

          if (!guestTokenParam && (!correo || !codigoPickup)) {
            if (statusEl) {
              statusEl.textContent = 'Ingresa tu correo y código de retiro para verificar tu compra.';
              statusEl.className = 'guest-inline-status error';
            }
            return;
          }

          let recaptchaToken = null;
          if (recaptchaConfig.enabled && !guestTokenParam) {
            recaptchaToken = getRecaptchaValue(revRecaptchaWidget);
            if (!recaptchaToken) {
              if (statusEl) {
                statusEl.textContent = 'Completa la verificación reCAPTCHA.';
                statusEl.className = 'guest-inline-status error';
              }
              return;
            }
          }

          if (submitBtn) submitBtn.disabled = true;
          if (statusEl) {
            statusEl.textContent = 'Validando compra y publicando reseña...';
            statusEl.className = 'guest-inline-status';
          }

          try {
            const api = await getApiBase();
            const resp = await fetch(`${api}/Public/tienda/productos/${encodeURIComponent(detail.productoPublicId)}/resenas`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                calificacion: selectedStars,
                comentario,
                autor: autor || null,
                guestToken: guestTokenParam || null,
                correo: correo || null,
                codigoPickup: codigoPickup || null,
                recaptchaToken,
                website
              })
            });
            const json = await resp.json().catch(() => null);
            if (!resp.ok || json?.code !== 1) {
              if (statusEl) {
                statusEl.textContent = json?.message || 'No se pudo publicar la reseña.';
                statusEl.className = 'guest-inline-status error';
              }
              if (revRecaptchaWidget !== null) resetRecaptcha(revRecaptchaWidget);
              if (submitBtn) submitBtn.disabled = false;
              return;
            }

            // Refrescar reseñas del producto
            const resResp = await fetch(`${api}/Public/tienda/productos/${encodeURIComponent(detail.productoPublicId)}/resenas`);
            if (resResp.ok) {
              const resJson = await resResp.json();
              if (resJson?.code === 1 && resJson?.data) {
                currentProductReviews = resJson.data;
              }
            }
            activeReviewTab = 'producto';
            showToast('¡Reseña verificada publicada!');
            renderPage();
          } catch (_) {
            if (statusEl) {
              statusEl.textContent = 'Error de conexión al publicar la reseña.';
              statusEl.className = 'guest-inline-status error';
            }
            if (submitBtn) submitBtn.disabled = false;
          }
        });
      }

      // Productos relacionados clicables
      root.querySelectorAll('.js-pdp-related-card').forEach((card) => {
        const goRelated = () => {
          const relItem = related[Number(card.dataset.relIdx)];
          if (relItem) openProductDetail(relItem, { from });
        };
        card.addEventListener('click', goRelated);
        card.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            goRelated();
          }
        });
      });
    }

    renderPage();
  }

  /* ========================================================================
     5. MODAL DE MAPA DE SUCURSAL SIN SALIR DE TIENDA / PRODUCTO
     ======================================================================== */
  let activeBranchMapInstance = null;

  function haversineKm(lat1, lon1, lat2, lon2) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function closeBranchMapModal() {
    const modal = document.getElementById('firulappBranchMapModal');
    if (modal) modal.remove();
    if (activeBranchMapInstance) {
      try {
        activeBranchMapInstance.remove();
      } catch (_) {
        // Ignorar
      }
      activeBranchMapInstance = null;
    }
    document.body.style.overflow = '';
  }

  function openBranchMapModal(branch) {
    if (!branch) return;
    closeBranchMapModal();

    const lat = Number(branch.latitud ?? branch.latitudSucursal);
    const lng = Number(branch.longitud ?? branch.longitudSucursal);
    const hasCoords = Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0);
    const empresa = branch.nombreEmpresa || 'Veterinaria Afiliada';
    const sucursal = branch.nombreSucursal || branch.nombre || 'Sucursal';
    const direccion = branch.direccionSucursal || branch.direccion || '';
    const sucursalId = branch.sucursalPublicId || branch.publicId || '';
    const gmapsUrl = hasCoords
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lng}`)}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${empresa} ${sucursal} ${direccion}`)}`;
    const exploreUrl = sucursalId ? `/explorar.html?sucursal=${encodeURIComponent(sucursalId)}` : '/explorar.html';

    const modal = document.createElement('div');
    modal.id = 'firulappBranchMapModal';
    modal.className = 'pdp-map-modal-backdrop';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', `Ubicación de ${sucursal}`);
    modal.innerHTML = `
      <div class="pdp-map-modal-sheet">
        <div class="pdp-map-modal-head">
          <div>
            <span class="section-tag teal" style="margin-bottom:4px;">Ubicación de retiro Click &amp; Collect</span>
            <h3>🏢 ${escapeHtml(empresa)} — ${escapeHtml(sucursal)}</h3>
            ${direccion ? `<p class="pdp-map-modal-addr">📍 ${escapeHtml(direccion)}</p>` : ''}
          </div>
          <button type="button" class="pdp-map-modal-close" id="pdpMapModalCloseBtn" aria-label="Cerrar mapa">✕</button>
        </div>

        <div class="pdp-map-modal-meta">
          <span class="dir-dist-pill" id="pdpMapDistPill">
            ${typeof branch.distanciaKm === 'number'
              ? `a ${branch.distanciaKm.toFixed(1)} km de ti`
              : 'Calcula tu distancia para ver qué tan cerca está'}
          </span>
          ${hasCoords && navigator.geolocation ? '<button type="button" class="dir-card-detail-btn" id="pdpMapLocateBtn">📍 Mi ubicación</button>' : ''}
        </div>

        <div class="pdp-map-modal-canvas" id="pdpBranchMapCanvas">
          ${!hasCoords ? '<div class="dir-map-fallback">Esta sucursal aún no tiene coordenadas exactas en el mapa. Puedes abrir la dirección en Google Maps.</div>' : ''}
        </div>

        <div class="pdp-map-modal-foot">
          <a href="${gmapsUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-teal">🧭 Cómo llegar (Google Maps)</a>
          <a href="${exploreUrl}" class="btn btn-glass-purple">🗺️ Ver en Explorar</a>
        </div>
      </div>
    `;

    document.body.appendChild(modal);
    document.body.style.overflow = 'hidden';

    const closeBtn = document.getElementById('pdpMapModalCloseBtn');
    if (closeBtn) closeBtn.addEventListener('click', closeBranchMapModal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeBranchMapModal();
    });

    const onEsc = (e) => {
      if (e.key === 'Escape') {
        document.removeEventListener('keydown', onEsc);
        closeBranchMapModal();
      }
    };
    document.addEventListener('keydown', onEsc);

    if (hasCoords && typeof window.maplibregl !== 'undefined') {
      const mapEl = document.getElementById('pdpBranchMapCanvas');
      const map = new window.maplibregl.Map({
        container: mapEl,
        style: 'https://tiles.openfreemap.org/styles/liberty',
        center: [lng, lat],
        zoom: 14.2,
        attributionControl: true
      });
      activeBranchMapInstance = map;
      map.addControl(new window.maplibregl.NavigationControl({ showCompass: false }), 'top-right');

      const MARKER_PAW_SVG =
        '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="4.5" cy="9.5" r="2.2"/><circle cx="9" cy="5.5" r="2.2"/><circle cx="15" cy="5.5" r="2.2"/><circle cx="19.5" cy="9.5" r="2.2"/><path d="M17.34 14.86c-.87-1.02-1.6-1.89-2.48-2.91-.46-.54-1.05-1.08-1.75-1.32-.11-.04-.22-.07-.33-.09-.25-.04-.52-.04-.78-.04s-.53 0-.79.05c-.11.02-.22.05-.33.09-.7.24-1.28.78-1.75 1.32-.87 1.02-1.6 1.89-2.48 2.91-1.31 1.31-2.92 2.76-2.62 4.79.29 1.02 1.02 2.03 2.33 2.32.73.15 3.06-.44 5.54-.44h.18c2.48 0 4.81.58 5.54.44 1.31-.29 2.04-1.31 2.33-2.32.31-2.04-1.3-3.49-2.61-4.8z"/></svg>';

      const pinEl = document.createElement('button');
      pinEl.type = 'button';
      pinEl.className = 'firulapp-marker is-selected';
      pinEl.setAttribute('aria-label', `${sucursal} (${empresa})`);

      const innerEl = document.createElement('span');
      innerEl.className = 'firulapp-marker-inner';

      const circleEl = document.createElement('span');
      circleEl.className = 'firulapp-marker-pin type-veterinaria';
      circleEl.innerHTML = MARKER_PAW_SVG;

      const labelEl = document.createElement('span');
      labelEl.className = 'firulapp-marker-label';
      labelEl.textContent = sucursal;

      innerEl.appendChild(circleEl);
      innerEl.appendChild(labelEl);
      pinEl.appendChild(innerEl);

      const popup = new window.maplibregl.Popup({ offset: 38 }).setHTML(
        `<div style="font-family:inherit;color:#2C003E;"><strong>${escapeHtml(empresa)}</strong><br/><span>${escapeHtml(sucursal)}</span></div>`
      );

      new window.maplibregl.Marker({ element: pinEl, anchor: 'bottom' })
        .setLngLat([lng, lat])
        .setPopup(popup)
        .addTo(map);

      let userMarker = null;
      const locateBtn = document.getElementById('pdpMapLocateBtn');
      const distPill = document.getElementById('pdpMapDistPill');
      if (locateBtn) {
        locateBtn.addEventListener('click', () => {
          locateBtn.disabled = true;
          locateBtn.textContent = 'Ubicando...';
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              const uLat = pos.coords.latitude;
              const uLng = pos.coords.longitude;
              const km = haversineKm(uLat, uLng, lat, lng);
              if (distPill) distPill.textContent = `a ${km.toFixed(1)} km de tu ubicación`;
              locateBtn.disabled = false;
              locateBtn.textContent = '📍 Ubicación activa';

              if (userMarker) userMarker.remove();
              const uEl = document.createElement('div');
              uEl.className = 'firulapp-user-marker';
              uEl.title = 'Tu ubicación actual';
              userMarker = new window.maplibregl.Marker({ element: uEl })
                .setLngLat([uLng, uLat])
                .addTo(map);

              const bounds = new window.maplibregl.LngLatBounds([lng, lat], [lng, lat]).extend([uLng, uLat]);
              map.fitBounds(bounds, { padding: 56, maxZoom: 14.5, duration: 500 });
            },
            () => {
              locateBtn.disabled = false;
              locateBtn.textContent = '📍 Mi ubicación';
              showToast('No se pudo obtener tu ubicación actual.');
            },
            { enableHighAccuracy: true, timeout: 7000 }
          );
        });
      }
    } else if (hasCoords) {
      const mapEl = document.getElementById('pdpBranchMapCanvas');
      if (mapEl) {
        mapEl.innerHTML = '<div class="dir-map-fallback">No se pudo cargar el mapa interactivo. Usa "Cómo llegar (Google Maps)".</div>';
      }
    }
  }

  window.FirulappGuest = {
    buildProductUrl,
    openProductDetail,
    openPickupCheckout,
    openBranchMapModal,
    openBookingModal,
    openBookingPage: openBookingModal
  };

  document.addEventListener('DOMContentLoaded', () => {
    initProductDetailPage();
    initCheckoutPage();
    initBookingPage();
    initTrackingPage();
  });
})();
