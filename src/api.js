// Panggilan ke router BangunWeb + login 1 klik (device flow) + klasifikasi galat ke bahasa awam.
import { spawn } from "node:child_process";
import { VERSION, sleep } from "./util.js";
import { PORTAL, ROUTER } from "./remote.js";
import { t } from "./i18n.js";

let fetchImpl = (...a) => globalThis.fetch(...a);
export function setFetch(f) {
  fetchImpl = f;
}

export const clientHeader = (agent = "cli") => `bangunweb-cli/${VERSION} ${agent}`;

async function req(url, { method = "GET", headers = {}, body, timeoutMs = 30000, agent = "cli" } = {}) {
  const started = Date.now();
  const h = { accept: "application/json", "user-agent": `bangunweb-cli/${VERSION}`, "x-bwr-client": clientHeader(agent), ...headers };
  if (body !== undefined && typeof body !== "string") {
    h["content-type"] = "application/json";
    body = JSON.stringify(body);
  }
  try {
    const r = await fetchImpl(url, { method, headers: h, body, signal: AbortSignal.timeout(timeoutMs) });
    const text = await r.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      /* bukan JSON */
    }
    return { ok: r.ok, status: r.status, json, text, ms: Date.now() - started, headers: r.headers };
  } catch (e) {
    return { ok: false, status: 0, error: e, ms: Date.now() - started };
  }
}

const auth = (key) => ({ authorization: `Bearer ${key}` });

export async function account(key, agent) {
  return req(`${ROUTER()}/v1/account`, { headers: auth(key), timeoutMs: 20000, agent });
}

export async function models(key) {
  const r = await req(`${ROUTER()}/v1/models`, { headers: key ? auth(key) : {}, timeoutMs: 20000 });
  if (r.ok && Array.isArray(r.json?.data)) r.list = r.json.data;
  return r;
}

export async function setupOpencode() {
  const r = await req(`${ROUTER()}/v1/setup/opencode`, { timeoutMs: 15000 });
  return r.ok ? r.json?.config?.provider?.bangunweb?.models || null : null;
}

// Nonce acak: jawaban tembolok tidak boleh menyamarkan model yang sedang mati.
const PROMPT_BASE = "Reply with exactly one word: SIAP";
let PROMPT = PROMPT_BASE;
const freshPrompt = () => (PROMPT = `${PROMPT_BASE} (ref ${Math.random().toString(36).slice(2, 8)})`);

/** Satu permintaan nyata sesuai format agen. Mengembalikan {ok, ms, text, status, err}. */
export async function testRequest(format, key, model, agent, { stream = false, tools = false } = {}) {
  freshPrompt();
  const base = ROUTER();
  let r;
  if (format === "anthropic") {
    r = await req(`${base}/v1/messages`, {
      method: "POST",
      agent,
      headers: { ...auth(key), "anthropic-version": "2023-06-01" },
      body: { model, max_tokens: 800, messages: [{ role: "user", content: PROMPT }] },
      timeoutMs: 120000,
    });
    if (r.ok) r.text = (r.json?.content || []).filter((b) => b.type === "text").map((b) => b.text).join("");
  } else if (format === "responses") {
    r = await req(`${base}/v1/responses`, {
      method: "POST",
      agent,
      headers: auth(key),
      body: { model, input: PROMPT, max_output_tokens: 800 },
      timeoutMs: 120000,
    });
    if (r.ok) {
      const j = r.json || {};
      r.text = j.output_text || (j.output || []).flatMap((o) => o.content || []).map((c) => c.text || "").join("");
    }
  } else if (format === "gemini") {
    r = await req(`${base}/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      agent,
      headers: { "x-goog-api-key": key },
      body: { contents: [{ role: "user", parts: [{ text: PROMPT }] }], generationConfig: { maxOutputTokens: 800 } },
      timeoutMs: 120000,
    });
    if (r.ok) r.text = (r.json?.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("");
  } else if (stream) {
    return streamTest(key, model, agent);
  } else if (tools) {
    r = await req(`${base}/v1/chat/completions`, {
      method: "POST",
      agent,
      headers: auth(key),
      body: {
        model,
        max_tokens: 800,
        messages: [{ role: "user", content: "What is the weather in Jakarta? Use the get_weather tool." }],
        tools: [
          {
            type: "function",
            function: {
              name: "get_weather",
              description: "Get current weather for a city",
              parameters: { type: "object", properties: { city: { type: "string" } }, required: ["city"] },
            },
          },
        ],
        tool_choice: "auto",
      },
      timeoutMs: 120000,
    });
    if (r.ok) {
      const msg = r.json?.choices?.[0]?.message || {};
      r.toolCalled = Array.isArray(msg.tool_calls) && msg.tool_calls.some((c) => c.function?.name === "get_weather");
      r.text = msg.content || "";
    }
  } else {
    r = await req(`${base}/v1/chat/completions`, {
      method: "POST",
      agent,
      headers: auth(key),
      body: { model, max_tokens: 800, messages: [{ role: "user", content: PROMPT }] },
      timeoutMs: 120000,
    });
    if (r.ok) r.text = r.json?.choices?.[0]?.message?.content || "";
  }
  if (r.ok && r.headers) r.served = r.headers.get("x-bwr-model") || null;
  return r;
}

async function streamTest(key, model, agent) {
  const started = Date.now();
  try {
    const res = await fetchImpl(`${ROUTER()}/v1/chat/completions`, {
      method: "POST",
      headers: { ...auth(key), "content-type": "application/json", "x-bwr-client": clientHeader(agent), "user-agent": `bangunweb-cli/${VERSION}` },
      body: JSON.stringify({ model, stream: true, max_tokens: 800, messages: [{ role: "user", content: PROMPT }] }),
      signal: AbortSignal.timeout(120000),
    });
    if (!res.ok) {
      const text = await res.text();
      let json = null;
      try {
        json = JSON.parse(text);
      } catch {
        /* */
      }
      return { ok: false, status: res.status, json, text, ms: Date.now() - started };
    }
    const raw = await res.text();
    let chunks = 0;
    let text = "";
    let done = false;
    for (const line of raw.split(/\r?\n/)) {
      if (!line.startsWith("data:")) continue;
      const d = line.slice(5).trim();
      if (d === "[DONE]") {
        done = true;
        continue;
      }
      try {
        const j = JSON.parse(d);
        chunks++;
        const delta = j.choices?.[0]?.delta || {};
        text += delta.content || "";
        if (j.choices?.[0]?.finish_reason) done = true;
      } catch {
        /* abaikan baris non-JSON */
      }
    }
    return { ok: chunks > 0 && done, status: res.status, chunks, text, ms: Date.now() - started };
  } catch (e) {
    return { ok: false, status: 0, error: e, ms: Date.now() - started };
  }
}

// ── Lapor aktivasi (POST /api/cli/v1/lapor) ─────────────────────────────────

export const telemetryOff = () =>
  process.env.BANGUNWEB_NO_TELEMETRY === "1" || process.env.DO_NOT_TRACK === "1" || process.env.BANGUNWEB_OFFLINE === "1";

/**
 * Lapor hasil uji per agen ke portal (ukur aktivasi). Isi: nama agen, versi CLI, ok/gagal + kode galat.
 * Sekali coba, timeout pendek, galat diabaikan. Mati dengan BANGUNWEB_NO_TELEMETRY=1.
 */
export async function lapor(key, agen, { ok, status, kode } = {}, { timeoutMs = 4000 } = {}) {
  if (telemetryOff() || !key) return { ok: false, skipped: true };
  const body = { agen, versi: VERSION, hasil: ok ? "ok" : "gagal" };
  if (!ok) {
    body.kode = Number(status) || 0;
    body.galat = String(kode || "").slice(0, 40);
  }
  return req(`${PORTAL()}/api/cli/v1/lapor`, { method: "POST", agent: agen, headers: auth(key), body, timeoutMs });
}

/** Lapor banyak agen sekaligus (paralel); tidak pernah melempar galat, tidak menunda lama. */
export async function laporSemua(key, tests) {
  if (telemetryOff() || !key || !tests?.length) return [];
  return Promise.all(tests.map((x) => lapor(key, x.id, { ok: x.ok, status: x.status, kode: x.why?.kode }).catch(() => null)));
}

// ── Login 1 klik (device flow /api/device/*) ────────────────────────────────

export async function deviceStart(client) {
  return req(`${PORTAL()}/api/device/start`, { method: "POST", body: { client }, timeoutMs: 20000 });
}

export async function devicePoll(deviceCode) {
  return req(`${PORTAL()}/api/device/poll`, { method: "POST", body: { device_code: deviceCode }, timeoutMs: 20000 });
}

/**
 * Jalankan device flow sampai disetujui. onStart({url, code}) dipanggil sekali.
 * Hasil: {ok, key, account} atau {ok:false, reason: denied|expired|timeout|error, msg}.
 */
export async function deviceLogin(client, { onStart, onTick, maxWaitMs = 10 * 60 * 1000 } = {}) {
  const s = await deviceStart(client);
  if (!s.ok || !s.json?.device_code) return { ok: false, reason: "error", msg: describe(s).msg };
  const { device_code, user_code, verification_url, interval = 3 } = s.json;
  onStart?.({ url: verification_url, code: user_code });
  const until = Date.now() + Math.min(maxWaitMs, (s.json.expires_in || 600) * 1000);
  let wait = Math.max(2, Number(interval) || 3) * 1000;
  while (Date.now() < until) {
    await sleep(wait);
    onTick?.();
    const p = await devicePoll(device_code);
    if (p.status === 429) {
      wait = Math.min(wait + 2000, 10000);
      continue;
    }
    const st = p.json?.status;
    if (st === "ok" && p.json.api_key) return { ok: true, key: p.json.api_key, account: p.json.account || {} };
    if (st === "denied") return { ok: false, reason: "denied" };
    if (st === "expired" || p.status === 410) return { ok: false, reason: "expired" };
  }
  return { ok: false, reason: "expired" };
}

/** Buka URL di browser. Tidak melempar galat; false bila tidak ada cara membuka. */
export function openBrowser(url, ctx) {
  if (process.env.BANGUNWEB_NO_BROWSER === "1") return false;
  let cmd;
  let args;
  if (ctx.isWin) {
    cmd = "rundll32";
    args = ["url.dll,FileProtocolHandler", url];
  } else if (ctx.platform === "darwin") {
    cmd = "open";
    args = [url];
  } else if (ctx.isTermux) {
    cmd = "termux-open-url";
    args = [url];
  } else {
    if (!ctx.env.DISPLAY && !ctx.env.WAYLAND_DISPLAY && !ctx.env.BROWSER) return false; // VPS/SSH
    cmd = ctx.env.BROWSER || "xdg-open";
    args = [url];
  }
  try {
    const p = spawn(cmd, args, { stdio: "ignore", detached: true, windowsHide: true });
    p.on("error", () => {});
    p.unref();
    return true;
  } catch {
    return false;
  }
}

// ── Galat → bahasa awam ─────────────────────────────────────────────────────

/**
 * Terjemahkan hasil req() yang gagal menjadi {kode, msg, fix, tautan}.
 * links: tautan dari config publik (beli, coba, kunci).
 */
export function describe(r, { model, links = {} } = {}) {
  const host = (() => {
    try {
      return new URL(ROUTER()).host;
    } catch {
      return "router.bangunweb.com";
    }
  })();
  if (!r || r.status === 0) {
    const e = r?.error || {};
    const code = e.cause?.code || e.code || e.name || "";
    if (/ENOTFOUND|EAI_AGAIN/.test(code)) return { kode: "dns", msg: t("e_dns", { host }) };
    if (/CERT|SELF_SIGNED|UNABLE_TO|ERR_TLS/.test(code)) return { kode: "tls", msg: t("e_tls", { code }) };
    if (/TIMEOUT|Timeout|AbortError|ETIMEDOUT|ECONNRESET|ECONNREFUSED|UND_ERR/.test(code))
      return { kode: "timeout", msg: t("e_timeout", { host }) };
    return { kode: "net", msg: t("e_net", { host, msg: e.cause?.message || e.message || String(e) }) };
  }
  const err = r.json?.error || {};
  const raw = String(err.message || r.json?.message || r.text || "").slice(0, 300);
  const type = String(err.type || err.code || "");
  const s = r.status;
  if (s === 401) return { kode: "401", msg: t("e_401"), fix: t("e_401_fix", { url: links.kunci || `${PORTAL()}/akun/ai` }) };
  if (s === 402) {
    if (/batas token|limit/i.test(raw)) return { kode: "402_limit", msg: t("e_402_limit"), fix: t("e_402_limit_fix", { url: links.kunci || "" }) };
    return { kode: "402", msg: t("e_402"), saldo: true };
  }
  if (s === 403) {
    if (/pernah membeli|purchase|Claude/i.test(raw)) return { kode: "403_claude", msg: t("e_403_claude"), fix: t("e_403_claude_fix", { url: links.beli || "" }) };
    return { kode: "403", msg: t("e_403", { msg: raw }) };
  }
  if (s === 404 || /model_not_found/.test(type)) return { kode: "404", msg: t("e_404", { model: model || "?" }), fix: t("e_404_fix") };
  if (s === 429) return { kode: "429", msg: t("e_429"), fix: t("e_429_fix") };
  if (s >= 500) return { kode: "5xx", msg: t("e_5xx", { status: s }), fix: t("e_5xx_fix") };
  return { kode: String(s), msg: t("e_other", { status: s, msg: raw }) };
}
