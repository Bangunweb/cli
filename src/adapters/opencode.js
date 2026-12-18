// OpenCode: ~/.config/opencode/opencode.json → provider "bangunweb" (@ai-sdk/openai-compatible).
// Sama dengan pemasang bangunweb.com/install: model & small_model bangunweb/..., daftar model dari /v1/setup/opencode.
import { opencodeConfig, findBin, joinp } from "../paths.js";
import { readJsonObject, parseJsonText, jsonText } from "../fsx.js";
import { isBwUrl, PROVIDER_ID, PROVIDER_NAME, show, showKey } from "./common.js";
import { PORTAL } from "../remote.js";

// Sama dengan pemasang lama bangunweb.com/install: instruksi agen BangunWeb + MCP akun (opsional).
const agentMd = () => `${PORTAL()}/bangunweb-agent.md`;
const MCP_ID = "bangunweb";
const okMcpKey = (k) => typeof k === "string" && /^[A-Za-z0-9_.|:-]{16,200}$/.test(k.trim());

export default {
  id: "opencode",
  nama: "OpenCode",
  format: "openai",
  bin: "opencode",
  run: "opencode",

  paths: (ctx) => [opencodeConfig(ctx)],

  detect(ctx) {
    const bin = findBin(ctx, "opencode", [joinp(ctx, ctx.home, ".opencode", "bin", ctx.isWin ? "opencode.exe" : "opencode")]);
    return { installed: !!bin, bin };
  },

  install: () => ({ show: "npm i -g opencode-ai", cmd: "npm", args: ["i", "-g", "opencode-ai"] }),

  inspect(ctx) {
    const file = opencodeConfig(ctx);
    const { data } = readJsonObject(file);
    const p = data?.provider?.[PROVIDER_ID];
    const url = p?.options?.baseURL || null;
    const usesBw = typeof data?.model === "string" && data.model.startsWith(PROVIDER_ID + "/");
    return {
      file,
      exists: data !== null,
      configured: !!p && isBwUrl(url) && usesBw,
      url: usesBw ? url : data?.model || url,
      key: typeof p?.options?.apiKey === "string" && !p.options.apiKey.startsWith("{env:") ? p.options.apiKey : null,
      keyEnvRef: typeof p?.options?.apiKey === "string" && p.options.apiKey.startsWith("{env:") ? p.options.apiKey : null,
      model: usesBw ? data.model.slice(PROVIDER_ID.length + 1) : data?.model || null,
    };
  },

  plan(ctx, o) {
    const file = opencodeConfig(ctx);
    const { data, raw, hadComment } = readJsonObject(file);
    const cfg = data ? { ...data } : {};
    const old = (cfg.provider && cfg.provider[PROVIDER_ID]) || {};
    const oo = old.options || {};
    // Daftar model: katalog /v1/setup/opencode (limit konteks benar); cadangan = daftar saran.
    let models = {};
    if (o.opencodeModels && Object.keys(o.opencodeModels).length) {
      for (const [id, m] of Object.entries(o.opencodeModels)) models[id] = { name: m.name || id, ...(m.limit ? { limit: m.limit } : {}) };
    } else {
      for (const id of o.models || [o.model]) models[id] = { name: id, limit: { context: 128000, output: 16384 } };
    }
    if (!models[o.model]) models[o.model] = { name: o.model, limit: { context: 128000, output: 16384 } };
    const options = { ...oo, baseURL: o.router.openai, apiKey: o.key };
    // Pengguna yang sengaja memakai {env:BANGUNWEB_API_KEY} tetap dihormati.
    if (typeof oo.apiKey === "string" && oo.apiKey.startsWith("{env:")) options.apiKey = oo.apiKey;
    cfg.$schema = cfg.$schema || "https://opencode.ai/config.json";
    cfg.provider = { ...(cfg.provider || {}) };
    cfg.provider[PROVIDER_ID] = {
      ...old,
      npm: "@ai-sdk/openai-compatible",
      name: PROVIDER_NAME,
      options,
      models: { ...(old.models || {}), ...models },
    };
    cfg.model = `${PROVIDER_ID}/${o.model}`;
    // Instruksi agen BangunWeb (cara pasang/terbitkan situs, cek saldo) — URL saja, isi lain utuh.
    const ins = Array.isArray(cfg.instructions) ? [...cfg.instructions] : cfg.instructions ? [cfg.instructions] : [];
    if (!ins.includes(agentMd())) ins.push(agentMd());
    cfg.instructions = ins;
    // MCP akun BangunWeb hanya bila pengguna sengaja memberi BANGUNWEB_MCP_KEY (bukan otomatis dari login).
    const mcpKey = ctx.env.BANGUNWEB_MCP_KEY;
    if (okMcpKey(mcpKey)) {
      cfg.mcp = { ...(cfg.mcp || {}) };
      delete cfg.mcp["bangunweb-hosting"];
      cfg.mcp[MCP_ID] = { type: "remote", url: `${PORTAL()}/api/mcp`, headers: { Authorization: `Bearer ${mcpKey.trim()}` }, enabled: true };
    }
    const small = o.modelCepat || o.model;
    if (!String(cfg.small_model || "").startsWith(PROVIDER_ID + "/")) cfg.small_model = `${PROVIDER_ID}/${small}`;
    return {
      files: [
        {
          path: file,
          before: raw,
          content: jsonText(cfg),
          secret: true,
          hadComment,
          ringkas: [
            show(`provider.${PROVIDER_ID}.options.baseURL`, o.router.openai),
            options.apiKey === o.key ? showKey("options.apiKey", o.key) : show("options.apiKey", options.apiKey),
            show("model", cfg.model),
            show("small_model", cfg.small_model),
            show("models", `${Object.keys(cfg.provider[PROVIDER_ID].models).length}`),
            show("instructions", agentMd()),
            ...(cfg.mcp?.[MCP_ID] && okMcpKey(mcpKey) ? [show(`mcp.${MCP_ID}`, `${PORTAL()}/api/mcp`)] : []),
          ],
        },
      ],
    };
  },

  strip(ctx, file, text) {
    const { data } = parseJsonText(text, file);
    if (!data) return text;
    if (data.provider) {
      delete data.provider[PROVIDER_ID];
      if (!Object.keys(data.provider).length) delete data.provider;
    }
    if (String(data.model || "").startsWith(PROVIDER_ID + "/")) delete data.model;
    if (String(data.small_model || "").startsWith(PROVIDER_ID + "/")) delete data.small_model;
    if (Array.isArray(data.instructions)) {
      data.instructions = data.instructions.filter((u) => u !== agentMd() && !/bangunweb\.com\/bangunweb-agent\.md$/.test(String(u)));
      if (!data.instructions.length) delete data.instructions;
    }
    if (data.mcp && data.mcp[MCP_ID] && (data.mcp[MCP_ID].url === `${PORTAL()}/api/mcp` || /bangunweb\.com\/api\/mcp/.test(String(data.mcp[MCP_ID].url || "")))) {
      delete data.mcp[MCP_ID];
      if (!Object.keys(data.mcp).length) delete data.mcp;
    }
    return jsonText(data);
  },

  envConflicts: () => [],
};
