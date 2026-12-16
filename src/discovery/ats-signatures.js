// Huellas de sistemas de reclutamiento (ATS) habituales. Sirven para saber qué conector hará falta.
export const ATS_SIGNATURES = [
  { id: 'personio', test: /\.jobs\.personio\.(de|com)|personio\.(de|com)\/xml/i },
  { id: 'workable', test: /apply\.workable\.com|workable\.com\/api/i },
  { id: 'greenhouse', test: /boards\.greenhouse\.io|job-boards\.greenhouse\.io|greenhouse\.io\/embed/i },
  { id: 'lever', test: /jobs\.lever\.co/i },
  { id: 'teamtailor', test: /\.teamtailor\.com/i },
  { id: 'smartrecruiters', test: /smartrecruiters\.com/i },
  { id: 'recruitee', test: /\.recruitee\.com/i },
  { id: 'factorial', test: /factorialhr\.(com|es)/i },
  { id: 'bamboohr', test: /\.bamboohr\.com/i },
  { id: 'infojobs', test: /infojobs\.net/i },
];

export function detectAts(html) {
  const source = String(html ?? '');
  return ATS_SIGNATURES.filter((s) => s.test.test(source)).map((s) => s.id);
}
