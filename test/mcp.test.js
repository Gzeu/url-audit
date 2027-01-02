import test from 'node:test';
import assert from 'node:assert/strict';
import { handleMcpLine, TOOLS } from '../mcp.js';

test('MCP initialize and tools/list advertise the deterministic tools', () => {
  const init = handleMcpLine(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize' }));
  assert.equal(init.result.protocolVersion, '2024-11-05');
  assert.ok(init.result.capabilities.tools);
  const list = handleMcpLine(JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list' }));
  assert.equal(list.result.tools.length, TOOLS.length);
});

test('MCP tools/call returns the same deterministic JSON report every time', () => {
  const msg = JSON.stringify({ jsonrpc: '2.0', id: 3, method: 'tools/call',
    params: { name: 'analyze', arguments: { input: "example input\nline two" } } });
  const first = handleMcpLine(msg);
  const second = handleMcpLine(msg);
  assert.equal(first.result.content[0].text, second.result.content[0].text);
  const report = JSON.parse(first.result.content[0].text);
  assert.equal(report.tool, "url-audit");
  assert.ok(Array.isArray(report.items));
});

test('MCP malformed JSON and unknown methods return JSON-RPC errors', () => {
  assert.equal(handleMcpLine('{not json').error.code, -32700);
  assert.equal(handleMcpLine('null').error.code, -32600);
  assert.equal(handleMcpLine(JSON.stringify({ jsonrpc: '2.0', id: 9, method: 'nope' })).error.code, -32601);
  assert.equal(handleMcpLine(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' })), null);
});
