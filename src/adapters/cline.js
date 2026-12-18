// Cline CLI 3.x: ~/.cline/data/settings/providers.json → provider "openai-compatible"
// (bentuk sama dengan `cline auth --provider openai --baseurl ...`). Provider lain tetap utuh.
import { clineProviders, findBin } from "../paths.js";
import { readJsonObject, parseJsonText, jsonText } from "../fsx.js";
import { isBwUrl, show, showKey } from "./common.js";

const P = "openai-compatible";

export default {
  id: "cline",
  nama: "Cline",
  format: "openai",
  bin: "cline",
  run: "cline",

  paths: (ctx) => [clineProviders(ctx)],

  detect(ctx) {
    const bin = findBin(ctx, "cline");
    return { installed: !!bin, bin };
  },

  install: () => ({ show: "npm i -g cline", cmd: "npm", args: ["i", "-g", "cline"] }),

  inspect(ctx) {
    const file = clineProviders(ctx);
    const { data } = readJsonObject(file);
    const s = data?.providers?.[P]?.settings;
    const active = data?.lastUsedProvider === P;
    return {
      file,
      exists: data !== null,
      configured: !!s && isBwUrl(s.baseUrl) && active,
      url: active ? s?.baseUrl : data?.lastUsedProvider || null,
      key: s?.apiKey || null,
      model: s?.model || null,
    };
  },

  plan(ctx, o) {
    const file = clineProviders(ctx);
    const { data, raw, hadComment } = readJsonObject(file);
    const cfg = data ? JSON.parse(JSON.stringify(data)) : {};
    if (cfg.version === undefined) cfg.version = 1;
    cfg.lastUsedProvider = P;
    if (!cfg.modes || typeof cfg.modes !== "object") cfg.modes = {};
    cfg.providers = cfg.providers || {};
    const old = cfg.providers[P] || {};
    cfg.providers[P] = {
      ...old,
      settings: { ...(old.settings || {}), provider: P, apiKey: o.key, model: o.model, baseUrl: o.router.openai },
      updatedAt: new Date().toISOString(),
      tokenSource: "manual",
    };
    return {
      files: [
        {
          path: file,
          before: raw,
          content: jsonText(cfg),
          secret: true,
          hadComment,
          ringkas: [show("lastUsedProvider", P), show("baseUrl", o.router.openai), showKey("apiKey", o.key), show("model", o.model)],
        },
      ],
    };
  },

  strip(ctx, file, text) {
    const { data } = parseJsonText(text, file);
    if (!data) return text;
    const s = data.providers?.[P]?.settings;
    if (s && isBwUrl(s.baseUrl)) {
      delete data.providers[P];
      if (data.lastUsedProvider === P) delete data.lastUsedProvider;
    }
    return jsonText(data);
  },

  envConflicts: () => [],
};
