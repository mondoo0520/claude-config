// Talks MCP over HTTP to a server URL: initialize, tools/list, and optionally one tool call.
// Usage: node mcp-probe-http.mjs <label> <url> [toolName] [jsonArgs]
const [label, url, toolName, toolArgs] = process.argv.slice(2);
let sessionId = null;

async function rpc(body) {
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' };
  if (sessionId) headers['Mcp-Session-Id'] = sessionId;
  const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(60000) });
  const sid = res.headers.get('mcp-session-id');
  if (sid) sessionId = sid;
  const text = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status} ${text.slice(0, 200)}`);
  if (!text.trim()) return null;
  // Either plain JSON or server-sent events with "data: {...}" lines.
  const lines = text.split(/\r?\n/).filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trim());
  const payloads = lines.length ? lines : [text];
  for (const p of payloads) {
    try { const j = JSON.parse(p); if (j.id === body.id) return j; } catch {}
  }
  return null;
}

try {
  const init = await rpc({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'probe', version: '1.0.0' } } });
  const s = (init && init.result && init.result.serverInfo) || {};
  console.log(`${label}: server "${s.name}" version ${s.version}`);
  await rpc({ jsonrpc: '2.0', method: 'notifications/initialized' }).catch(() => {});
  let names = [];
  for (let i = 0; i < 10 && names.length === 0; i++) {
    const list = await rpc({ jsonrpc: '2.0', id: 2 + i, method: 'tools/list', params: {} });
    names = ((list && list.result && list.result.tools) || []).map((t) => t.name);
    if (names.length === 0) await new Promise((r) => setTimeout(r, 3000));
  }
  console.log(`${label}: ${names.length} tools: ${names.join(', ')}`);
  if (toolName) {
    const call = await rpc({ jsonrpc: '2.0', id: 50, method: 'tools/call', params: { name: toolName, arguments: toolArgs ? JSON.parse(toolArgs) : {} } });
    const r = call && (call.result || call.error);
    const text = r && r.content ? r.content.map((c) => c.text || `[${c.type}]`).join(' ') : JSON.stringify(r);
    console.log(`${label}: ${toolName} -> ${r && r.isError ? 'ERROR ' : ''}${String(text).replace(/\s+/g, ' ').slice(0, 700)}`);
  }
} catch (e) {
  console.log(`${label}: failed (${e.cause && e.cause.code ? e.cause.code : e.message})`);
}
