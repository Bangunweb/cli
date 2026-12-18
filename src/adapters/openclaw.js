// OpenClaw: ~/.openclaw/openclaw.json → models.providers.bangunweb (openai-completions)
// + agents.defaults.model.primary = "bangunweb/<model>". Bentuk sama dengan `openclaw onboard --auth-choice custom-api-key`.
import { openclawConfig, findBin } from "../paths.js";
import { readJsonObject, parseJsonText, jsonText } from "../fsx.js";
import { isBwUrl, PROVIDER_ID, show, showKey } from "./common.js";

const primaryOf = (m) => (typeof m === "string" ? m : m && typeof m === "object" ? String(m.primary || "") : "");

const modelEntry = (id) => ({
  id,
  name: `${id} (BangunWeb)`,
  contextWindow: 128000,
  maxTokens: 16384,
  input: ["text"],
  cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
  reasoning: false,
});

export default {
  id: "openclaw",
  nama: "OpenClaw",
  format: "openai",
  bin: "openclaw",
  run: "openclaw tui",

  paths: (ctx) => [openclawConfig(ctx)],

  detect(ctx) {
    const bin = findBin(ctx, "openclaw");
    return { installed: !!bin, bin };
  },

  install: () => ({ show: "npm i -g openclaw", cmd: "npm", args: ["i", "-g", "openclaw"] }),

  inspect(ctx) {
    const file = openclawConfig(ctx);
    const { data } = readJsonObject(file);
    const p = data?.models?.providers?.[PROVIDER_ID];
    const primary = primaryOf(data?.agents?.defaults?.model);
    const usesBw = primary.startsWith(PROVIDER_ID + "/");
    return {
      file,
      exists: data !== null,
      configured: !!p && isBwUrl(p.baseUrl) && usesBw,
      url: usesBw ? p?.baseUrl : primary || p?.baseUrl || null,
      key: p?.apiKey || null,
      model: usesBw ? primary.slice(PROVIDER_ID.length + 1) : primary || null,
    };
  },

  plan(ctx, o) {
    const file = openclawConfig(ctx);
    const { data, raw, hadComment } = readJsonObject(file);
    const cfg = data ? JSON.parse(JSON.stringify(data)) : {};
    const ids = [...new Set([o.model, o.modelCepat].filter(Boolean))];
    cfg.agents = cfg.agents || {};
    cfg.agents.defaults = cfg.agents.defaults || {};
    const cur = cfg.agents.defaults.model;
    cfg.agents.defaults.model = cur && typeof cur === "object" && !Array.isArray(cur) ? { ...cur } : {};
    cfg.agents.defaults.model.primary = `${PROVIDER_ID}/${o.model}`;
    cfg.agents.defaults.models = cfg.agents.defaults.models || {};
    for (const k of Object.keys(cfg.agents.defaults.models)) if (k.startsWith(PROVIDER_ID + "/")) delete cfg.agents.defaults.models[k];
    for (const id of ids) cfg.agents.defaults.models[`${PROVIDER_ID}/${id}`] = {};
    cfg.models = cfg.models || {};
    if (!cfg.models.mode) cfg.models.mode = "merge";
    cfg.models.providers = cfg.models.providers || {};
    cfg.models.providers[PROVIDER_ID] = {
      baseUrl: o.router.openai,
      api: "openai-completions",
      apiKey: o.key,
      models: ids.map(modelEntry),
    };
    return {
      files: [
        {
          path: file,
          before: raw,
          content: jsonText(cfg),
          secret: true,
          hadComment,
          ringkas: [
            show(`models.providers.${PROVIDER_ID}.baseUrl`, o.router.openai),
            showKey("apiKey", o.key),
            show("agents.defaults.model.primary", `${PROVIDER_ID}/${o.model}`),
          ],
        },
      ],
    };
  },

  strip(ctx, file, text) {
    const { data } = parseJsonText(text, file);
    if (!data) return text;
    if (data.models?.providers) {
      delete data.models.providers[PROVIDER_ID];
      if (!Object.keys(data.models.providers).length) delete data.models.providers;
    }
    const dm = data.agents?.defaults?.models;
    if (dm) for (const k of Object.keys(dm)) if (k.startsWith(PROVIDER_ID + "/")) delete dm[k];
    const m = data.agents?.defaults?.model;
    if (primaryOf(m).startsWith(PROVIDER_ID + "/")) {
      if (m && typeof m === "object") delete m.primary;
      else delete data.agents.defaults.model;
    }
    return jsonText(data);
  },

  envConflicts: () => [],
};
