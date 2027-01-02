#!/usr/bin/env node
import fs from 'node:fs';
import { runPipeline, formatText, formatJson, formatMarkdown, formatSarif, compareReports } from './src/core.js';
const argv = process.argv.slice(2);
const cmd = argv[0] && !argv[0].startsWith('-') ? argv[0] : 'analyze';
const rest = cmd === argv[0] ? argv.slice(1) : argv;
const flags = rest.filter(function(a){ return a.startsWith('-'); });
const pos = rest.filter(function(a){ return !a.startsWith('-'); });
const has = function(f){ return flags.indexOf(f) >= 0 || flags.some(function(a){ return a.indexOf(f + '=') === 0; }); };
const flagVal = function(f){ const hit = flags.find(function(a){ return a.indexOf(f + '=') === 0; }); return hit ? hit.slice(f.length + 1) : null; };
const fmt = flagVal('--format') || (has('--json') ? 'json' : 'text');
const strict = has('--strict');
const maxLines = Number(flagVal('--max-lines')) || 100000;
const read = function(p){ return !p || p === '-' ? fs.readFileSync(0, 'utf8') : fs.readFileSync(p, 'utf8'); };
const emit = function(r, format){
  if (format === 'json') console.log(formatJson(r));
  else if (format === 'md' || format === 'markdown') process.stdout.write(formatMarkdown(r));
  else if (format === 'sarif') console.log(formatSarif(r));
  else console.log(formatText(r));
};
const usage = "node cli.js <path|-> [--json] [--strict] [--max-lines N]\n\nSubcommands:\n  analyze  Produce a report (default)\n  check    Strict quality gate\n  diff     Compare a baseline JSON against current input\n  fmt      Convert a report to --format=text|json|md|sarif\n  init     Write examples/sample.txt\n  help     Show this help";
if (has('--help') || has('-h') || cmd === 'help') { console.log(usage); process.exit(0); }
if (cmd === 'init') {
  fs.mkdirSync('examples', { recursive: true });
  fs.writeFileSync('examples/sample.txt', "API=http://api.example.com/v1\nCALLBACK=https://example.com/cb?token=abc&token=def&email=a@b.co\nWEBHOOK=https://example.com/hook\n", 'utf8');
  console.log('Wrote examples/sample.txt');
  process.exit(0);
}
if (['analyze', 'check', 'diff', 'fmt'].indexOf(cmd) < 0) {
  console.error('Unknown command: ' + cmd + '\n' + usage);
  process.exit(2);
}
try {
  if (cmd === 'diff') {
    if (!pos[0]) throw new Error('diff requires a baseline JSON path');
    const base = JSON.parse(fs.readFileSync(pos[0], 'utf8'));
    const cur = runPipeline(read(pos[1]), { maxLines: maxLines });
    const d = compareReports(base, cur);
    console.log(fmt === 'json' ? formatJson(d) : formatText(d));
    if (strict && d.regression) process.exit(1);
  } else if (cmd === 'fmt') {
    if (!pos[0]) throw new Error('fmt requires an input file');
    const r = runPipeline(read(pos[0]), { maxLines: maxLines });
    const outFormat = fmt === 'text' ? 'text' : fmt;
    emit(r, outFormat);
  } else {
    const r = runPipeline(read(pos[0]), { maxLines: maxLines });
    emit(r, fmt);
    if (strict && (r.items || []).some(function(f){ return f.level === 'high'; })) process.exit(1);
  }
} catch (e) {
  console.error('Error: ' + (e && e.message ? e.message : String(e)));
  process.exit(2);
}
