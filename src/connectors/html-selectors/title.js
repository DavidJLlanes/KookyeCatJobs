import { sentenceCase } from '../../core/normalize/sentence-case.js';
import { collapseSpaces } from '../../core/normalize/text.js';

/**
 * Retoques opcionales del título (`source.options`):
 *   companyFromTitle  regex con un grupo de captura: ese grupo es la empresa y el trozo
 *                     que coincide se quita del título (p. ej. "\\s+[–-]\\s+([^–-]{2,40})$")
 *   sentenceCase      true: un título TODO EN MAYÚSCULAS pasa a minúsculas con inicial de frase
 * Devuelve { title, company } (company vacío si no se encontró).
 */
export function refineTitle(title, sel) {
  let result = title;
  let company = '';
  if (sel.companyFromTitle) {
    const match = new RegExp(sel.companyFromTitle, 'u').exec(result);
    if (match?.[1]) {
      company = collapseSpaces(match[1]);
      result = collapseSpaces(result.replace(match[0], ''));
    }
  }
  if (sel.sentenceCase) result = sentenceCase(result);
  return { title: result, company };
}
