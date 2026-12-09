/**
 * Firulapp Web - Directorio Público e Indexador con Mapa Interactivo (FEAT-081)
 * MapLibre GL JS + OpenFreeMap (100% gratuito, sin API Key)
 * Marcadores con identidad visual exacta de Firulapp (myMap.dart)
 */

(function () {
  const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';
  const DEFAULT_CENTER = [-90.5133, 14.6099]; // Ciudad de Guatemala
  const DEFAULT_ZOOM = 12.2;

  async function resolveApiBase() {
    if (window.FirulappConfig && typeof window.FirulappConfig.getApiBase === 'function') {
      return window.FirulappConfig.getApiBase();
    }
    return window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
      ? 'http://localhost:5165/api'
      : 'https://vinicio973-001-site5.ftempurl.com/api';
  }

  // SVGs fieles a los iconos de Flutter (myMap.dart)
  const MARKER_ICONS = {
    veterinaria:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="4.5" cy="9.5" r="2.2"/><circle cx="9" cy="5.5" r="2.2"/><circle cx="15" cy="5.5" r="2.2"/><circle cx="19.5" cy="9.5" r="2.2"/><path d="M17.34 14.86c-.87-1.02-1.6-1.89-2.48-2.91-.46-.54-1.05-1.08-1.75-1.32-.11-.04-.22-.07-.33-.09-.25-.04-.52-.04-.78-.04s-.53 0-.79.05c-.11.02-.22.05-.33.09-.7.24-1.28.78-1.75 1.32-.87 1.02-1.6 1.89-2.48 2.91-1.31 1.31-2.92 2.76-2.62 4.79.29 1.02 1.02 2.03 2.33 2.32.73.15 3.06-.44 5.54-.44h.18c2.48 0 4.81.58 5.54.44 1.31-.29 2.04-1.31 2.33-2.32.31-2.04-1.3-3.49-2.61-4.8z"/></svg>',
    grooming:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.64 7.64c.23-.5.36-1.05.36-1.64 0-2.21-1.79-4-4-4S2 3.79 2 6s1.79 4 4 4c.59 0 1.14-.13 1.64-.36L10 12l-2.36 2.36C7.14 14.13 6.59 14 6 14c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4c0-.59-.13-1.14-.36-1.64L12 14l7 7h3v-1L9.64 7.64zM6 8c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm0 12c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm6-7.5c-.28 0-.5-.22-.5-.5s.22-.5.5-.5.5.22.5.5-.22.5-.5.5zM19 3l-6 6 2 2 7-7V3h-3z"/></svg>',
    paseador:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 5.5c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zM9.8 8.9L7 23h2.1l1.8-8 2.1 2v6h2v-7.5l-2.1-2 .6-3C14.8 12 16.8 13 19 13v-2c-1.9 0-3.5-1-4.3-2.4l-1-1.6c-.4-.6-1-1-1.7-1-.3 0-.5.1-.8.1L6 8.3V13h2V9.6l1.8-.7"/></svg>',
    hotel:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 13c1.66 0 3-1.34 3-3S8.66 7 7 7s-3 1.34-3 3 1.34 3 3 3zm12-6h-8v7H3V5H1v15h2v-3h18v3h2v-9c0-2.21-1.79-4-4-4z"/></svg>'
  };

  document.addEventListener('DOMContentLoaded', () => {
    const mapContainer = document.getElementById('firulappDirectoryMap');
    const listContainer = document.getElementById('directoryList');
    const searchInput = document.getElementById('directorySearch');
    const filterChips = Array.from(document.querySelectorAll('.dir-chip'));
    const nearMeBtn = document.getElementById('directoryNearMeBtn');
    const resetViewBtn = document.getElementById('directoryResetMapBtn');
    const sourceBadge = document.getElementById('directorySourceBadge');
    const countBadge = document.getElementById('directoryCountBadge');
    const glassSummary = document.getElementById('directoryGlassSummary');

    // Elementos del Modal Detalle Completo (estilo original Firulapp)
    const detailModal = document.getElementById('directoryDetailModal');
    const detailCloseBtn = document.getElementById('detailModalCloseBtn');
    const detailCompanyName = document.getElementById('detailCompanyName');
    const detailBranchTitle = document.getElementById('detailBranchTitle');
    const detailBadges = document.getElementById('detailBadges');
    const detailInfoGrid = document.getElementById('detailInfoGrid');
    const detailServicesList = document.getElementById('detailServicesList');
    const detailDirectionsBtn = document.getElementById('detailDirectionsBtn');
    const detailBookAppBtn = document.getElementById('detailBookAppBtn');
    const detailTabBtns = Array.from(document.querySelectorAll('.dir-detail-tab'));
    const detailTabInfo = document.getElementById('detailTabInfo');
    const detailTabTienda = document.getElementById('detailTabTienda');
    const detailStoreSearch = document.getElementById('detailStoreSearch');
    const detailStoreChips = Array.from(document.querySelectorAll('[data-store-cat]'));
    const detailStoreList = document.getElementById('detailStoreList');

    if (!mapContainer || !listContainer) return;

    let allBranches = [];
    let activeCategory = 'todos';
    let searchTerm = '';
    let selectedPublicId = null;
    let userCoords = null;
    let map = null;
    let markersById = new Map();
    let userMarker = null;
    let activePopup = null;

    // Estado de tienda en modal de detalle
    let currentDetailBranch = null;
    let currentStoreProducts = [];
    let storeCategory = 'Todos';
    let storeSearch = '';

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

    function escapeHtml(str) {
      return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function inferirCategoriasCliente(raw) {
      if (Array.isArray(raw.categorias) && raw.categorias.length) {
        return raw.categorias;
      }
      const servicios = Array.isArray(raw.servicios) ? raw.servicios : [];
      const texto = `${raw.nombre || ''} ${raw.nombreEmpresa || ''} ${servicios.join(' ')}`.toLowerCase();
      const cats = [];
      if (/vet|clínic|clinic|hospital|médic|medic|consulta|vacun|cirug/.test(texto)) cats.push('Veterinaria');
      if (/groom|baño|bano|estétic|estetic|corte|peluquer|spa/.test(texto)) cats.push('Grooming');
      if (/paseo|paseador|caminata|walker/.test(texto)) cats.push('Paseo');
      if (raw.tieneHotel || /hotel|hospedaje|guarder|pensión|pension/.test(texto)) cats.push('Hotel');
      if (cats.length === 0) cats.push('Veterinaria');
      return cats;
    }

    function normalizeBranch(raw) {
      const categorias = inferirCategoriasCliente(raw);
      const firstCat = (categorias[0] || 'veterinaria').toLowerCase();
      const inferredTipo =
        firstCat === 'grooming'
          ? 'grooming'
          : firstCat === 'paseo'
            ? 'paseador'
            : firstCat === 'hotel'
              ? 'hotel'
              : 'veterinaria';
      const tipo = (raw.tipoPrincipal || inferredTipo).toLowerCase();
      return {
        publicId: raw.publicId,
        nombre: raw.nombre || 'Sucursal Firulapp',
        nombreEmpresa: raw.nombreEmpresa || 'Veterinaria Afiliada',
        direccion: raw.direccion || 'Dirección disponible en Firulapp',
        telefono: raw.telefono || '',
        latitud: typeof raw.latitud === 'number' ? raw.latitud : parseFloat(raw.latitud),
        longitud: typeof raw.longitud === 'number' ? raw.longitud : parseFloat(raw.longitud),
        horario: raw.horario || '08:00 - 18:00',
        tieneEmergencias247: Boolean(raw.tieneEmergencias247),
        tieneHotel: Boolean(raw.tieneHotel),
        precioNocheHotel: Number(raw.precioNocheHotel || 0),
        ofreceRecogidaDomicilio: Boolean(raw.ofreceRecogidaDomicilio),
        tipoPrincipal: MARKER_ICONS[tipo] ? tipo : 'veterinaria',
        categorias,
        servicios: Array.isArray(raw.servicios) ? raw.servicios : []
      };
    }

    function getFilteredBranches() {
      let list = allBranches.filter((b) => {
        const matchesCat =
          activeCategory === 'todos' ||
          b.categorias.some((c) => c.toLowerCase().includes(activeCategory));

        if (!matchesCat) return false;

        if (!searchTerm) return true;
        const t = searchTerm.toLowerCase();
        return (
          b.nombre.toLowerCase().includes(t) ||
          b.nombreEmpresa.toLowerCase().includes(t) ||
          b.direccion.toLowerCase().includes(t) ||
          b.servicios.some((s) => s.toLowerCase().includes(t))
        );
      });

      if (userCoords) {
        list = list
          .map((b) => ({
            ...b,
            distanciaKm:
              Number.isFinite(b.latitud) && Number.isFinite(b.longitud)
                ? haversineKm(userCoords.lat, userCoords.lng, b.latitud, b.longitud)
                : null
          }))
          .sort((a, b) => (a.distanciaKm ?? 9999) - (b.distanciaKm ?? 9999));
      }

      return list;
    }

    function initMap() {
      if (typeof window.maplibregl === 'undefined') {
        mapContainer.innerHTML =
          '<div class="dir-map-fallback">No se pudo cargar MapLibre GL JS. Verifica tu conexión.</div>';
        return;
      }

      map = new window.maplibregl.Map({
        container: mapContainer,
        style: MAP_STYLE_URL,
        center: DEFAULT_CENTER,
        zoom: DEFAULT_ZOOM,
        attributionControl: true
      });

      map.addControl(new window.maplibregl.NavigationControl({ showCompass: false }), 'top-right');
      map.on('load', () => {
        renderAll();
      });
    }

    function createMarkerElement(branch, isSelected) {
      const wrapper = document.createElement('button');
      wrapper.type = 'button';
      wrapper.className = `firulapp-marker${isSelected ? ' is-selected' : ''}`;
      wrapper.setAttribute('aria-label', `${branch.nombre} (${branch.nombreEmpresa})`);

      const inner = document.createElement('span');
      inner.className = 'firulapp-marker-inner';

      const pin = document.createElement('span');
      pin.className = `firulapp-marker-pin type-${branch.tipoPrincipal}`;
      pin.innerHTML = MARKER_ICONS[branch.tipoPrincipal] || MARKER_ICONS.veterinaria;

      const label = document.createElement('span');
      label.className = 'firulapp-marker-label';
      label.textContent = branch.nombre;

      inner.appendChild(pin);
      inner.appendChild(label);
      wrapper.appendChild(inner);

      wrapper.addEventListener('click', (e) => {
        e.stopPropagation();
        selectBranch(branch.publicId, true);
      });

      return wrapper;
    }

    function renderGlassSummary(branch) {
      if (!glassSummary) return;
      if (!branch) {
        glassSummary.classList.add('hidden');
        glassSummary.innerHTML = '';
        return;
      }

      const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${branch.latitud},${branch.longitud}`;
      const catsHtml = branch.categorias
        .slice(0, 3)
        .map((c) => `<span class="dir-glass-badge">${escapeHtml(c)}</span>`)
        .join('');

      glassSummary.innerHTML = `
        <div class="dir-glass-head">
          <div class="dir-glass-titles">
            <span class="dir-glass-company">🏢 ${escapeHtml(branch.nombreEmpresa)}</span>
            <strong class="dir-glass-branch">Sede: ${escapeHtml(branch.nombre)}</strong>
          </div>
          <button type="button" class="dir-glass-close" id="dirGlassCloseBtn" aria-label="Cerrar resumen">✕</button>
        </div>
        <div class="dir-glass-badges">${catsHtml}</div>
        <p class="dir-glass-meta">📍 ${escapeHtml(branch.direccion)} • 🕒 ${escapeHtml(branch.horario)}</p>
        <div class="dir-glass-actions">
          <a href="${mapsUrl}" target="_blank" rel="noopener noreferrer" class="dir-glass-link" onclick="event.stopPropagation()">Cómo llegar</a>
          <button type="button" class="dir-glass-cta" id="dirGlassOpenDetailBtn">Ver perfil y tienda →</button>
        </div>
      `;

      glassSummary.classList.remove('hidden');

      const closeBtn = document.getElementById('dirGlassCloseBtn');
      if (closeBtn) {
        closeBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          selectedPublicId = null;
          renderGlassSummary(null);
          renderAll();
        });
      }

      const openDetailBtn = document.getElementById('dirGlassOpenDetailBtn');
      if (openDetailBtn) {
        openDetailBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          openBranchDetailModal(branch, 'info');
        });
      }

      glassSummary.onclick = () => openBranchDetailModal(branch, 'info');
    }

    function switchDetailTab(tabName) {
      detailTabBtns.forEach((btn) => {
        const isActive = btn.dataset.tab === tabName;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-selected', String(isActive));
      });
      if (detailTabInfo) detailTabInfo.classList.toggle('active', tabName === 'info');
      if (detailTabTienda) detailTabTienda.classList.toggle('active', tabName === 'tienda');
    }

    function renderStoreProducts() {
      if (!detailStoreList) return;

      const filtered = currentStoreProducts.filter((p) => {
        const catOk =
          storeCategory === 'Todos' ||
          (p.categoria || '').toLowerCase().includes(storeCategory.toLowerCase());
        if (!catOk) return false;
        if (!storeSearch) return true;
        const term = storeSearch.toLowerCase();
        return (
          (p.nombre || '').toLowerCase().includes(term) ||
          (p.descripcion || '').toLowerCase().includes(term) ||
          (p.categoria || '').toLowerCase().includes(term)
        );
      });

      if (filtered.length === 0) {
        detailStoreList.innerHTML =
          '<p class="dir-store-empty">No encontramos productos con ese filtro en esta sucursal.</p>';
        return;
      }

      detailStoreList.innerHTML = filtered
        .map((p, idx) => {
          const imgHtml = p.imagenUrl
            ? `<img src="${escapeHtml(p.imagenUrl)}" alt="${escapeHtml(p.nombre)}" loading="lazy" />`
            : '<div class="dir-store-placeholder">🐾</div>';
          const dispBadge = p.disponible
            ? '<span class="dir-store-stock ok">Disponible</span>'
            : '<span class="dir-store-stock out">Agotado</span>';
          const priceStr = `Q${Number(p.precio || 0).toFixed(2)}`;

          return `
            <article class="dir-store-card is-clickable js-branch-product-card" data-idx="${idx}" tabindex="0" role="link" aria-label="Ver detalle de ${escapeHtml(p.nombre)}">
              <div class="dir-store-thumb">${imgHtml}</div>
              <div class="dir-store-info">
                <div class="dir-store-top">
                  <span class="dir-badge">${escapeHtml(p.categoria || 'Tienda')}</span>
                  ${dispBadge}
                </div>
                <h5>${escapeHtml(p.nombre)}</h5>
                ${p.descripcion ? `<p class="dir-store-desc">${escapeHtml(p.descripcion)}</p>` : ''}
                <div class="dir-store-bottom">
                  <strong class="dir-store-price">${priceStr}</strong>
                  <button type="button" class="dir-store-cta js-guest-branch-buy" data-idx="${idx}" ${!p.disponible ? 'disabled' : ''}>🛒 Comprar / Apartar</button>
                </div>
              </div>
            </article>
          `;
        })
        .join('');

      detailStoreList.querySelectorAll('.js-branch-product-card').forEach((card) => {
        const openDetail = (e) => {
          if (e.target && e.target.closest('.js-guest-branch-buy')) return;
          const item = filtered[Number(card.dataset.idx)];
          if (item && currentDetailBranch && window.FirulappGuest && typeof window.FirulappGuest.openProductDetail === 'function') {
            closeBranchDetailModal();
            window.FirulappGuest.openProductDetail({
              ...item,
              sucursalPublicId: currentDetailBranch.publicId,
              nombreSucursal: currentDetailBranch.nombre,
              nombreEmpresa: currentDetailBranch.nombreEmpresa
            }, { from: 'explorar' });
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

      detailStoreList.querySelectorAll('.js-guest-branch-buy').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const item = filtered[Number(btn.dataset.idx)];
          if (item && currentDetailBranch && window.FirulappGuest) {
            closeBranchDetailModal();
            window.FirulappGuest.openPickupCheckout({
              ...item,
              sucursalPublicId: currentDetailBranch.publicId,
              nombreSucursal: currentDetailBranch.nombre,
              nombreEmpresa: currentDetailBranch.nombreEmpresa
            }, { from: 'explorar' });
          }
        });
      });
    }

    async function loadBranchStore(branch) {
      if (!detailStoreList) return;
      detailStoreList.innerHTML = '<p class="dir-store-empty">Cargando catálogo de tienda...</p>';

      try {
        const apiBase = await resolveApiBase();
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 7000);
        const resp = await fetch(`${apiBase}/Public/directorio/${encodeURIComponent(branch.publicId)}/tienda`, {
          signal: controller.signal
        });
        clearTimeout(timer);
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const json = await resp.json();
        currentStoreProducts = Array.isArray(json?.data) ? json.data : [];

        if (currentStoreProducts.length === 0) {
          detailStoreList.innerHTML =
            '<p class="dir-store-empty">Esta sucursal aún no tiene productos publicados en su tienda.</p>';
          return;
        }
        renderStoreProducts();
      } catch (_) {
        currentStoreProducts = [];
        detailStoreList.innerHTML =
          '<p class="dir-store-empty">No se pudo cargar la tienda en este momento. Intenta de nuevo en unos segundos.</p>';
      }
    }

    function openBranchDetailModal(branch, initialTab = 'info') {
      if (!detailModal || !branch) return;
      currentDetailBranch = branch;
      storeCategory = 'Todos';
      storeSearch = '';
      if (detailStoreSearch) detailStoreSearch.value = '';
      detailStoreChips.forEach((c) => c.classList.toggle('active', c.dataset.storeCat === 'Todos'));

      if (detailCompanyName) detailCompanyName.textContent = branch.nombreEmpresa;
      if (detailBranchTitle) detailBranchTitle.textContent = `Sede: ${branch.nombre}`;

      if (detailBadges) {
        const badges = [
          ...branch.categorias.map((c) => `<span class="dir-detail-badge">${escapeHtml(c)}</span>`),
          branch.tieneEmergencias247 ? '<span class="dir-detail-badge urgent">24/7 Urgencias</span>' : '',
          branch.ofreceRecogidaDomicilio ? '<span class="dir-detail-badge">🚗 Recogida a domicilio</span>' : ''
        ].join('');
        detailBadges.innerHTML = badges;
      }

      if (detailInfoGrid) {
        const hotelLine = branch.tieneHotel
          ? `<div class="dir-info-item"><strong>🏨 Hotel / Hospedaje</strong><span>Tarifa base: Q${Number(branch.precioNocheHotel || 0).toFixed(2)} / noche</span></div>`
          : '';
        const telLine = branch.telefono
          ? `<div class="dir-info-item"><strong>📞 Teléfono</strong><span>${escapeHtml(branch.telefono)}</span></div>`
          : '';

        detailInfoGrid.innerHTML = `
          <div class="dir-info-item"><strong>📍 Dirección</strong><span>${escapeHtml(branch.direccion)}</span></div>
          <div class="dir-info-item"><strong>🕒 Horario</strong><span>${escapeHtml(branch.horario)}</span></div>
          ${telLine}
          ${hotelLine}
        `;
      }

      if (detailServicesList) {
        detailServicesList.innerHTML = branch.servicios.length
          ? branch.servicios.map((s) => `<span class="dir-service-chip">✓ ${escapeHtml(s)}</span>`).join('')
          : '<span class="dir-service-chip">Consulta de disponibilidad en Firulapp</span>';
      }

      if (detailDirectionsBtn) {
        detailDirectionsBtn.href = `https://www.google.com/maps/search/?api=1&query=${branch.latitud},${branch.longitud}`;
      }

      switchDetailTab(initialTab);
      detailModal.classList.remove('hidden');
      document.body.style.overflow = 'hidden';
      loadBranchStore(branch);
    }

    function closeBranchDetailModal() {
      if (!detailModal) return;
      detailModal.classList.add('hidden');
      document.body.style.overflow = '';
    }

    function openPopupForBranch(branch) {
      renderGlassSummary(branch);
    }

    function renderMarkers(branches) {
      if (!map) return;

      markersById.forEach((marker) => marker.remove());
      markersById.clear();

      const validBounds = [];

      branches.forEach((b) => {
        if (!Number.isFinite(b.latitud) || !Number.isFinite(b.longitud)) return;
        const isSelected = b.publicId === selectedPublicId;
        const el = createMarkerElement(b, isSelected);
        const marker = new window.maplibregl.Marker({ element: el, anchor: 'bottom' })
          .setLngLat([b.longitud, b.latitud])
          .addTo(map);

        markersById.set(b.publicId, marker);
        validBounds.push([b.longitud, b.latitud]);
      });

      if (validBounds.length > 0 && !selectedPublicId) {
        if (validBounds.length === 1) {
          map.flyTo({ center: validBounds[0], zoom: 14, duration: 500 });
        } else {
          const bounds = validBounds.reduce(
            (acc, coord) => acc.extend(coord),
            new window.maplibregl.LngLatBounds(validBounds[0], validBounds[0])
          );
          map.fitBounds(bounds, { padding: 64, maxZoom: 14.2, duration: 500 });
        }
      }
    }

    function renderCards(branches) {
      if (countBadge) {
        countBadge.textContent = `${branches.length} ${branches.length === 1 ? 'lugar' : 'lugares'}`;
      }

      if (branches.length === 0) {
        listContainer.innerHTML = `
          <div class="dir-empty">
            <p>No encontramos veterinarias o servicios con ese filtro.</p>
            <button type="button" class="btn btn-glass" id="dirClearFiltersBtn">Ver todos</button>
          </div>
        `;
        const clearBtn = document.getElementById('dirClearFiltersBtn');
        if (clearBtn) {
          clearBtn.addEventListener('click', () => {
            activeCategory = 'todos';
            searchTerm = '';
            if (searchInput) searchInput.value = '';
            filterChips.forEach((c) => c.classList.toggle('active', c.dataset.cat === 'todos'));
            renderAll();
          });
        }
        return;
      }

      listContainer.innerHTML = branches
        .map((b) => {
          const isSelected = b.publicId === selectedPublicId;
          const distTag =
            typeof b.distanciaKm === 'number'
              ? `<span class="dir-dist-pill">a ${b.distanciaKm.toFixed(1)} km</span>`
              : '';
          const urgentTag = b.tieneEmergencias247
            ? '<span class="dir-badge urgent">24/7</span>'
            : '';
          const hotelTag = b.tieneHotel
            ? '<span class="dir-badge hotel">Hotel</span>'
            : '';
          const catsHtml = b.categorias
            .map((c) => `<span class="dir-badge">${escapeHtml(c)}</span>`)
            .join('');
          const servicesPreview = b.servicios.slice(0, 3).map(escapeHtml).join(' • ');

          return `
            <article class="dir-card${isSelected ? ' is-selected' : ''}" data-id="${escapeHtml(b.publicId)}">
              <div class="dir-card-head">
                <div>
                  <h3>${escapeHtml(b.nombre)}</h3>
                  <span class="dir-company">${escapeHtml(b.nombreEmpresa)}</span>
                </div>
                ${distTag}
              </div>
              <div class="dir-badges-row">
                ${catsHtml}${urgentTag}${hotelTag}
              </div>
              <p class="dir-meta">📍 ${escapeHtml(b.direccion)}</p>
              <p class="dir-meta">🕒 ${escapeHtml(b.horario)}</p>
              ${servicesPreview ? `<p class="dir-services">${servicesPreview}</p>` : ''}
              <div class="dir-card-actions">
                <button type="button" class="dir-card-detail-btn" data-id="${escapeHtml(b.publicId)}" data-open-tab="info">Ver detalle</button>
                <button type="button" class="dir-card-detail-btn store" data-id="${escapeHtml(b.publicId)}" data-open-tab="tienda">🛍️ Ver tienda</button>
              </div>
            </article>
          `;
        })
        .join('');

      listContainer.querySelectorAll('.dir-card').forEach((card) => {
        card.addEventListener('click', () => {
          selectBranch(card.dataset.id, true);
        });
      });

      listContainer.querySelectorAll('.dir-card-detail-btn').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const branch = allBranches.find((b) => b.publicId === btn.dataset.id);
          if (branch) openBranchDetailModal(branch, btn.dataset.openTab || 'info');
        });
      });
    }

    function selectBranch(publicId, flyToPin) {
      selectedPublicId = publicId;
      const branches = getFilteredBranches();
      const target = branches.find((b) => b.publicId === publicId) || allBranches.find((b) => b.publicId === publicId);

      renderCards(branches);
      renderMarkers(branches);

      if (target && map && flyToPin && Number.isFinite(target.latitud) && Number.isFinite(target.longitud)) {
        map.flyTo({ center: [target.longitud, target.latitud], zoom: 14.5, duration: 550 });
        openPopupForBranch(target);
      }
    }

    function renderAll() {
      const branches = getFilteredBranches();
      renderCards(branches);
      renderMarkers(branches);
    }

    async function fetchDirectoryEndpoint(path) {
      const apiBase = await resolveApiBase();
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        const resp = await fetch(`${apiBase}${path}`, { signal: controller.signal });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const json = await resp.json();
        const items = Array.isArray(json?.data) ? json.data : [];
        return items
          .map(normalizeBranch)
          .filter((b) => Number.isFinite(b.latitud) && Number.isFinite(b.longitud));
      } finally {
        clearTimeout(timer);
      }
    }

    async function loadDirectory() {
      if (sourceBadge) {
        sourceBadge.textContent = 'Cargando directorio real...';
        sourceBadge.classList.remove('is-live');
      }

      try {
        let validItems = [];
        try {
          validItems = await fetchDirectoryEndpoint('/Public/directorio');
        } catch (_) {
          // Respaldo con endpoint real de sucursales activas si /Public/directorio aún no está actualizado
          validItems = await fetchDirectoryEndpoint('/Cita/sucursales');
        }

        allBranches = validItems;
        if (sourceBadge) {
          sourceBadge.textContent = 'Directorio en vivo';
          sourceBadge.classList.add('is-live');
        }
        renderAll();

        const urlParams = new URLSearchParams(window.location.search);
        const targetSucursal = urlParams.get('sucursal');
        if (targetSucursal) {
          const found = allBranches.find((b) => String(b.publicId).toLowerCase() === targetSucursal.toLowerCase());
          if (found) {
            setTimeout(() => selectBranch(found.publicId, true), 350);
          }
        }
      } catch (_) {
        allBranches = [];
        if (sourceBadge) {
          sourceBadge.textContent = 'Sin conexión con el servidor';
          sourceBadge.classList.remove('is-live');
        }
        if (countBadge) countBadge.textContent = '0 lugares';
        listContainer.innerHTML = `
          <div class="dir-empty">
            <p>No se pudieron obtener las sucursales en vivo de Firulapp.</p>
            <button type="button" class="btn btn-teal" id="dirRetryLoadBtn">Reintentar</button>
          </div>
        `;
        const retryBtn = document.getElementById('dirRetryLoadBtn');
        if (retryBtn) {
          retryBtn.addEventListener('click', loadDirectory);
        }
      }
    }

    filterChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        activeCategory = chip.dataset.cat || 'todos';
        selectedPublicId = null;
        if (activePopup) activePopup.remove();
        filterChips.forEach((c) => c.classList.toggle('active', c === chip));
        renderAll();
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        searchTerm = e.target.value.trim();
        selectedPublicId = null;
        if (activePopup) activePopup.remove();
        renderAll();
      });
    }

    if (nearMeBtn) {
      nearMeBtn.addEventListener('click', () => {
        if (!navigator.geolocation) return;
        nearMeBtn.disabled = true;
        nearMeBtn.textContent = 'Ubicando...';
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            userCoords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
            if (map) {
              if (userMarker) userMarker.remove();
              const el = document.createElement('div');
              el.className = 'firulapp-user-marker';
              el.title = 'Tu ubicación actual';
              userMarker = new window.maplibregl.Marker({ element: el })
                .setLngLat([userCoords.lng, userCoords.lat])
                .addTo(map);
              map.flyTo({ center: [userCoords.lng, userCoords.lat], zoom: 13.4, duration: 600 });
            }
            nearMeBtn.disabled = false;
            nearMeBtn.textContent = '📍 Cerca de mí';
            renderAll();
          },
          () => {
            nearMeBtn.disabled = false;
            nearMeBtn.textContent = '📍 Cerca de mí';
          },
          { enableHighAccuracy: true, timeout: 7000 }
        );
      });
    }

    if (resetViewBtn) {
      resetViewBtn.addEventListener('click', () => {
        selectedPublicId = null;
        if (activePopup) activePopup.remove();
        renderGlassSummary(null);
        renderAll();
      });
    }

    if (detailCloseBtn) {
      detailCloseBtn.addEventListener('click', closeBranchDetailModal);
    }

    if (detailModal) {
      detailModal.addEventListener('click', (e) => {
        if (e.target === detailModal) closeBranchDetailModal();
      });
    }

    if (detailBookAppBtn) {
      detailBookAppBtn.textContent = '📅 Reservar cita';
      detailBookAppBtn.addEventListener('click', (e) => {
        e.preventDefault();
        const branch = currentDetailBranch;
        closeBranchDetailModal();
        if (branch && window.FirulappGuest) {
          window.FirulappGuest.openBookingModal(branch);
        }
      });
    }

    detailTabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        switchDetailTab(btn.dataset.tab || 'info');
      });
    });

    if (detailStoreSearch) {
      detailStoreSearch.addEventListener('input', (e) => {
        storeSearch = e.target.value.trim();
        renderStoreProducts();
      });
    }

    detailStoreChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        storeCategory = chip.dataset.storeCat || 'Todos';
        detailStoreChips.forEach((c) => c.classList.toggle('active', c === chip));
        renderStoreProducts();
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && detailModal && !detailModal.classList.contains('hidden')) {
        closeBranchDetailModal();
      }
    });

    initMap();
    loadDirectory();
  });
})();
