#!/usr/bin/env node
import fs from 'node:fs';
import { analyze, formatText, formatJson } from './src/core.js';
const args = process.argv.slice(2);
const strict = args.includes('--strict'), asJson = args.includes('--json');
if (args.includes('--help') || args.includes('-h')) { console.log('node cli.js <path|-> [--json] [--strict] [--max-lines N]'); process.exit(0); }
const path = args.find(a => !a.startsWith('-')) || '-';
let raw;
try {
    raw = path === '-' ? fs.readFileSync(0, 'utf8') : fs.readFileSync(path, 'utf8');
} catch (e) {
    console.error(`Error reading file: ${e.message}`);
    process.exit(1);
}
try {
    const r = analyze(raw || '');
    process.stdout.write((asJson ? formatJson(r) : formatText(r)) + '\n');
    if (strict && (r.items || []).some(f => f.level === 'high')) process.exit(1);
} catch (e) {
    console.error(`Analysis error: ${e.message}`);
    process.exit(1);
}
