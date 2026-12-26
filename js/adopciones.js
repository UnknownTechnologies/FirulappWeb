(function () {
  function getApiBase() {
    if (window.FirulappRemoteConfig && typeof window.FirulappRemoteConfig.getApiBaseUrl === 'function') {
      return window.FirulappRemoteConfig.getApiBaseUrl().replace(/\/+$/, '');
    }
    return 'https://api.firulapp.com/api';
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function buildWhatsAppUrl(rawPhone, petName) {
    var digits = String(rawPhone || '').replace(/[^0-9]/g, '');
    if (!digits) return '';
    var text = encodeURIComponent('Hola, vi a ' + (petName || 'esta mascota') + ' en adopción en Firulapp y me gustaría más información.');
    return 'https://wa.me/' + digits + '?text=' + text;
  }

  async function loadCatalogo() {
    var grid = document.getElementById('adopcionesGrid');
    if (!grid) return;

    var q = (document.getElementById('filterQuery')?.value || '').trim();
    var tipo = document.getElementById('filterTipo')?.value || '';
    var tamano = document.getElementById('filterTamano')?.value || '';
    var vacunado = document.getElementById('filterVacunado')?.checked ? 'true' : '';
    var esterilizado = document.getElementById('filterEsterilizado')?.checked ? 'true' : '';

    var params = new URLSearchParams();
    if (q) params.set('q', q);
    if (tipo) params.set('idTipoMascota', tipo);
    if (tamano) params.set('tamano', tamano);
    if (vacunado) params.set('vacunado', 'true');
    if (esterilizado) params.set('esterilizado', 'true');

    grid.innerHTML = '<p style="color:#6b7280;">Cargando mascotas en adopción...</p>';

    try {
      var res = await fetch(getApiBase() + '/Public/adopciones?' + params.toString());
      var json = await res.json();
      var data = json.data || json.Data || {};
      var items = data.items || data.Items || [];

      if (!items.length) {
        grid.innerHTML = '<p style="color:#6b7280;">No se encontraron mascotas en adopción con estos filtros.</p>';
        return;
      }

      grid.innerHTML = items.map(function (p) {
        var fotos = p.fotosUrls || p.FotosUrls || [];
        var img = fotos[0] || 'assets/logo_dog_face.png';
        var pubId = p.publicId || p.PublicId;
        var nombre = escapeHtml(p.nombreMascota || p.NombreMascota);
        var especie = escapeHtml(p.especieNombre || p.EspecieNombre || 'Mascota');
        var tam = escapeHtml(p.tamano || p.Tamano || '');
        var edad = p.edadMeses ?? p.EdadMeses ?? 0;
        var dep = escapeHtml(p.departamento || p.Departamento || 'Guatemala');
        var badge = (p.esRefugioVerificado || p.EsRefugioVerificado)
          ? '<span style="background:#e6f7f5;color:#0d9488;padding:2px 8px;border-radius:12px;font-size:11px;font-weight:700;">Refugio Verificado</span>'
          : '';
        var waRaw = p.contactoWhatsApp || p.ContactoWhatsApp || '';
        var waUrl = buildWhatsAppUrl(waRaw, p.nombreMascota || p.NombreMascota);
        var waBtn = waUrl
          ? '<a href="' + escapeHtml(waUrl) + '" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;justify-content:center;gap:6px;text-decoration:none;padding:9px 12px;border-radius:12px;background:#e7f9ee;color:#075e54;font-weight:700;font-size:13px;border:1px solid #a7f3d0;">WhatsApp: ' + escapeHtml(waRaw) + '</a>'
          : '';

        return '<article class="card" style="background:#fff;border-radius:18px;overflow:hidden;box-shadow:0 8px 24px rgba(17,24,39,0.06);display:flex;flex-direction:column;">' +
          '<img src="' + escapeHtml(img) + '" alt="' + nombre + '" style="width:100%;height:210px;object-fit:cover;">' +
          '<div style="padding:16px;flex:1;display:flex;flex-direction:column;gap:8px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
          '<h3 style="margin:0;font-size:18px;color:#2b124c;">' + nombre + '</h3>' + badge +
          '</div>' +
          '<p style="margin:0;font-size:13px;color:#6b7280;">' + especie + ' · ' + tam + ' · ' + edad + ' meses · ' + dep + '</p>' +
          waBtn +
          '<a href="adopcion.html?id=' + encodeURIComponent(pubId) + '" class="btn-primary" style="margin-top:auto;text-align:center;text-decoration:none;padding:10px 14px;border-radius:12px;">Ver ficha de adopción</a>' +
          '</div></article>';
      }).join('');
    } catch (e) {
      grid.innerHTML = '<p style="color:#dc2626;">No pudimos cargar el catálogo en este momento.</p>';
    }
  }

  async function loadDetalle() {
    var container = document.getElementById('adopcionDetalle');
    if (!container) return;

    var params = new URLSearchParams(window.location.search);
    var id = params.get('id');
    if (!id) {
      container.innerHTML = '<p>Publicación no especificada.</p>';
      return;
    }

    try {
      var res = await fetch(getApiBase() + '/Public/adopciones/' + encodeURIComponent(id));
      var json = await res.json();
      var p = json.data || json.Data;
      if (!p) {
        container.innerHTML = '<p>Esta publicación no está disponible.</p>';
        return;
      }

      var fotos = p.fotosUrls || p.FotosUrls || [];
      var img = fotos[0] || 'assets/logo_dog_face.png';
      var nombre = escapeHtml(p.nombreMascota || p.NombreMascota);
      var desc = escapeHtml(p.descripcion || p.Descripcion);
      var hist = escapeHtml(p.historia || p.Historia || '');
      var reqs = escapeHtml(p.requisitosAdopcion || p.RequisitosAdopcion || '');
      var pubNombre = escapeHtml(p.publicadorNombreVisible || p.PublicadorNombreVisible || 'Tutor Firulapp');
      var waRaw = p.contactoWhatsApp || p.ContactoWhatsApp || '';
      var waUrl = buildWhatsAppUrl(waRaw, p.nombreMascota || p.NombreMascota);
      var waAction = waUrl
        ? '<a href="' + escapeHtml(waUrl) + '" target="_blank" rel="noopener noreferrer" style="text-decoration:none;padding:12px 20px;border-radius:14px;background:#e7f9ee;color:#075e54;font-weight:700;border:1px solid #a7f3d0;">WhatsApp: ' + escapeHtml(waRaw) + '</a>'
        : '';

      container.innerHTML =
        '<div style="background:#fff;border-radius:22px;padding:24px;box-shadow:0 12px 30px rgba(17,24,39,0.08);max-width:780px;margin:0 auto;">' +
        '<img src="' + escapeHtml(img) + '" alt="' + nombre + '" style="width:100%;max-height:380px;object-fit:cover;border-radius:16px;">' +
        '<h1 style="margin:18px 0 6px;color:#2b124c;">' + nombre + '</h1>' +
        '<p style="color:#6b7280;margin:0 0 14px;">Responsable: <strong>' + pubNombre + '</strong> · ' +
        escapeHtml(p.especieNombre || p.EspecieNombre || '') + ' · ' + escapeHtml(p.tamano || p.Tamano || '') + '</p>' +
        '<p style="line-height:1.6;">' + desc + '</p>' +
        (hist ? '<h3 style="margin-top:16px;">Historia</h3><p style="line-height:1.6;">' + hist + '</p>' : '') +
        (reqs ? '<h3 style="margin-top:16px;">Requisitos</h3><p style="line-height:1.6;">' + reqs + '</p>' : '') +
        '<div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:22px;">' +
        waAction +
        '<a href="firulapp://adopciones/' + encodeURIComponent(id) + '" class="btn-primary" style="text-decoration:none;padding:12px 20px;border-radius:14px;">Quiero adoptar en Firulapp</a>' +
        '<button id="btnShareAdopcion" type="button" style="padding:12px 18px;border-radius:14px;border:1px solid #d1d5db;background:#fff;cursor:pointer;">Compartir</button>' +
        '<button id="btnReportAdopcion" type="button" style="padding:12px 18px;border-radius:14px;border:1px solid #fecdd3;background:#fff1f2;color:#be123c;cursor:pointer;">Reportar</button>' +
        '</div>' +
        '<p id="adopcionFeedback" style="margin-top:12px;font-size:13px;color:#0d9488;"></p>' +
        '</div>';

      document.getElementById('btnShareAdopcion')?.addEventListener('click', function () {
        if (navigator.clipboard) {
          navigator.clipboard.writeText(window.location.href);
        }
        document.getElementById('adopcionFeedback').textContent = 'Enlace copiado al portapapeles.';
      });

      document.getElementById('btnReportAdopcion')?.addEventListener('click', async function () {
        await fetch(getApiBase() + '/Public/adopciones/' + encodeURIComponent(id) + '/reportar', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ motivo: 'Otro', detalle: 'Reportado desde FirulappWeb' })
        });
        document.getElementById('adopcionFeedback').textContent = 'Reporte enviado para revisión de moderación.';
      });
    } catch (e) {
      container.innerHTML = '<p>Error al cargar la publicación.</p>';
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.getElementById('btnFiltrarAdopciones')?.addEventListener('click', loadCatalogo);
    loadCatalogo();
    loadDetalle();
  });
})();
