/**
 * Cloudflare Pages Function: /sitemap-productos.xml
 * Proxy hacia GET /api/Public/sitemap-productos.xml para servir el catálogo
 * bajo el mismo dominio firulapp.com requerido por Google Search Console.
 */

const DEFAULT_API_BASE = 'https://vinicio973-001-site5.ftempurl.com/api';

function resolveApiBase(env) {
  const raw = (env && (env.FIRULAPP_API_BASE || env.FIRULAPP_PROD_API_BASE)) || DEFAULT_API_BASE;
  return String(raw).trim().replace(/\/+$/, '');
}

export async function onRequestGet(context) {
  const apiBase = resolveApiBase(context.env);

  try {
    const resp = await fetch(`${apiBase}/Public/sitemap-productos.xml`, {
      headers: { Accept: 'application/xml, text/xml' },
      cf: { cacheTtl: 1800, cacheEverything: true }
    });

    if (resp.ok) {
      const xml = await resp.text();
      return new Response(xml, {
        status: 200,
        headers: {
          'Content-Type': 'application/xml; charset=utf-8',
          'Cache-Control': 'public, max-age=1800'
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
