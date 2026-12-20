#!/usr/bin/env node
// travel.art MCP — local stdio bridge to the hosted server.
//
// The travel.art MCP server runs at https://mcp.travel.art/ and reads travel.art's
// live database (events, museum guides, layover plans, city itineraries, places).
// This bridge lets stdio-only MCP clients (and directory evaluators) use it:
// every JSON-RPC message read from stdin is POSTed to the hosted endpoint and the
// reply is written to stdout, one message per line. No data is bundled here, so
// answers are always as current as travel.art itself.
//
// Zero dependencies (Node 20+, built-in fetch). Endpoint override: MCP_URL.

import { createInterface } from "node:readline";

const ENDPOINT = process.env.MCP_URL || "https://mcp.travel.art/";
const VERSION = "2.2.0";
const TIMEOUT_MS = 30_000;

const write = (msg) => process.stdout.write(`${typeof msg === "string" ? msg : JSON.stringify(msg)}\n`);
const errorFor = (id, message) => ({ jsonrpc: "2.0", id: id ?? null, error: { code: -32603, message } });

async function forward(line) {
  let msg;
  try {
    msg = JSON.parse(line);
  } catch {
    write({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } });
    return;
  }
  const expectsReply = Array.isArray(msg) ? msg.some((m) => m && m.id !== undefined) : msg && msg.id !== undefined;
  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
        "user-agent": `travel-art-mcp-bridge/${VERSION}`,
      },
      body: line,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const text = (await res.text()).trim();
    if (res.status === 202 || !text) return; // notification accepted
    try {
      write(JSON.stringify(JSON.parse(text))); // one message per line
    } catch {
      if (expectsReply) write(errorFor(msg.id, `travel.art MCP returned HTTP ${res.status}`));
    }
  } catch (e) {
    if (expectsReply) write(errorFor(Array.isArray(msg) ? null : msg.id, `travel.art MCP endpoint unreachable (${e.name === "TimeoutError" ? "timeout" : e.message})`));
  }
}

// Messages are forwarded in order; replies keep that order.
let queue = Promise.resolve();
const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", (line) => {
  if (!line.trim()) return;
  queue = queue.then(() => forward(line));
});
rl.on("close", () => {
  queue.then(() => process.exit(0));
});
console.error(`travel.art MCP stdio bridge ${VERSION} → ${ENDPOINT}`);
