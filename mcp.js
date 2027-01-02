/* Zero-dependency MCP-compatible stdio JSON-RPC 2.0 adapter for url-audit.
   Speaks line-delimited JSON on stdin/stdout; no network calls, no runtime deps. */
import { TOOL, VERSION, runPipeline, formatJson } from './src/core.js';

export const TOOLS = [
  { name: 'analyze', description: 'Analyze input text and return the versioned JSON report.',
    inputSchema: { type: 'object', properties: { input: { type: 'string' }, maxLines: { type: 'integer' } }, required: ['input'] } },
  { name: 'check', description: 'Run the strict quality gate and report whether high-severity findings exist.',
    inputSchema: { type: 'object', properties: { input: { type: 'string' }, maxLines: { type: 'integer' } }, required: ['input'] } }
];

export function handleMcpLine(line){
  let msg;
  try { msg = JSON.parse(String(line || '{}')); }
  catch (e) { return { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }; }
  if (!msg || typeof msg !== 'object' || Array.isArray(msg))
    return { jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid Request' } };
  const hasId = Object.prototype.hasOwnProperty.call(msg, 'id');
  const id = hasId ? msg.id : null;
  /* JSON-RPC 2.0 notifications (no id) receive no response at all. */
  if (!hasId) return null;
  const method = msg && msg.method;
  if (method === 'initialize') {
    return { jsonrpc: '2.0', id: id, result: { protocolVersion: '2024-11-05',
      capabilities: { tools: {} }, serverInfo: { name: TOOL, version: VERSION } } };
  }
  if (method === 'tools/list') return { jsonrpc: '2.0', id: id, result: { tools: TOOLS } };
  if (method === 'tools/call') {
    const name = msg.params && msg.params.name;
    const args = (msg.params && msg.params.arguments) || {};
    const input = typeof args.input === 'string' ? args.input : '';
    if (name !== 'analyze' && name !== 'check')
      return { jsonrpc: '2.0', id: id, error: { code: -32601, message: 'Unknown tool: ' + String(name) } };
    const r = runPipeline(input, { maxLines: Number(args.maxLines) || 100000 });
    const data = name === 'check' ? { report: r, strictPass: !(r.items || []).some(function(f){ return f.level === 'high'; }) } : r;
    return { jsonrpc: '2.0', id: id, result: { content: [{ type: 'text', text: formatJson(data) }], isError: false } };
  }
  return { jsonrpc: '2.0', id: id, error: { code: -32601, message: 'Method not found' } };
}

export function startMcpStdio(){
  let buf = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', function(chunk){
    buf += chunk;
    let idx;
    while ((idx = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, idx).trim();
      buf = buf.slice(idx + 1);
      if (!line) continue;
      const resp = handleMcpLine(line);
      if (resp !== null) process.stdout.write(JSON.stringify(resp) + '\n');
    }
  });
}

if (typeof process !== 'undefined' && process.argv && process.argv[1] && process.argv[1].endsWith('mcp.js'))
  startMcpStdio();
