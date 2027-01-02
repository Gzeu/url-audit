import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { analyze, analyzeDocument, runPipeline, scoreReport, formatText, formatJson, formatMarkdown, formatSarif, compareReports } from '../src/core.js';

const EXAMPLE = "API=http://api.example.com/v1\nCALLBACK=https://example.com/cb?token=abc&token=def&email=a@b.co\nWEBHOOK=https://example.com/hook\n";

test('analyzes the bundled example with the catalog assertion', () => {
  const r = analyze(EXAMPLE);
  assert.ok(r && typeof r.summary === 'string');
  assert.ok(Array.isArray(r.items));
  const check = function(r, assert) {
      assert.equal(r.metrics.urls, 3);
      assert.ok(r.items.some(x => x.id === "INSECURE_SCHEME"));
      assert.ok(r.items.some(x => x.id === "SENSITIVE_PARAM"));
    };
  check(r, assert);
});

test('pipeline produces stable metrics, score, grade and rules', () => {
  const a = runPipeline(EXAMPLE), b = runPipeline(EXAMPLE);
  assert.equal(formatJson(a), formatJson(b));
  assert.ok(a.score >= 0 && a.score <= 100);
  assert.ok(['A','B','C','D','E'].includes(a.grade));
  assert.equal(a.metrics.checksum, b.metrics.checksum);
  assert.ok(Array.isArray(a.rules));
  assert.deepEqual(scoreReport({ items: [] }).counts, { high: 0, warn: 0, info: 0 });
});

test('all report renderers produce parseable output', () => {
  const r = runPipeline(EXAMPLE);
  assert.match(formatText(r), new RegExp("url-audit"));
  assert.equal(JSON.parse(formatJson(r)).items.length, r.items.length);
  assert.match(formatMarkdown(r), /\| Level \| ID \| Where \| Message \|/);
  const sarif = JSON.parse(formatSarif(r));
  assert.equal(sarif.version, '2.1.0');
  assert.equal(sarif.runs[0].results.length, r.items.length);
});

test('baseline diff detects regressions and resolutions', () => {
  const base = runPipeline(''), cur = runPipeline(EXAMPLE);
  const d = compareReports(base, cur);
  assert.ok(Array.isArray(d.added) && Array.isArray(d.resolved));
  assert.equal(typeof d.scoreDelta, 'number');
  assert.equal(typeof d.regression, 'boolean');
  assert.deepEqual(compareReports(cur, cur).added, []);
});

test('empty input and strict line cap never throw', () => {
  assert.ok(Array.isArray(analyzeDocument('').items));
  assert.ok(Array.isArray(analyzeDocument(EXAMPLE, { maxLines: 1 }).items));
});

test('CLI help, report format and strict gate behave as documented', () => {
  const help = execFileSync(process.execPath, ['cli.js', '--help'], { encoding: 'utf8' });
  assert.match(help, /Subcommands:/);
  const res = execFileSync(process.execPath, ['cli.js', 'check', 'examples/sample.txt', '--format=json'], { encoding: 'utf8' });
  const report = JSON.parse(res);
  assert.equal(report.tool, "url-audit");
  const hasHigh = (report.items || []).some(function(f){ return f.level === 'high'; });
  let code = 0, out = res;
  try {
    out = execFileSync(process.execPath, ['cli.js', 'check', 'examples/sample.txt', '--strict', '--format=json'], { encoding: 'utf8' });
  } catch (e) {
    code = e.status;
    out = e.stdout || '';
  }
  assert.equal(code, hasHigh ? 1 : 0);
  assert.equal(JSON.parse(out).tool, "url-audit");
});
