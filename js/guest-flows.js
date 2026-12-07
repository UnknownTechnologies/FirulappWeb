/* ==========================================================================
   FirulappWeb - Flujos Guest (Compras Pick-up & Reservación de Citas) FEAT-086
   ========================================================================== */
(function () {
  'use strict';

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

  function ensureModalRoot() {
    let root = document.getElementById('firulappGuestModalRoot');
    if (root) return root;
    root = document.createElement('div');
    root.id = 'firulappGuestModalRoot';
    root.className = 'guest-modal-backdrop hidden';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.addEventListener('click', (e) => {
      if (e.target === root) closeGuestModal();
    });
    document.body.appendChild(root);
    return root;
  }

  function closeGuestModal() {
    const root = document.getElementById('firulappGuestModalRoot');
    if (!root) return;
    root.classList.add('hidden');
    root.innerHTML = '';
    document.body.style.overflow = '';
  }

  function openModalHtml(html) {
    const root = ensureModalRoot();
    root.innerHTML = `<div class="guest-modal-sheet">${html}</div>`;
    root.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    const closeBtn = root.querySelector('.js-guest-modal-close');
    if (closeBtn) closeBtn.addEventListener('click', closeGuestModal);
  }

  function buildSuccessHtml({ badge, title, subtitle, rows, trackingUrl, magicToken, checkoutUrl }) {
    const rowsHtml = rows
      .map((r) => `<div class="guest-summary-row"><span>${escapeHtml(r.label)}</span><strong>${escapeHtml(r.value)}</strong></div>`)
      .join('');

    const checkoutBtn = checkoutUrl
      ? `<a href="${escapeHtml(checkoutUrl)}" class="btn btn-primary guest-btn-full">💳 Completar pago en Recurrente →</a>`
      : '';

    return `
      <div class="guest-modal-header">
        <div>
          <span class="guest-pill-badge">${escapeHtml(badge)}</span>
          <h3>${escapeHtml(title)}</h3>
        </div>
        <button type="button" class="dir-detail-close js-guest-modal-close" aria-label="Cerrar">✕</button>
      </div>
      <div class="guest-modal-body">
        <div class="guest-success-banner">
          <div class="guest-success-icon">🎉</div>
          <p>${escapeHtml(subtitle)}</p>
        </div>
        <div class="guest-summary-card">${rowsHtml}</div>
        <div class="guest-actions-stack">
          ${checkoutBtn}
          <a href="${escapeHtml(trackingUrl)}" class="btn btn-teal guest-btn-full">🔗 Ver seguimiento en vivo</a>
        </div>
        <div class="guest-app-upsell">
          <strong>🐾 ¿Quieres ver a tu mascota en vivo?</strong>
          <p>Descarga la app <b>Firulapp</b> e inicia sesión con tu mismo correo para acceder a <b>Streaming LiveKit</b>, <b>firulAIs</b> y su <b>expediente clínico</b>.</p>
        </div>
        <p class="guest-token-note">Código de enlace mágico: <code>${escapeHtml(magicToken.slice(0, 12))}…</code></p>
      </div>
    `;
  }

  async function requestGuestOtp({ correo, nombre, recaptchaToken, website, statusEl, btnEl }) {
    if (!correo || !correo.includes('@')) {
      statusEl.textContent = 'Ingresa un correo electrónico válido primero.';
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
      if (!resp.ok || json?.code !== 1) {
        statusEl.textContent = json?.message || 'No se pudo enviar el código.';
        statusEl.className = 'guest-inline-msg error';
        return false;
      }
      statusEl.textContent = '✅ Código enviado a tu correo (revisa bandeja o spam).';
      statusEl.className = 'guest-inline-msg ok';
      return true;
    } catch (_) {
      statusEl.textContent = 'Error de conexión al enviar el código.';
      statusEl.className = 'guest-inline-msg error';
      return false;
    } finally {
      btnEl.disabled = false;
      btnEl.textContent = origText;
    }
  }

  /* ========================================================================
     1. COMPRA PICK-UP COMO GUEST
     ======================================================================== */
  async function openPickupCheckout(product) {
    await loadRecaptchaConfig();

    const variantes = Array.isArray(product.variantes) ? product.variantes : [];
    const hasVariants = !!product.tieneVariantes && variantes.length > 0;
    let selectedVariant = hasVariants ? (variantes.find((v) => v.existencia > 0) || variantes[0]) : null;
    let qty = 1;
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

    const html = `
      <div class="guest-modal-header">
        <div>
          <span class="guest-pill-badge">Click &amp; Collect • Invitado</span>
          <h3>Comprar o apartar producto</h3>
        </div>
        <button type="button" class="dir-detail-close js-guest-modal-close" aria-label="Cerrar">✕</button>
      </div>
      <div class="guest-modal-body">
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
                <button type="button" id="guestQtyMinus">−</button>
                <span id="guestQtyVal">1</span>
                <button type="button" id="guestQtyPlus">+</button>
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
              <input type="tel" id="gpTelefono" required maxlength="40" placeholder="Ej. 5555-1234" />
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
            <input type="text" id="gpOtpInput" maxlength="6" inputmode="numeric" placeholder="Código de 6 dígitos" />
            <div class="guest-inline-msg" id="gpOtpStatus"></div>
          </div>

          <div class="recaptcha-box hidden" id="gpRecaptchaContainer"></div>
          <div class="guest-inline-msg" id="gpFormStatus"></div>

          <button type="submit" class="btn btn-primary guest-btn-full" id="gpSubmitBtn">💳 Ir a pagar en línea</button>
        </form>
      </div>
    `;

    openModalHtml(html);
    await renderRecaptchaInto('gpRecaptchaContainer');

    const updatePrice = () => {
      const unit = selectedVariant ? Number(selectedVariant.precio || 0) : Number(product.precio || 0);
      const el = document.getElementById('guestLivePrice');
      if (el) el.textContent = `Q${(unit * qty).toFixed(2)}`;
      const qEl = document.getElementById('guestQtyVal');
      if (qEl) qEl.textContent = String(qty);
    };
    updatePrice();

    document.querySelectorAll('#guestVariantChips .guest-var-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedVariant = variantes[Number(btn.dataset.varIdx)];
        document.querySelectorAll('#guestVariantChips .guest-var-chip').forEach((b) => b.classList.toggle('active', b === btn));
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
    document.querySelectorAll('.guest-method-card').forEach((card) => {
      card.addEventListener('click', () => {
        paymentMethod = card.dataset.method;
        document.querySelectorAll('.guest-method-card').forEach((c) => c.classList.toggle('active', c === card));
        if (paymentMethod === 'PagoEnTienda') {
          otpBox?.classList.remove('hidden');
          if (submitBtn) submitBtn.textContent = '🏪 Apartar pedido en tienda';
        } else {
          otpBox?.classList.add('hidden');
          if (submitBtn) submitBtn.textContent = '💳 Ir a pagar en línea';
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
      const nit = document.getElementById('gpNit')?.value.trim() || 'CF';
      const otpCodigo = document.getElementById('gpOtpInput')?.value.trim();
      const website = document.getElementById('guestPickupWebsite')?.value;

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
            recaptchaToken: getRecaptchaToken(),
            website,
            successUrl: trackingBase,
            cancelUrl: trackingBase
          })
        });

        const json = await resp.json();
        if (!resp.ok || json?.code !== 1 || !json?.data) {
          statusEl.textContent = json?.message || 'No se pudo procesar tu pedido.';
          statusEl.className = 'guest-inline-msg error';
          submitBtn.disabled = false;
          submitBtn.textContent = origLabel;
          return;
        }

        const d = json.data;
        const localTracking = `mi-reserva.html?token=${encodeURIComponent(d.magicToken)}`;
        openModalHtml(buildSuccessHtml({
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
          checkoutUrl: d.checkoutUrl
        }));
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
     2. RESERVACIÓN DE CITA COMO GUEST (STEPPER 3 PASOS)
     ======================================================================== */
  async function openBookingModal(branch) {
    if (!branch || !branch.publicId) {
      showToast('Selecciona una sucursal primero.');
      return;
    }
    await loadRecaptchaConfig();

    const todayStr = new Date().toISOString().slice(0, 10);
    let servicios = [];
    let selectedServicios = new Set();
    let selectedSlot = null;
    let currentStep = 1;

    const html = `
      <div class="guest-modal-header">
        <div>
          <span class="guest-pill-badge">Reserva de Cita • Invitado</span>
          <h3>${escapeHtml(branch.nombre || 'Sucursal')}</h3>
        </div>
        <button type="button" class="dir-detail-close js-guest-modal-close" aria-label="Cerrar">✕</button>
      </div>
      <div class="guest-modal-body">
        <div class="guest-stepper-bar">
          <span class="guest-step-pill active" data-step="1">1. Servicio y Hora</span>
          <span class="guest-step-pill" data-step="2">2. Tus Datos</span>
          <span class="guest-step-pill" data-step="3">3. Confirmar</span>
        </div>

        <div id="gbStep1" class="guest-step-panel active">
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
              <input type="tel" id="gbTelefono" maxlength="40" placeholder="Ej. 5511-2233" />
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
            <label for="gbNotas">Motivo o notas adicionales (opcional)</label>
            <textarea id="gbNotas" rows="2" maxlength="400" placeholder="Ej. Vacuna anual / baño"></textarea>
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
          <div class="guest-otp-box">
            <div class="guest-otp-head">
              <span>🔐 Confirma tu correo para evitar spam</span>
              <button type="button" class="btn btn-glass-purple guest-otp-btn" id="gbSendOtpBtn">Enviar código</button>
            </div>
            <input type="text" id="gbOtpInput" maxlength="6" inputmode="numeric" placeholder="Código de 6 dígitos" />
            <div class="guest-inline-msg" id="gbOtpStatus"></div>
          </div>
          <div class="guest-inline-msg" id="gbStep3Msg"></div>
          <div class="guest-nav-btns">
            <button type="button" class="btn btn-glass-purple" id="gbBack2Btn">← Atrás</button>
            <button type="button" class="btn btn-primary" id="gbConfirmBtn">✅ Confirmar cita</button>
          </div>
        </div>
      </div>
    `;

    openModalHtml(html);

    const setStep = async (step) => {
      currentStep = step;
      document.querySelectorAll('.guest-step-pill').forEach((p) => {
        p.classList.toggle('active', Number(p.dataset.step) === step);
      });
      document.querySelectorAll('.guest-step-panel').forEach((panel, idx) => {
        panel.classList.toggle('active', idx + 1 === step);
      });
      if (step === 3) {
        await renderRecaptchaInto('gbRecaptchaContainer');
      }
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
      if (!otp) {
        msg.textContent = 'Ingresa el código de 6 dígitos enviado a tu correo.';
        msg.className = 'guest-inline-msg error';
        return;
      }

      btn.disabled = true;
      btn.textContent = 'Reservando...';
      msg.textContent = '';

      try {
        const api = await getApiBase();
        const fechaStr = document.getElementById('gbDate')?.value;
        const fechaHora = `${fechaStr}T${selectedSlot}:00`;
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
            notas: document.getElementById('gbNotas')?.value.trim(),
            otpCodigo: otp,
            recaptchaToken: getRecaptchaToken(),
            website: document.getElementById('gbWebsite')?.value
          })
        });

        const json = await resp.json();
        if (!resp.ok || json?.code !== 1 || !json?.data) {
          msg.textContent = json?.message || 'No se pudo completar la reserva.';
          msg.className = 'guest-inline-msg error';
          btn.disabled = false;
          btn.textContent = '✅ Confirmar cita';
          return;
        }

        const d = json.data;
        const localTracking = `mi-reserva.html?token=${encodeURIComponent(d.magicToken)}`;
        openModalHtml(buildSuccessHtml({
          badge: 'Cita Reservada',
          title: '¡Tu cita está registrada!',
          subtitle: 'La clínica ya recibió tu solicitud. Puedes consultar su estado en cualquier momento.',
          rows: [
            { label: 'Sucursal', value: branch.nombre },
            { label: 'Fecha y Hora', value: `${fechaStr} ${selectedSlot}` },
            { label: 'Costo estimado', value: `Q${Number(d.costoEstimado || 0).toFixed(2)}` },
            { label: 'Estado', value: d.estado }
          ],
          trackingUrl: localTracking,
          magicToken: d.magicToken
        }));
        showToast('¡Cita reservada exitosamente!');
      } catch (_) {
        msg.textContent = 'Error de conexión al confirmar la cita.';
        msg.className = 'guest-inline-msg error';
        btn.disabled = false;
        btn.textContent = '✅ Confirmar cita';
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

  window.FirulappGuest = {
    openPickupCheckout,
    openBookingModal,
    closeModal: closeGuestModal
  };

  document.addEventListener('DOMContentLoaded', initTrackingPage);
})();
