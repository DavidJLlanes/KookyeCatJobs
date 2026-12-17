import { CITY_SLUG } from './config.js';
import { loadCityData } from './data/load.js';
import { startApp } from './app/controller.js';
import { registerServiceWorker } from './pwa/register.js';

async function main() {
  try {
    startApp(document, await loadCityData(CITY_SLUG));
  } catch (error) {
    document.getElementById('status').textContent =
      'No se han podido cargar las ofertas. Inténtalo de nuevo en unos minutos.';
    console.error(error);
  }
}

main();
registerServiceWorker();
