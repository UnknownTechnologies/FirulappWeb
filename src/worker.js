/**
 * Cloudflare Worker with Static Assets para FirulappWeb (firulappweb)
 * - /p/<slug>--<guid>: Pre-render SEO con HTMLRewriter (lang="es-GT", canonical, OG, JSON-LD Product GTQ/GT)
 * - /sitemap-productos.xml: Proxy hacia GET /api/Public/sitemap-productos.xml
 * - Demás rutas: Delegadas a env.ASSETS
 */

const DEFAULT_API_BASE = 'https://vinicio973-001-site5.ftempurl.com/api';
const DEFAULT_PILOT_API_BASE = 'https://firulapp-gateway-pilot-105364537080.us-south1.run.app/api';
const DEFAULT_PROD_API_BASE = 'https://api.firulapp.com/api';
const GUID_REGEX = /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

function getRequestHostname(request) {
  if (!request || !request.url) return '';
  try {
    return new URL(request.url).hostname.toLowerCase();
  } catch (_) {
    return '';
  }
}

function isNonIndexableHost(hostname) {
  return hostname === 'qa.firulapp.com' || hostname === 'pilot.firulapp.com' || hostname === 'piloto.firulapp.com';
}

function resolveApiBase(env, request) {
  if (env && env.FIRULAPP_API_BASE) {
    return String(env.FIRULAPP_API_BASE).trim().replace(/\/+$/, '');
  }
  const hostname = getRequestHostname(request);
  if (hostname === 'firulapp.com' || hostname === 'www.firulapp.com') {
    const raw = (env && env.FIRULAPP_PROD_API_BASE) || DEFAULT_PROD_API_BASE;
    return String(raw).trim().replace(/\/+$/, '');
  }
  if (hostname === 'pilot.firulapp.com' || hostname === 'piloto.firulapp.com') {
    const raw = (env && env.FIRULAPP_PILOT_API_BASE) || DEFAULT_PILOT_API_BASE;
    return String(raw).trim().replace(/\/+$/, '');
  }
  const raw = (env && env.FIRULAPP_QA_API_BASE) || DEFAULT_API_BASE;
  return String(raw).trim().replace(/\/+$/, '');
}

function slugify(text, maxLength = 80) {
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

function escapeAttr(val) {
  return String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function safeJsonLd(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c');
}

async function handleSitemapProductos(env, request) {
  const apiBase = resolveApiBase(env, request);

  try {
    const resp = await fetch(`${apiBase}/Public/sitemap-productos.xml`, {
      headers: { Accept: 'application/xml, text/xml' },
      cf: { cacheTtl: 300, cacheEverything: true }
    });

    if (resp.ok) {
      const xml = await resp.text();
      return new Response(xml, {
        status: 200,
        headers: {
          'Content-Type': 'application/xml; charset=utf-8',
          'Cache-Control': 'public, max-age=300'
        }
      });
    }
  } catch (_) {
    // Fallback seguro si el backend está reiniciando
  }

  return new Response(
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>',
    {
      status: 200,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=300'
      }
    }
  );
}

async function handleProductSeoPage(request, env, pathname) {
  const rawSegment = decodeURIComponent(pathname.replace(/^\/p\//, '')).trim();
  const match = rawSegment.match(GUID_REGEX);

  const assetUrl = new URL('/producto.html', request.url);
  const baseResp = await env.ASSETS.fetch(assetUrl);

  if (!match) {
    return new Response(baseResp.body, {
      status: 404,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'X-Robots-Tag': 'noindex, nofollow'
      }
    });
  }

  const guid = match[1].toLowerCase();
  const hostname = getRequestHostname(request);
  const nonIndexable = isNonIndexableHost(hostname);
  const apiBase = resolveApiBase(env, request);
  let detail = null;

  try {
    const apiResp = await fetch(`${apiBase}/Public/tienda/productos/${encodeURIComponent(guid)}/detalle`, {
      headers: { Accept: 'application/json' },
      cf: { cacheTtl: 300, cacheEverything: true }
    });
    if (apiResp.ok) {
      const json = await apiResp.json();
      if (json && json.code === 1 && json.data) {
        detail = json.data;
      }
    }
  } catch (_) {
    // Fallback a render cliente si la API no responde temporalmente
  }

  if (!detail) {
    const notFoundRewriter = new HTMLRewriter()
      .on('html', {
        element(el) {
          el.setAttribute('lang', 'es-GT');
        }
      })
      .on('#productDetailPageRoot', {
        element(el) {
          el.setAttribute('data-product-id', guid);
        }
      });

    return notFoundRewriter.transform(
      new Response(baseResp.body, {
        status: 404,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'X-Robots-Tag': 'noindex, nofollow'
        }
      })
    );
  }

  const nombre = detail.nombre || 'Producto veterinario';
  const empresa = detail.nombreEmpresa || 'Veterinaria Afiliada';
  const sucursal = detail.nombreSucursal || 'Sucursal';
  const direccion = detail.direccionSucursal || 'Guatemala';
  const precioNum = detail.tieneVariantes && typeof detail.precioMinimo === 'number'
    ? Number(detail.precioMinimo)
    : Number(detail.precio || 0);
  const precioFmt = `Q${precioNum.toFixed(2)}`;
  const canonicalSlug = slugify(`${nombre} ${empresa}`);
  const canonicalUrl = `https://firulapp.com/p/${canonicalSlug}--${guid}`;

  const pageTitle = `${nombre} — ${empresa} | Veterinarias en Guatemala • Firulapp`;
  const pageDesc = `Compra ${nombre} en ${empresa} (${sucursal}, Guatemala) por ${precioFmt}. Reserva o retira Click & Collect en la red de veterinarias de Guatemala en Firulapp.`;
  const ogImage = detail.imagenUrl || 'https://firulapp.com/assets/images/logo_app.png';

  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: nombre,
    description: detail.descripcion || pageDesc,
    image: ogImage,
    category: detail.categoria || 'Productos para mascotas',
    url: canonicalUrl,
    offers: {
      '@type': 'Offer',
      url: canonicalUrl,
      priceCurrency: 'GTQ',
      price: precioNum.toFixed(2),
      availability: detail.disponible
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: {
        '@type': 'VeterinaryCare',
        name: `${empresa} — ${sucursal}`,
        address: {
          '@type': 'PostalAddress',
          streetAddress: direccion,
          addressCountry: 'GT'
        }
      }
    }
  };

  const totalResenas = Number(detail.resenasProducto?.totalResenas || 0);
  const promedio = Number(detail.resenasProducto?.promedio || 0);
  if (totalResenas > 0 && promedio > 0) {
    productSchema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: promedio.toFixed(1),
      reviewCount: totalResenas
    };
  }

  const extraHeadTags = `
  <link rel="canonical" href="${escapeAttr(canonicalUrl)}" />
  <meta property="og:locale" content="es_GT" />
  <meta property="og:type" content="product" />
  <meta property="og:site_name" content="Firulapp Guatemala" />
  <meta property="og:title" content="${escapeAttr(pageTitle)}" />
  <meta property="og:description" content="${escapeAttr(pageDesc)}" />
  <meta property="og:url" content="${escapeAttr(canonicalUrl)}" />
  <meta property="og:image" content="${escapeAttr(ogImage)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeAttr(pageTitle)}" />
  <meta name="twitter:description" content="${escapeAttr(pageDesc)}" />
  <meta name="twitter:image" content="${escapeAttr(ogImage)}" />
  <script type="application/ld+json">${safeJsonLd(productSchema)}</script>`;

  const rewriter = new HTMLRewriter()
    .on('html', {
      element(el) {
        el.setAttribute('lang', 'es-GT');
      }
    })
    .on('title', {
      element(el) {
        el.setInnerContent(pageTitle);
      }
    })
    .on('meta[name="description"]', {
      element(el) {
        el.setAttribute('content', pageDesc);
      }
    })
    .on('meta[name="robots"]', {
      element(el) {
        el.setAttribute('content', nonIndexable ? 'noindex, nofollow' : 'index, follow');
      }
    })
    .on('head', {
      element(el) {
        el.append(extraHeadTags, { html: true });
      }
    })
    .on('#productDetailPageRoot', {
      element(el) {
        el.setAttribute('data-product-id', guid);
      }
    });

  const headers = new Headers(baseResp.headers);
  headers.set('Content-Type', 'text/html; charset=utf-8');
  headers.set('Cache-Control', 'public, max-age=120, s-maxage=300');
  if (nonIndexable) {
    headers.set('X-Robots-Tag', 'noindex, nofollow');
  }

  return rewriter.transform(
    new Response(baseResp.body, {
      status: 200,
      headers
    })
  );
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const pathname = url.pathname;

    if (request.method === 'GET' || request.method === 'HEAD') {
      if (pathname === '/sitemap-productos.xml') {
        return handleSitemapProductos(env, request);
      }

      if (pathname.startsWith('/p/')) {
        return handleProductSeoPage(request, env, pathname);
      }
    }

    return env.ASSETS.fetch(request);
  }
};
