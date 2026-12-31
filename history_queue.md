# 📜 Historial de Tareas y Modificaciones de Repositorio (`FirulappWeb` - `history_queue.md`)

> **PROPÓSITO DEL ARCHIVO**:  
> Registro histórico cronológico de las tareas (`TASK-*`) finalizadas y verificadas sobre el repositorio **`FirulappWeb`**.

---

## 📑 Índice de Tareas por Feature / Fix

| ID Tarea | ID Feature/Fix | Título de la Tarea | Fecha | Agente / Modelo | Estado | Evidencia de Pruebas |
| :---: | :---: | :--- | :---: | :--- | :---: | :--- |
| `TASK-01..03` | `FEAT-082` | **Publicación Productiva de `FirulappWeb` (`https://firulapp.com`), SEO, Sitemaps y Verificación Search Console**: Configuración `robots.txt`, `sitemap.xml`, `sitemap-pages.xml`, despliegue en Cloudflare Pages (`firulapp.com` y `www.firulapp.com`) con SSL `Full (strict)` y `_headers`, verificación DNS TXT `google-site-verification` y validación en vivo de sitemaps (`HTTP/2 200`, `utf-8`). | 2026-12-29 | `Gemini 4 Hydrogen (Medium) (Antigravity)` | `Aprobado` | `Verificación DNS/HTTP en vivo` |
| `TASK-03` | `FEAT-125` | **Botón Clickeable de WhatsApp en Catálogo y Ficha Pública de Adopción (`js/adopciones.js`)**: Agregado helper `buildWhatsAppUrl` y enlace directo `https://wa.me/<digits>?text=...` (`target="_blank" rel="noopener noreferrer"`) en las tarjetas de búsqueda pública (`loadCatalogo`) y en la ficha de detalle (`loadDetalle`) cuando `contactoWhatsApp` está definido. Validación `node --check js/adopciones.js`: `ADOPCIONES_JS_OK` | 2026-12-26 | `Gemini 4 Hydrogen (Medium) (Antigravity)` | `Aprobado` | `test_evidence/FEAT-125/TASK-03/` |
| `TASK-03` | `FEAT-111` | **Catálogo Público y Fichas Compartibles de Adopción Responsable (`adopciones.html`, `adopcion.html`, `js/adopciones.js`)**: Creadas `adopciones.html` (catálogo filtrable por especie, tamaño, vacunas, esterilización y búsqueda), `adopcion.html` (ficha compartible por `?id={publicId}` con botón `Compartir`, `Reportar` y CTA Deep Link `firulapp://adopciones/{id}`) y `js/adopciones.js`; agregado enlace `Adopciones` en `index.html` y `sitemap-pages.xml`. Validación `node --check js/adopciones.js`: `ADOPCIONES_JS_OK` | 2026-12-21 | `Gemini 4 Hydrogen (Medium) (Antigravity)` | `Aprobado` | `test_evidence/FEAT-111/TASK-03/` |
| `TASK-01` | `FEAT-114` | **Ambientes QA (`qa.firulapp.com`) y Piloto (`pilot.firulapp.com`) con Resolución Dinámica en Remote Config y Worker SEO**: Actualizado `js/remote-config.js` con `isProdHost()` (`firulapp.com`, `www.firulapp.com`), `isPilotHost()` (`pilot.firulapp.com`, `piloto.firulapp.com`), `isQaHost()` (`qa.firulapp.com`), `resolveEnvironment()` y `getEnvironment()`, resolviendo `backend_api_url` / `backend_api_url_pilot` / `backend_api_url_qa` y `b2b_portal_url` / `b2b_portal_url_pilot` / `b2b_portal_url_qa` con fallbacks aislados por ambiente; actualizado `src/worker.js` para resolver el backend por host y emitir `noindex, nofollow` en `qa.firulapp.com` y `pilot.firulapp.com` (`node --check` 6/6 y 7/7 pruebas unitarias en `remote-config.js`). | 2026-12-18 | `Gemini 4 Hydrogen (Medium) (Antigravity)` | `Aprobado` | `test_evidence/FEAT-114/TASK-01/` |
| `TASK-01` | `FEAT-112` | **Páginas de Retorno de Pasarela Recurrente (`/pagos/exito.html` y `/pagos/cancelado.html`)**: Creadas las páginas estáticas de confirmación y cancelación alineadas con `FIRULAPP_RECURRENTE_SUCCESS_URL` y `FIRULAPP_RECURRENTE_CANCEL_URL` para flujos Web B2B (`noindex, nofollow`, rutas root-relative, botón cerrar pestaña con toast fallback, enlace `data-portal-link` hacia `https://portal.firulapp.com` y estilos `.payment-status-*` en `css/styles.css?v=20261217`; validación `node --check` y verificaciones HTML OK). | 2026-12-17 | `Gemini 4 Hydrogen (Medium) (Antigravity)` | `Aprobado` | `test_evidence/FEAT-112/TASK-01/` |
| `TASK-01` | `FEAT-100` | **Botón `"¿Eres socio?"` en `FirulappWeb` con Acceso Directo al Portal Web B2B (`https://portal.firulapp.com`)**: Agregado botón `.btn-partner` (`data-portal-link`) en `.nav-actions` de las 7 páginas (`index.html`, `explorar.html`, `tienda.html`, `producto.html`, `comprar.html`, `reservar.html`, `mi-reserva.html`) y CTA `"¿Ya eres socio? Ir al Portal B2B"` en la tarjeta B2B de `index.html`; soporte dinámico `b2b_portal_url` en `js/remote-config.js` (`getPortalUrl()`) y actualización de `[data-portal-link]` en `js/main.js`; estilos responsivos `.btn-partner` y apilamiento móvil en `css/styles.css` (`node --check`: OK). | 2026-12-11 | `Gemini 4 Hydrogen (Medium) (Antigravity)` | `Aprobado` | `test_evidence/FEAT-100/TASK-01/` |
| `TASK-01` | `FIX-139` | **Normalización y Sanitización de Campos Numéricos en `FirulappWeb` (`index.html`, `tienda.html`, `main.js`, `store-search.js`, `guest-flows.js`)**: Sanitización en tiempo real solo-dígitos (`\D`, `inputmode="numeric"`, `pattern="[0-9]{...}"`) en teléfonos (`#contactPhone` max 15, `#gpTelefono` max 15, `#gbTelefono` max 15) y códigos OTP (`#gpOtpInput` max 6, `#gbOtpInput` max 6), y sanitización decimal (`step="0.01"`, `inputmode="decimal"`, bloqueo de `e`/`+`/`-` y límite a 2 decimales) en filtros de precio (`#filterPrecioMin`, `#filterPrecioMax`) de `tienda.html` (`node --check`: `ALL_WEB_SYNTAX_OK`). | 2026-12-11 | `Gemini 4 Hydrogen (Medium) (Antigravity)` | `Aprobado` | `test_evidence/FIX-139/TASK-01/` |
| `TASK-02` | `FEAT-094` | **Categorías Ampliadas, Panel de Filtros Avanzados, Ordenamiento y Sincronización URL en `tienda.html`**: Ampliadas las categorías en `tienda.html` (`Antiparasitarios`, `Suplementos`, `Snacks`, `Juguetes`), agregado selector de ordenamiento (`precio_asc`, `precio_desc`, `distancia`, `nombre_asc`), panel colapsable de filtros (rango de precio `Q`, talla, radio `10..100 km`) con badge contador, sincronización bidireccional con `URLSearchParams` en `js/store-search.js` y estilos responsivos en `css/styles.css` (`node --check`: OK) | 2026-12-11 | `Gemini 4 Hydrogen (Medium) (Antigravity)` | `Aprobado` | `test_evidence/FEAT-094/TASK-02/` |
| `TASK-01` | `FIX-136` | **Actualización de Referencias de Avatar 3D a Animación Estilo Ghibli con IA (`index.html` + `guest-flows.js`)**: Reemplazo de todas las menciones visibles a `"Muñeco 3D"`, `"Avatar 3D"`, `"Avatares 3D"` y `"Escenario 3D"` por `"Animación estilo Ghibli con IA"` / `"Animación Ghibli IA"` en `index.html` (hero phone preview, sección `#firulais`, tarjeta `Animación estilo Ghibli de Max ✨` y planes `#planes`) y en `js/guest-flows.js` (`guest-app-upsell`), evitando publicidad engañosa (`node --check`: OK, 0 menciones visibles restantes) | 2026-12-10 | `Gemini 4 Hydrogen (Medium) (Antigravity)` | `Aprobado` | `test_evidence/FIX-136/TASK-01/` |
| `TASK-03` | `FIX-131` | **Fotos de Productos Más Grandes en Vista General de Tienda (`store-search.js` + `styles.css`)**: Reestructuración de `.store-global-card` en `js/store-search.js` con contenedor superior ancho completo `.store-global-media` (`height: 210px`, `object-fit: cover`) en `css/styles.css`, ampliación de `.dir-store-thumb` de `64px` a `96px` para tarjetas de sucursal/relacionados y *cache-busting* `?v=20261209-2` en `tienda.html`, `explorar.html` y `producto.html` (`node --check`: OK) | 2026-12-09 | `Gemini 4 Hydrogen (Medium) (Antigravity)` | `Aprobado` | `test_evidence/FIX-131/TASK-03/` |
| `TASK-02` | `FIX-129` | **Ajuste de Caché Edge para `/sitemap-productos.xml` (`src/worker.js`)**: Reducción de `cf.cacheTtl` y `Cache-Control max-age` de `1800s` (30 min) a `300s` (5 min) en `handleSitemapProductos` para reflejar altas/bajas y cambios de productos en `sitemap-productos.xml` sin demoras prolongadas (`node --check`: OK) | 2026-12-09 | `Gemini 4 Hydrogen (Medium) (Antigravity)` | `Aprobado` | `test_evidence/FEAT-091/TASK-02/` |
| `TASK-02` | `FEAT-091` | **SEO Indexable de Productos (`/p/<slug>--<guid>`), Cloudflare Worker with Static Assets (`src/worker.js` + `wrangler.jsonc` + `HTMLRewriter` + JSON-LD `Product` `GTQ`/`es-GT`) y `<sitemapindex>`**: Creación de `src/worker.js`, `wrangler.jsonc` (`name: "firulappweb"`, `run_worker_first: ["/p/*", "/sitemap-productos.xml"]`) y `.assetsignore` para pre-render SEO (`lang="es-GT"`, `<title>`, `<meta description>`, `<link canonical>`, Open Graph, JSON-LD `Product` con `GTQ`/`addressCountry="GT"`/`AggregateRating`, y `data-product-id`) y proxy `/sitemap-productos.xml` hacia `GET /api/Public/sitemap-productos.xml`; `sitemap-pages.xml`, `<sitemapindex>` en `sitemap.xml`, `lang="es-GT"` en HTMLs principales, rutas root-relative en `producto.html`, navegación SEO `/p/<slug>--<guid>` en `guest-flows.js` con retrocompatibilidad `?producto=` y *cache-busting* `?v=20261209` (`node --check`: OK) | 2026-12-09 | `Gemini 4 Hydrogen (Medium) (Antigravity)` | `Aprobado` | `test_evidence/FEAT-091/TASK-02/` |
| `TASK-02` | `FIX-128` | **Marcadores estilo Explorar/Móvil en Diálogo "Mostrar en mapa" + Visibilidad Garantizada de "Productos relacionados"**: Reemplazo de `.firulapp-map-pin` en `openBranchMapModal` (`js/guest-flows.js`) por la estructura oficial `.firulapp-marker.is-selected` > `.firulapp-marker-inner` > `.firulapp-marker-pin` (SVG huella oficial) + `.firulapp-marker-label` (réplica de `directory-map.js` y `myMap.dart`); renderizado permanente de `#pdpRelacionadosSection` en `producto.html` (grilla cuando hay ítems o estado vacío con enlace a `tienda.html`) y *cache-busting* `?v=20261208-4` en HTMLs (`node --check`: OK) | 2026-12-08 | `Gemini 4 Hydrogen (Medium) (Antigravity)` | `Aprobado` | `test_evidence/FIX-128/TASK-02/` |
| `TASK-02` | `FIX-127` | **Página Dedicada de Detalle de Producto (`producto.html`) + Tarjetas Clicables + Modal de Mapa + Reseñas y Relacionados**: Creación de `producto.html` con galería/variantes interactivas, selector de cantidad, paso de `variante`/`cantidad` a `comprar.html`, modal interactivo de mapa (`MapLibre GL JS` + cálculo de distancia) en `tienda.html` y `producto.html`, pestañas de reseñas de producto (`IDProductoEmpresa`) y sucursal, formulario de reseña verificada, grilla de productos relacionados, tarjetas clicables en `store-search.js` y `directory-map.js`, estilos `.pdp-*` en `styles.css` y *cache-busting* `?v=20261208-3` (`node --check`: OK) | 2026-12-08 | `Gemini 4 Hydrogen (Medium) (Antigravity)` | `Aprobado` | `test_evidence/FIX-127/TASK-02/` |

---

### `FEAT-114` / `TASK-01`: Ambientes QA (`qa.firulapp.com`) y Piloto (`pilot.firulapp.com`) con Resolución Dinámica en Remote Config y Worker SEO
* **Feature / Fix ID**: `FEAT-114`
* **Tarea ID**: `TASK-01`
* **Fecha**: `2026-12-18`
* **Agente / Modelo**: `Gemini 4 Hydrogen (Medium) (Antigravity)`
* **Rama**: `dev_psamayoa`
* **Estado de Calidad (DoD)**: `Aprobado` (`node --check` OK 6/6 y 7/7 pruebas unitarias de `remote-config.js`)
* **Evidencias**: [`test_evidence/FEAT-114/TASK-01/web_validation.txt`](./test_evidence/FEAT-114/TASK-01/web_validation.txt)

#### 1. Contexto y Requerimiento
Se habilitó la resolución multi-ambiente en `FirulappWeb` para distinguir Producción (`firulapp.com`, `www.firulapp.com`), Piloto (`pilot.firulapp.com` / `piloto.firulapp.com`), QA (`qa.firulapp.com`) y Local (`localhost`/`127.0.0.1`), evitando mezclar peticiones o URLs de Portal B2B entre ambientes.

#### 2. Archivos Creados y Modificados
| Archivo | Tipo de Cambio | Descripción del Cambio |
| :--- | :---: | :--- |
| `js/remote-config.js` | Modificado | Agregados `isPilotHost()`, `isQaHost()`, `resolveEnvironment()`, `getEnvironment()`, resolución diferenciada de `backend_api_url*` y `b2b_portal_url*` y fallbacks aislados por ambiente. |
| `src/worker.js` | Modificado | Resolución de `resolveApiBase(env, request)` por hostname y marcado `noindex, nofollow` (`meta` + `X-Robots-Tag`) en `qa.firulapp.com` y `pilot.firulapp.com`. |

#### 3. Validación y Pruebas
- `node --check` en `remote-config.js`, `main.js`, `store-search.js`, `directory-map.js`, `guest-flows.js` y `src/worker.js`: 6/6 OK.
- Pruebas unitarias en Node (`vm`) de `remote-config.js`: **7/7 aprobadas** (`prod`, `pilot`, `qa`, `local` y fallbacks).

---

### `FEAT-112` / `TASK-01`: Páginas de Retorno de Pasarela Recurrente (`/pagos/exito.html` y `/pagos/cancelado.html`)
* **Feature / Fix ID**: `FEAT-112`
* **Tarea ID**: `TASK-01`
* **Fecha**: `2026-12-17`
* **Agente / Modelo**: `Gemini 4 Hydrogen (Medium) (Antigravity)`
* **Rama**: `dev_psamayoa`
* **Estado de Calidad (DoD)**: `Aprobado` (`node --check` OK en los 5 scripts JS y validaciones estructurales en `pagos/exito.html` y `pagos/cancelado.html`)
* **Evidencias**: [`test_evidence/FEAT-112/TASK-01/web_validation.txt`](./test_evidence/FEAT-112/TASK-01/web_validation.txt)

#### 1. Contexto y Requerimiento
En el Portal Web B2B (`firulapp` Web), la pasarela de pagos y tokenización de Recurrente se abre en una nueva pestaña del navegador y al finalizar redirige a `FIRULAPP_RECURRENTE_SUCCESS_URL` (`https://firulapp.com/pagos/exito`) o `FIRULAPP_RECURRENTE_CANCEL_URL` (`https://firulapp.com/pagos/cancelado`). Se requerían páginas estáticas pulidas en `FirulappWeb` para evitar un 404 en esa pestaña secundaria y guiar al usuario de vuelta a Firulapp.

#### 2. Archivos Creados y Modificados
| Archivo | Tipo de Cambio | Descripción del Cambio |
| :--- | :---: | :--- |
| `pagos/exito.html` | Creado | Página de retorno exitoso (`noindex, nofollow`, rutas root-relative, botón cerrar pestaña con toast fallback y accesos a Portal B2B e inicio). |
| `pagos/cancelado.html` | Creado | Página de retorno por cancelación (`noindex, nofollow`, mensaje sin cargo adicional, botón cerrar pestaña y accesos a Portal B2B e inicio). |
| `css/styles.css` | Modificado | Estilos `.payment-status-wrap`, `.payment-status-card`, `.payment-status-icon` (`.is-success` / `.is-canceled`), `.payment-status-actions` y `.section-tag.pink`. |

#### 3. Validación y Pruebas
- `node --check` sobre `directory-map.js`, `guest-flows.js`, `main.js`, `remote-config.js` y `store-search.js`: OK.
- Verificación de `noindex, nofollow`, `data-portal-link`, `btnClosePaymentTab` y `/css/styles.css?v=20261217` en `pagos/exito.html` y `pagos/cancelado.html` (`test_evidence/FEAT-112/TASK-01/web_validation.txt`).

---

### `FEAT-100` / `TASK-01`: Botón `"¿Eres socio?"` en `FirulappWeb` hacia Portal Web B2B
* **Feature / Fix ID**: `FEAT-100`
* **Tarea ID**: `TASK-01`
* **Fecha**: `2026-12-11`
* **Agente / Modelo**: `Gemini 4 Hydrogen (Medium) (Antigravity)`
* **Rama**: `dev_psamayoa`
* **Estado de Calidad (DoD)**: `Aprobado` (`node --check`: OK en los 5 scripts JS y enlaces `[data-portal-link]` verificados en los 7 HTML)
* **Evidencias**: [`test_evidence/FEAT-100/TASK-01/web_validation.txt`](./test_evidence/FEAT-100/TASK-01/web_validation.txt)

#### 1. Contexto y Requerimiento
Proveer un acceso visible (`"¿Eres socio?"`) desde `FirulappWeb` para que dueños de empresa y colaboradores ingresen al Portal Web B2B (`https://portal.firulapp.com`), el cual redirige automáticamente al login o al dashboard si ya cuentan con sesión activa.

#### 2. Archivos Creados y Modificados
| Archivo | Tipo de Cambio | Descripción del Cambio |
| :--- | :---: | :--- |
| `index.html`, `explorar.html`, `tienda.html`, `producto.html`, `comprar.html`, `reservar.html`, `mi-reserva.html` | Modificado | Botón `"¿Eres socio?"` (`data-portal-link`, `https://portal.firulapp.com`) en `.nav-actions` y CTA B2B en `index.html`. |
| `css/styles.css` | Modificado | Estilos `.btn-partner`, ajuste compacto en `.nav-actions .btn` y apilamiento vertical en menú móvil. |
| `js/remote-config.js` | Modificado | Soporte `b2b_portal_url` (`getPortalUrl()`) con fallback `https://portal.firulapp.com`. |
| `js/main.js` | Modificado | Resolución dinámica de `[data-portal-link]` desde `FirulappConfig.getPortalUrl()`. |

#### 3. Validación y Pruebas
- `node --check` sobre `directory-map.js`, `guest-flows.js`, `main.js`, `remote-config.js` y `store-search.js`: OK.
- Verificación de `data-portal-link` en las 7 páginas HTML (`test_evidence/FEAT-100/TASK-01/web_validation.txt`).

---

### `FIX-139` / `TASK-01`: Normalización y Sanitización de Campos Numéricos en `FirulappWeb`
* **Feature / Fix ID**: `FIX-139`
* **Tarea ID**: `TASK-01`
* **Fecha**: `2026-12-11`
* **Agente / Modelo**: `Gemini 4 Hydrogen (Medium) (Antigravity)`
* **Rama**: `dev_psamayoa`
* **Estado de Calidad (DoD)**: `Aprobado` (`node --check`: `ALL_WEB_SYNTAX_OK`)
* **Evidencias**: [`test_evidence/FIX-139/TASK-01/web_validation.txt`](./test_evidence/FIX-139/TASK-01/web_validation.txt)

#### 1. Contexto y Requerimiento
Extensión de la normalización global de campos (`FIX-138` en `firulapp`) hacia el portal público `FirulappWeb` para impedir letras o caracteres inválidos en teléfonos, códigos OTP de 6 dígitos y filtros numéricos decimales de precio.

#### 2. Archivos Modificados
| Archivo | Tipo de Cambio | Descripción del Cambio |
| :--- | :--- | :--- |
| `index.html` | Modificado | `#contactPhone` con `maxlength="15"`, `inputmode="numeric"` y `pattern="[0-9]{7,15}"`. |
| `js/main.js` | Modificado | Sanitización en tiempo real de `#contactPhone` eliminando caracteres no numéricos. |
| `tienda.html` | Modificado | `#filterPrecioMin` y `#filterPrecioMax` con `step="0.01"` e `inputmode="decimal"`. |
| `js/store-search.js` | Modificado | Helper `bindDecimalInput` bloqueando `e`/`E`/`+`/`-`, letras y limitando a 2 decimales en filtros de precio. |
| `js/guest-flows.js` | Modificado | Helper `bindDigitsOnlyInput` + atributos numéricos en `#gpTelefono`, `#gpOtpInput`, `#gbTelefono` y `#gbOtpInput`. |

---

### `FEAT-094` / `TASK-02`: Categorías Ampliadas, Filtros Avanzados, Ordenamiento y URLs Compartibles en `tienda.html`
* **Feature / Fix ID**: `FEAT-094`
* **Tarea ID**: `TASK-02`
* **Fecha**: `2026-12-11`
* **Agente / Modelo**: `Gemini 4 Hydrogen (Medium) (Antigravity)`
* **Rama**: `dev_psamayoa`
* **Estado de Calidad (DoD)**: `Aprobado` (`node --check` exitoso en `js/store-search.js`)
* **Evidencias**: [`test_evidence/FEAT-094/TASK-02/web_validation.txt`](./test_evidence/FEAT-094/TASK-02/web_validation.txt)

#### 1. Contexto y Requerimiento
Mejorar la experiencia de descubrimiento y compra Guest en `tienda.html` incorporando categorías específicas de veterinaria/petshop, ordenamiento, rango de precios, talla, radio configurable y URLs compartibles.

#### 2. Archivos Creados y Modificados
| Archivo | Tipo de Cambio | Descripción del Cambio |
| :--- | :---: | :--- |
| `tienda.html` | Modificado | Categorías ampliadas, selector `#globalStoreSort`, botón `#globalStoreFiltersToggle` y panel `#storeAdvancedFilters` (`?v=20261211`). |
| `js/store-search.js` | Modificado | Lectura/escritura de filtros en `URLSearchParams`, badge contador y envío de `orden`, `precioMin`, `precioMax`, `talla` y `radioKm` a `GET /api/Public/tienda/buscar`. |
| `css/styles.css` | Modificado | Estilos `.store-filter-actions`, `.store-sort-select`, `.store-filter-badge` y `.store-advanced-filters`. |

#### 3. Validación y Pruebas
* `node --check FirulappWeb/js/store-search.js`: **OK** (`NODE_CHECK_OK`).

---

### `FEAT-091` / `TASK-02`: URLs SEO `/p/<slug>--<guid>`, Edge Pre-render (`HTMLRewriter`) y `<sitemapindex>` en `FirulappWeb`
* **Feature / Fix ID**: `FEAT-091`
* **Tarea ID**: `TASK-02`
* **Fecha**: `2026-12-09`
* **Agente / Modelo**: `Gemini 4 Hydrogen (Medium) (Antigravity)`
* **Rama**: `dev_psamayoa`
* **Estado de Calidad (DoD)**: `Aprobado` (`node --check` 100% exitoso en JS cliente y Cloudflare Pages Functions)
* **Evidencias**: [`test_evidence/FEAT-091/TASK-02/web_validation.txt`](./test_evidence/FEAT-091/TASK-02/web_validation.txt)

#### 1. Contexto y Requerimiento
Habilitar la indexación individual de productos en Google Search para Guatemala (`es-GT`, `GTQ`, `addressCountry: "GT"`) sin romper la arquitectura Anti-IDOR basada en `PublicId`.

#### 2. Archivos Creados y Modificados
| Archivo | Tipo de Cambio | Descripción del Cambio |
| :--- | :---: | :--- |
| `src/worker.js`, `wrangler.jsonc`, `.assetsignore` | Creado | Cloudflare Worker with Static Assets (`firulappweb`) con `HTMLRewriter` para `/p/<slug>--<guid>` y proxy `/sitemap-productos.xml`. |
| `sitemap-pages.xml`, `sitemap.xml` | Creado / Modificado | Separación de páginas estáticas en `sitemap-pages.xml` y conversión de `sitemap.xml` a `<sitemapindex>`. |
| `producto.html`, `index.html`, `explorar.html`, `tienda.html`, `comprar.html`, `reservar.html`, `mi-reserva.html` | Modificado | `lang="es-GT"`, rutas root-relative en `producto.html` y *cache-busting* `js/guest-flows.js?v=20261209`. |
| `js/guest-flows.js` | Modificado | Generación de URLs `/p/<slug>--<guid>`, lectura de `data-product-id` y pathname en `initProductDetailPage`. |

#### 3. Validación y Pruebas
* `node --check` en `js/guest-flows.js`, `js/store-search.js`, `js/directory-map.js`, `src/worker.js` y validación JSON de `wrangler.jsonc`: `ALL_WEB_AND_WORKER_SYNTAX_OK`.

---

### `FIX-128` / `TASK-02`: Marcadores Oficiales en Modal de Mapa y Sección "Productos relacionados" en `FirulappWeb`
* **Feature / Fix ID**: `FIX-128`
* **Tarea ID**: `TASK-02`
* **Fecha**: `2026-12-08`
* **Agente / Modelo**: `Gemini 4 Hydrogen (Medium) (Antigravity)`
* **Rama**: `dev_psamayoa`
* **Estado de Calidad (DoD)**: `Aprobado` (`node --check` 100% exitoso)
* **Evidencias**: [`test_evidence/FIX-128/TASK-02/web_validation.txt`](./test_evidence/FIX-128/TASK-02/web_validation.txt)

#### 1. Contexto y Requerimiento
1. En el diálogo "Mostrar en mapa" (`openBranchMapModal`), el pin usaba la clase inexistente `.firulapp-map-pin` con un emoji plano en lugar del diseño oficial de `explorar.html` (`directory-map.js`) y `myMap.dart`.
2. En `producto.html`, la sección `Productos relacionados` desaparecía por completo si el backend devolvía 0 resultados.

#### 2. Archivos Creados y Modificados
| Archivo | Tipo de Cambio | Descripción del Cambio |
| :--- | :---: | :--- |
| `js/guest-flows.js` | Modificado | Pin `.firulapp-marker.is-selected` con SVG oficial y etiqueta de sucursal en `openBranchMapModal`; renderizado garantizado de `#pdpRelacionadosSection` con fallback visual. |
| `producto.html`, `tienda.html`, `explorar.html`, `comprar.html`, `reservar.html`, `mi-reserva.html` | Modificado | Actualización de *cache-busting* `js/guest-flows.js?v=20261208-4`. |

#### 3. Validación y Pruebas
* `node --check` en `js/guest-flows.js`, `js/store-search.js` y `js/directory-map.js`: `ALL_WEB_JS_SYNTAX_OK` (0 errores).

---

### `FIX-127` / `TASK-02`: Página Dedicada de Detalle de Producto (`producto.html`) y Navegación en `FirulappWeb`
* **Feature / Fix ID**: `FIX-127`
* **Tarea ID**: `TASK-02`
* **Fecha**: `2026-12-08`
* **Agente / Modelo**: `Gemini 4 Hydrogen (Medium) (Antigravity)`
* **Rama**: `dev_psamayoa`
* **Estado de Calidad (DoD)**: `Aprobado` (`node --check` 100% exitoso)
* **Evidencias**: [`test_evidence/FIX-127/TASK-02/web_validation.txt`](./test_evidence/FIX-127/TASK-02/web_validation.txt)

#### 1. Contexto y Requerimiento
Al hacer clic sobre las tarjetas de artículos en la tienda *Click & Collect* (`tienda.html` y modal de sucursal en `explorar.html`), no ocurría ninguna acción ni existía una página de detalle del producto (*Product Detail Page*).

#### 2. Archivos Creados y Modificados
| Archivo | Tipo de Cambio | Descripción del Cambio |
| :--- | :--- | :--- |
| [`producto.html`](./producto.html) | Creado | Subpágina dedicada de detalle de producto con diseño glassmorphism y *clean URL*. |
| [`js/guest-flows.js`](./js/guest-flows.js) | Modificado | `openProductDetail`, soporte de `variante`/`cantidad` en `openPickupCheckout` e `initProductDetailPage` (variantes, cantidad, reseñas verificadas de producto/sucursal y productos relacionados). |
| [`js/store-search.js`](./js/store-search.js) | Modificado | Tarjetas `.store-global-card` clicables hacia `producto.html` manteniendo acciones independientes de mapa y compra rápida. |
| [`js/directory-map.js`](./js/directory-map.js) | Modificado | Tarjetas `.dir-store-card` clicables hacia `producto.html` desde el detalle de sucursal. |
| [`css/styles.css`](./css/styles.css) | Modificado | Estilos `.pdp-*` y `.is-clickable` responsivos para escritorio y móvil. |
| [`tienda.html`](./tienda.html), [`explorar.html`](./explorar.html), [`comprar.html`](./comprar.html), [`reservar.html`](./reservar.html), [`mi-reserva.html`](./mi-reserva.html) | Modificado | Actualización de *cache-busting* `?v=20261208-2`. |

#### 3. Validación y Pruebas
* `node --check` en `js/guest-flows.js`, `js/store-search.js` y `js/directory-map.js`: **OK** (0 errores de sintaxis), registrado en [`test_evidence/FIX-127/TASK-02/web_validation.txt`](./test_evidence/FIX-127/TASK-02/web_validation.txt).
