/**
 * Firulapp Web - Buscador Global de Productos en Tiendas (FEAT-081)
 * Consulta real a GET /api/Public/tienda/buscar sin datos quemados.
 */

(function () {
  async function resolveApiBase() {
    if (window.FirulappConfig && typeof window.FirulappConfig.getApiBase === 'function') {
      return window.FirulappConfig.getApiBase();
    }
    return window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
      ? 'http://localhost:5165/api'
      : 'https://vinicio973-001-site5.ftempurl.com/api';
  }

  document.addEventListener('DOMContentLoaded', () => {
    const grid = document.getElementById('globalStoreGrid');
    const searchInput = document.getElementById('globalStoreSearch');
    const chips = Array.from(document.querySelectorAll('[data-global-cat]'));
    const nearMeBtn = document.getElementById('globalStoreNearMeBtn');
    const countBadge = document.getElementById('globalStoreCountBadge');
    const sourceBadge = document.getElementById('globalStoreSourceBadge');

    if (!grid) return;

    let activeCategory = 'Todos';
    let searchTerm = '';
    let userCoords = null;
    let debounceTimer = null;

    function escapeHtml(str) {
      return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    async function fetchProducts() {
      if (sourceBadge) {
        sourceBadge.textContent = 'Buscando en tiendas reales...';
        sourceBadge.classList.remove('is-live');
      }
      grid.innerHTML = '<div class="dir-store-empty">Cargando productos disponibles...</div>';

      const params = new URLSearchParams();
      if (searchTerm) params.set('q', searchTerm);
      if (activeCategory && activeCategory !== 'Todos') params.set('categoria', activeCategory);
      if (userCoords) {
        params.set('lat', String(userCoords.lat));
        params.set('lon', String(userCoords.lng));
        params.set('radioKm', '50');
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);

      try {
        const apiBase = await resolveApiBase();
        const resp = await fetch(`${apiBase}/Public/tienda/buscar?${params.toString()}`, {
          signal: controller.signal
        });
        clearTimeout(timer);

        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const json = await resp.json();
        const items = Array.isArray(json?.data) ? json.data : [];

        if (sourceBadge) {
          sourceBadge.textContent = 'Catálogo en vivo';
          sourceBadge.classList.add('is-live');
        }
        renderProducts(items);
      } catch (_) {
        clearTimeout(timer);
        if (sourceBadge) {
          sourceBadge.textContent = 'Sin conexión con tienda en vivo';
          sourceBadge.classList.remove('is-live');
        }
        if (countBadge) countBadge.textContent = '0 productos';
        grid.innerHTML = `
          <div class="dir-empty" style="grid-column: 1 / -1;">
            <p>No se pudo consultar el catálogo de productos en vivo en este momento.</p>
            <button type="button" class="btn btn-teal" id="globalStoreRetryBtn">Reintentar</button>
          </div>
        `;
        const retryBtn = document.getElementById('globalStoreRetryBtn');
        if (retryBtn) retryBtn.addEventListener('click', fetchProducts);
      }
    }

    function renderProducts(items) {
      if (countBadge) {
        countBadge.textContent = `${items.length} ${items.length === 1 ? 'producto' : 'productos'}`;
      }

      if (items.length === 0) {
        grid.innerHTML = `
          <div class="dir-empty" style="grid-column: 1 / -1;">
            <p>No encontramos productos disponibles con esa búsqueda.</p>
            <button type="button" class="btn btn-glass-purple" id="globalStoreClearBtn">Ver todo el catálogo</button>
          </div>
        `;
        const clearBtn = document.getElementById('globalStoreClearBtn');
        if (clearBtn) {
          clearBtn.addEventListener('click', () => {
            searchTerm = '';
            activeCategory = 'Todos';
            if (searchInput) searchInput.value = '';
            chips.forEach((c) => c.classList.toggle('active', c.dataset.globalCat === 'Todos'));
            fetchProducts();
          });
        }
        return;
      }

      grid.innerHTML = items
        .map((p, idx) => {
          const imgHtml = p.imagenUrl
            ? `<img src="${escapeHtml(p.imagenUrl)}" alt="${escapeHtml(p.nombre)}" loading="lazy" />`
            : '<div class="dir-store-placeholder">🐾</div>';
          const dispBadge = p.disponible
            ? '<span class="dir-store-stock ok">Disponible</span>'
            : '<span class="dir-store-stock out">Agotado</span>';
          const distPill =
            typeof p.distanciaKm === 'number'
              ? `<span class="dir-dist-pill">a ${p.distanciaKm.toFixed(1)} km</span>`
              : '';
          const priceStr = p.tieneVariantes && typeof p.precioMinimo === 'number'
            ? `Desde Q${Number(p.precioMinimo).toFixed(2)} • ${(p.variantes || []).length} opciones`
            : `Q${Number(p.precio || 0).toFixed(2)}`;
          const variantsChips = p.tieneVariantes && Array.isArray(p.variantes) && p.variantes.length
            ? `<div class="dir-store-variants">${p.variantes.slice(0, 4).map((v) => `<span class="dir-badge">${escapeHtml(v.nombreVariante)}</span>`).join('')}</div>`
            : '';
          const mapHref = `explorar.html?sucursal=${encodeURIComponent(p.sucursalPublicId || '')}`;

          return `
            <article class="store-global-card is-clickable js-product-detail-card" data-idx="${idx}" tabindex="0" role="link" aria-label="Ver detalle de ${escapeHtml(p.nombre)}">
              <div class="store-global-top">
                <div class="dir-store-thumb">${imgHtml}</div>
                <div class="store-global-head">
                  <div class="dir-store-top">
                    <span class="dir-badge">${escapeHtml(p.categoria || 'Tienda')}</span>
                    ${dispBadge}
                  </div>
                  <h3>${escapeHtml(p.nombre)}</h3>
                  <strong class="dir-store-price">${priceStr}</strong>
                </div>
              </div>

              ${variantsChips}
              ${p.descripcion ? `<p class="dir-store-desc">${escapeHtml(p.descripcion)}</p>` : ''}

              <div class="store-global-seller">
                <div>
                  <strong>🏢 ${escapeHtml(p.nombreEmpresa || 'Veterinaria Afiliada')}</strong>
                  <span>Sede: ${escapeHtml(p.nombreSucursal || '')}</span>
                  ${p.direccionSucursal ? `<small>📍 ${escapeHtml(p.direccionSucursal)}</small>` : ''}
                </div>
                ${distPill}
              </div>

              <div class="dir-card-actions">
                <button type="button" class="dir-card-detail-btn js-store-map-btn js-no-card-nav" data-idx="${idx}">🗺️ Ver en mapa</button>
                <button type="button" class="dir-card-detail-btn store js-guest-buy-btn js-no-card-nav" data-idx="${idx}" ${!p.disponible ? 'disabled' : ''}>🛒 Comprar / Apartar</button>
              </div>
            </article>
          `;
        })
        .join('');

      grid.querySelectorAll('.js-product-detail-card').forEach((card) => {
        const openDetail = (e) => {
          if (e.target && e.target.closest('.js-no-card-nav')) return;
          const item = items[Number(card.dataset.idx)];
          if (item && window.FirulappGuest && typeof window.FirulappGuest.openProductDetail === 'function') {
            window.FirulappGuest.openProductDetail(item, { from: 'tienda' });
          }
        };
        card.addEventListener('click', openDetail);
        card.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openDetail(e);
          }
        });
      });

      grid.querySelectorAll('.js-store-map-btn').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const item = items[Number(btn.dataset.idx)];
          if (item && window.FirulappGuest && typeof window.FirulappGuest.openBranchMapModal === 'function') {
            window.FirulappGuest.openBranchMapModal({
              sucursalPublicId: item.sucursalPublicId,
              nombreEmpresa: item.nombreEmpresa,
              nombreSucursal: item.nombreSucursal,
              direccionSucursal: item.direccionSucursal,
              latitud: item.latitudSucursal,
              longitud: item.longitudSucursal,
              distanciaKm: item.distanciaKm
            });
          }
        });
      });

      grid.querySelectorAll('.js-guest-buy-btn').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const item = items[Number(btn.dataset.idx)];
          if (item && window.FirulappGuest) {
            window.FirulappGuest.openPickupCheckout(item, { from: 'tienda' });
          }
        });
      });
    }

    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        searchTerm = e.target.value.trim();
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(fetchProducts, 300);
      });
    }

    chips.forEach((chip) => {
      chip.addEventListener('click', () => {
        activeCategory = chip.dataset.globalCat || 'Todos';
        chips.forEach((c) => c.classList.toggle('active', c === chip));
        fetchProducts();
      });
    });

    if (nearMeBtn) {
      nearMeBtn.addEventListener('click', () => {
        if (!navigator.geolocation) return;
        nearMeBtn.disabled = true;
        nearMeBtn.textContent = 'Ubicando...';
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            userCoords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
            nearMeBtn.disabled = false;
            nearMeBtn.textContent = '📍 Cerca de mí';
            fetchProducts();
          },
          () => {
            nearMeBtn.disabled = false;
            nearMeBtn.textContent = '📍 Cerca de mí';
          },
          { enableHighAccuracy: true, timeout: 7000 }
        );
      });
    }

    fetchProducts();
  });
})();
