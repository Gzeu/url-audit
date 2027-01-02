/* Deterministic ingest -> normalize -> analyze -> score pipeline. Pure ESM. */
import { TOOL, VERSION, scoreReport, rulesFromFindings } from './rules.js';

export const analyze = function(raw) {
      const items = [], hosts = {}, schemes = {};
      const found = String(raw || "").match(/https?:\/\/[^\s"'<>)]+/g) || [];
      const sensitive = /token|key|secret|pass|auth|email|ssn|session/i;
      found.forEach((u, i) => {
        try {
          const p = new URL(u);
          hosts[p.host] = (hosts[p.host] || 0) + 1;
          schemes[p.protocol] = (schemes[p.protocol] || 0) + 1;
          if (p.protocol !== "https:") items.push({id:"INSECURE_SCHEME", level:"high", where:p.host, message:"URL uses " + p.protocol});
          const seen = new Set();
          for (const [k, v] of p.searchParams) {
            if (seen.has(k)) items.push({id:"DUPLICATE_PARAM", level:"warn", where:p.pathname, message:"Repeated query parameter '" + k + "'"});
            seen.add(k);
            if (sensitive.test(k)) items.push({id:"SENSITIVE_PARAM", level:"high", where:p.host + p.pathname, message:"Sensitive value in query parameter '" + k + "'"});
          }
        } catch (e) { items.push({id:"INVALID_URL", level:"warn", where:"#" + (i+1), message:"Cannot parse URL"}); }
      });
      return {
        tool: "url-audit",
        summary: "Inspected " + found.length + " URLs across " + Object.keys(hosts).length + " hosts.",
        metrics: {urls:found.length, hosts:Object.keys(hosts).length, findings:items.length, schemes},
        items
      };
    };

export function normalizeInput(raw, opts){
  let text = String(raw == null ? '' : raw).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const maxLines = Math.max(1, Number(opts && opts.maxLines) || 100000);
  const lines = text.split('\n');
  const truncated = lines.length > maxLines;
  return { text: truncated ? lines.slice(0, maxLines).join('\n') : text, truncated: truncated };
}

export function checksum(text){
  let h = 2166136261;
  const s = String(text || '');
  for (let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function ingest(raw, opts){
  const norm = normalizeInput(raw, opts);
  const bytes = new TextEncoder().encode(norm.text).length;
  return { text: norm.text, bytes: bytes, lines: norm.text ? norm.text.split('\n').length : 0, checksum: checksum(norm.text), truncated: norm.truncated };
}

export function analyzeDocument(raw, opts){
  const input = ingest(raw, opts);
  const parsed = analyze(input.text, opts) || { summary: '', metrics: {}, items: [] };
  const sc = scoreReport(parsed);
  const items = Array.isArray(parsed.items) ? parsed.items : [];
  return {
    tool: TOOL,
    version: VERSION,
    summary: parsed.summary || '',
    metrics: Object.assign({}, parsed.metrics || {}, {
      bytes: input.bytes, lines: input.lines, checksum: input.checksum,
      findings: items.length, score: sc.score, grade: sc.grade,
      high: sc.counts.high, warn: sc.counts.warn, info: sc.counts.info
    }),
    score: sc.score,
    grade: sc.grade,
    counts: sc.counts,
    items: items,
    rules: rulesFromFindings(parsed)
  };
}
