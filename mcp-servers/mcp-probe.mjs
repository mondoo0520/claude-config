// Starts an MCP server over stdio, sends initialize and tools/list, prints what it answers.
// Usage: node mcp-probe.mjs <label> <timeoutMs> <command> [args...]
// Extra env vars for the server: PROBE_ENV='{"NAME":"value"}'
import { spawn } from 'node:child_process';

const [label, timeoutMs, command, ...args] = process.argv.slice(2);
const extraEnv = process.env.PROBE_ENV ? JSON.parse(process.env.PROBE_ENV) : {};
const child = spawn(command, args, { env: { ...process.env, ...extraEnv }, stdio: ['pipe', 'pipe', 'pipe'] });

let buf = '';
let stderr = '';
let done = false;
const finish = (line) => {
  if (done) return;
  done = true;
  console.log(`${label}: ${line}`);
  try { child.kill(); } catch {}
  setTimeout(() => process.exit(0), 300);
};
const send = (msg) => child.stdin.write(JSON.stringify(msg) + '\n');

child.on('error', (e) => finish(`could not start (${e.code || e.message})`));
child.on('exit', (code) => finish(`exited early with code ${code}; stderr: ${stderr.slice(-300).replace(/\s+/g, ' ')}`));
child.stderr.on('data', (d) => { stderr += d; });
child.stdout.on('data', (d) => {
  buf += d;
  let i;
  while ((i = buf.indexOf('\n')) >= 0) {
    const line = buf.slice(0, i).trim();
    buf = buf.slice(i + 1);
    if (!line.startsWith('{')) continue;
    let msg;
    try { msg = JSON.parse(line); } catch { continue; }
    if (msg.id === 1 && msg.result) {
      const s = msg.result.serverInfo || {};
      console.log(`${label}: server "${s.name}" version ${s.version}, protocol ${msg.result.protocolVersion}`);
      send({ jsonrpc: '2.0', method: 'notifications/initialized' });
      send({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} });
    } else if (typeof msg.id === 'number' && msg.id >= 2) {
      const tools = (msg.result && msg.result.tools) || [];
      const names = tools.map((t) => t.name);
      // PROBE_RETRY=1: a server whose tools arrive later (from an app that connects to it) is asked again every 3 s.
      if (names.length === 0 && process.env.PROBE_RETRY) {
        setTimeout(() => send({ jsonrpc: '2.0', id: msg.id + 1, method: 'tools/list', params: {} }), 3000);
        continue;
      }
      finish(`${names.length} tools: ${names.slice(0, 40).join(', ')}${names.length > 40 ? ', …' : ''}`);
    } else if (msg.error) {
      finish(`error ${JSON.stringify(msg.error).slice(0, 200)}`);
    }
  }
});

send({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'probe', version: '1.0.0' } } });
setTimeout(() => finish(`no answer in ${timeoutMs} ms; stderr: ${stderr.slice(-300).replace(/\s+/g, ' ')}`), Number(timeoutMs));
