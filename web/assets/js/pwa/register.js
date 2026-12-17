// Registra el service worker (solo con HTTPS o localhost; si falla, la web sigue igual).
export function registerServiceWorker(nav = navigator, base = document.baseURI) {
  if (!('serviceWorker' in nav)) return Promise.resolve(null);
  const url = new URL('sw.js', base);
  return nav.serviceWorker.register(url, { scope: new URL('./', url).pathname })
    .catch((error) => {
      console.warn('No se pudo registrar el service worker', error);
      return null;
    });
}
