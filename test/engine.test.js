import test from 'node:test';
import assert from 'node:assert/strict';
import { analyze, formatText, formatJson } from '../src/core.js';

const EXAMPLE = "API=http://api.example.com/v1\nCALLBACK=https://example.com/cb?token=abc&token=def&email=a@b.co\nWEBHOOK=https://example.com/hook\n";
test('analyzes the bundled example', () => {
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
test('formats text and JSON reports', () => {
  const r = analyze(EXAMPLE);
  assert.match(formatText(r), /URL Audit/);
  assert.equal(JSON.parse(formatJson(r)).items.length, r.items.length);
});
test('handles empty input without throwing', () => {
  const r = analyze('');
  assert.ok(Array.isArray(r.items));
});
