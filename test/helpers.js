import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { makeCtx } from "../src/paths.js";
import { bawaan } from "../src/remote.js";

export const KEY = "bwr_live_" + "a".repeat(40);
export const KEY2 = "bwr_live_" + "b".repeat(40);
export const KEY_EMPTY = "bwr_live_" + "e".repeat(40); // saldo 0
export const KEY_LIMIT = "bwr_live_" + "l".repeat(40); // saldo akun besar, batas kunci hampir habis

export function tmpHome() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "bwcli-home-"));
}

export function ctxFor(home, env = {}) {
  return makeCtx({ home, platform: "linux", env: { PATH: "", HOME: home, SHELL: "/bin/bash", ...env } });
}

export function cfg() {
  return bawaan();
}

export function write(p, s) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, s);
}

export const read = (p) => (fs.existsSync(p) ? fs.readFileSync(p, "utf8") : null);
export const mode = (p) => fs.statSync(p).mode & 0o777;

/** Router + portal tiruan. Mencatat setiap permintaan (method, url, header x-bwr-client). */
export function mockServer() {
  const log = [];
  let devicePolls = 0;
  const balance = { [KEY]: 9_000_000, [KEY2]: 9_000_000, [KEY_EMPTY]: 0, [KEY_LIMIT]: 9_000_000 };
  const srv = http.createServer((req, res) => {
    let body = "";
    req.on("data", (d) => (body += d));
    req.on("end", () => {
      const auth = String(req.headers.authorization || "").replace(/^Bearer\s+/, "") || req.headers["x-api-key"] || req.headers["x-goog-api-key"] || "";
      log.push({ method: req.method, url: req.url, client: req.headers["x-bwr-client"] || null, auth, body });
      const json = (code, o, h = {}) => {
        res.writeHead(code, { "content-type": "application/json", ...h });
        res.end(JSON.stringify(o));
      };
      let b = {};
      try {
        b = body ? JSON.parse(body) : {};
      } catch {
        /* */
      }
      const u = req.url;
      if (u === "/api/cli/v1/config") return json(404, {});
      if (u === "/api/device/start") return json(200, { device_code: "DC123", user_code: "ABCD-2345", verification_url: "http://x/akun/sambung?code=ABCD-2345", interval: 1, expires_in: 60 });
      if (u === "/api/device/poll") {
        devicePolls++;
        if (devicePolls < 2) return json(200, { status: "pending" });
        return json(200, { status: "ok", api_key: KEY, account: { email: "uji@contoh.id" } });
      }
      if (u === "/v1/models" && req.method === "GET") {
        return json(200, { data: ["bw-swift", "bw-focus", "bw-pro", "deepseek-v4-pro"].map((id) => ({ id, capabilities: { tools: true }, bangunweb: { kind: "text", serves: "pemasok-rahasia" }, pricing: { input_per_million: 500 } })) });
      }
      if (u === "/v1/setup/opencode") return json(200, { config: { provider: { bangunweb: { models: { "bw-swift": { name: "Swift", limit: { context: 128000, output: 16384 } }, "bw-focus": { name: "Focus", limit: { context: 128000, output: 16384 } } } } } } });
      if (!(auth in balance)) return json(401, { error: { type: "authentication_error", message: "Kunci API tidak dikenal." } });
      if (u === "/api/cli/v1/lapor") return json(200, { ok: true });
      if (u === "/v1/account") {
        const lim = auth === KEY_LIMIT ? { key_limit: 300_000, key_tokens_used: 299_000 } : { key_limit: null, key_tokens_used: 0 };
        return json(200, { email: "uji@contoh.id", key_name: "Uji", tokens_remaining: balance[auth], ...lim, last_7_days: { requests: 3, billed_tokens: 1000 } });
      }
      if (balance[auth] <= 0) return json(402, { error: { type: "insufficient_quota", message: "Saldo token tidak cukup. Isi ulang di /akun/ai" } });
      const model = b.model || (u.match(/models\/([^:]+):/) || [])[1];
      if (model && !["bw-swift", "bw-focus", "bw-pro", "deepseek-v4-pro"].includes(model)) return json(404, { error: { type: "model_not_found", message: "no model" } });
      if (u === "/v1/messages") return json(200, { content: [{ type: "text", text: "SIAP" }] });
      if (u === "/v1/responses") return json(200, { output_text: "SIAP" });
      if (u.startsWith("/v1beta/models/")) return json(200, { candidates: [{ content: { parts: [{ text: "SIAP" }] } }] });
      if (u === "/v1/chat/completions") {
        if (b.stream) {
          res.writeHead(200, { "content-type": "text/event-stream" });
          res.write('data: {"choices":[{"delta":{"content":"SI"}}]}\n\n');
          res.write('data: {"choices":[{"delta":{"content":"AP"},"finish_reason":"stop"}]}\n\n');
          res.end("data: [DONE]\n\n");
          return;
        }
        if (b.tools) return json(200, { choices: [{ message: { content: null, tool_calls: [{ id: "c1", type: "function", function: { name: "get_weather", arguments: '{"city":"Jakarta"}' } }] } }] });
        return json(200, { choices: [{ message: { content: "SIAP" } }] });
      }
      return json(404, { error: { message: "not found " + u } });
    });
  });
  return new Promise((resolve) => {
    srv.listen(0, "127.0.0.1", () => {
      const base = `http://127.0.0.1:${srv.address().port}`;
      resolve({ base, log, close: () => new Promise((r) => srv.close(r)), resetDevice: () => (devicePolls = 0) });
    });
  });
}
