/* Stable text / JSON / Markdown / SARIF renderers and baseline diffing. */
import { TOOL, VERSION, RULES, scoreReport } from './rules.js';

function itemsOf(r){ return Array.isArray(r && r.items) ? r.items : []; }
function scoreOf(r){ return typeof r === 'object' && r !== null && typeof r.score === 'number' ? r.score : scoreReport(r).score; }
function sig(f){ return (f.id || 'RULE') + '|' + (f.where || '') + '|' + (f.message || ''); }

export function formatText(r){
  const m = (r && r.metrics) || {};
  const lines = [
    '=== ' + TOOL + ' v' + VERSION + ' ===',
    r.summary || '',
    'Score: ' + scoreOf(r) + '/100 (' + (r.grade || scoreReport(r).grade) + ')',
    'Metrics: ' + Object.keys(m).filter(function(k){ return typeof m[k] !== 'object'; }).map(function(k){ return k + '=' + m[k]; }).join(', '),
    '',
    'Findings (' + itemsOf(r).length + '):'
  ];
  itemsOf(r).forEach(function(f, i){
    lines.push((i + 1) + '). [' + (f.level || 'info') + '] ' + (f.where || '-') + ' ' + (f.id || '') + ': ' + (f.message || ''));
    if (f.fix) lines.push('    fix: ' + f.fix);
  });
  return lines.join('\n');
}

export function formatJson(r){ return JSON.stringify(r, null, 2); }

export function formatMarkdown(r){
  const m = (r && r.metrics) || {};
  const lines = [
    '# ' + TOOL + ' report', '',
    r.summary || '', '',
    '- Score: ' + scoreOf(r) + '/100 (' + (r.grade || scoreReport(r).grade) + ')',
    '- Findings: ' + itemsOf(r).length,
    '- Checksum: ' + (m.checksum || '-'), '',
    '| Level | ID | Where | Message |',
    '| --- | --- | --- | --- |'
  ];
  itemsOf(r).forEach(function(f){
    const clean = function(v){ return String(v == null ? '' : v).replace(/\|/g, '\\|').replace(/\n/g, ' '); };
    lines.push('| ' + clean(f.level || 'info') + ' | ' + clean(f.id || '') + ' | ' + clean(f.where || '-') + ' | ' + clean(f.message || '') + ' |');
  });
  return lines.join('\n') + '\n';
}

export function formatSarif(r){
  const levelMap = { high: 'error', warn: 'warning', info: 'note' };
  return JSON.stringify({
    '$schema': 'https://json.schemastore.org/sarif-2.1.0.json',
    version: '2.1.0',
    runs: [{
      tool: { driver: { name: TOOL, version: VERSION, rules: RULES.map(function(x){ return { id: x.id, shortDescription: { text: x.message }, help: { text: x.fix || x.message } }; }) } },
      results: itemsOf(r).map(function(f){
        return { ruleId: f.id || 'RULE', level: levelMap[f.level] || 'note', message: { text: f.message || '' }, locations: [{ physicalLocation: { artifactLocation: { uri: f.where || 'input' } } }] };
      })
    }]
  }, null, 2);
}

export function compareReports(baseline, current){
  const b = new Set(itemsOf(baseline).map(sig)), c = new Set(itemsOf(current).map(sig));
  const added = itemsOf(current).filter(function(f){ return !b.has(sig(f)); });
  const resolved = itemsOf(baseline).filter(function(f){ return !c.has(sig(f)); });
  const bScore = scoreOf(baseline), cScore = scoreOf(current);
  return {
    baselineScore: bScore, currentScore: cScore, scoreDelta: cScore - bScore,
    added: added, resolved: resolved,
    regression: added.some(function(f){ return f.level === 'high'; })
  };
}
