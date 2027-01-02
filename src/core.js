/* Public facade — one import for CLI, tests and browser workbench. */
import { TOOL, VERSION, RULES, SEVERITY_WEIGHT, scoreReport, rulesFromFindings } from './rules.js';
import { analyze, normalizeInput, checksum, ingest, analyzeDocument } from './engine.js';
import { formatText, formatJson, formatMarkdown, formatSarif, compareReports } from './report.js';
export { TOOL, VERSION, RULES, SEVERITY_WEIGHT, scoreReport, rulesFromFindings };
export { analyze, normalizeInput, checksum, ingest, analyzeDocument };
export { formatText, formatJson, formatMarkdown, formatSarif, compareReports };

export function runPipeline(raw, opts){
  return analyzeDocument(raw, opts);
}
