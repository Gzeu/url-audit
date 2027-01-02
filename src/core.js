/* Public facade — one import for CLI, tests and browser workbench. */
export { TOOL, VERSION, RULES, SEVERITY_WEIGHT, scoreReport, rulesFromFindings } from './rules.js';
export { analyze, normalizeInput, checksum, ingest, analyzeDocument } from './engine.js';
export { formatText, formatJson, formatMarkdown, formatSarif, compareReports } from './report.js';

export function runPipeline(raw, opts){
  return analyzeDocument(raw, opts);
}
