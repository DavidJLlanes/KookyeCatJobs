import jsonld from './jsonld/index.js';
import ecylOpendata from './ecyl-opendata/index.js';
import wordpress from './wordpress/index.js';
import jcylConvocatorias from './jcyl-convocatorias/index.js';
import htmlSelectors from './html-selectors/index.js';
import boeSumario from './boe-sumario/index.js';
import rss from './rss/index.js';

// Para añadir un tipo de fuente: crear su carpeta en src/connectors/ y registrarlo aquí.
const CONNECTORS = [jsonld, ecylOpendata, wordpress, jcylConvocatorias, htmlSelectors, boeSumario, rss];

const byType = new Map(CONNECTORS.map((connector) => [connector.type, connector]));

export function getConnector(type) {
  const connector = byType.get(type);
  if (!connector) {
    throw new Error(`Tipo de fuente desconocido "${type}". Disponibles: ${[...byType.keys()].join(', ')}`);
  }
  return connector;
}

export const connectorTypes = () => [...byType.keys()];
