// Gemini CLI: ~/.gemini/.env (GEMINI_API_KEY + GOOGLE_GEMINI_BASE_URL) + ~/.gemini/settings.json
// (auth gemini-api-key, model.name). Router menerima format Google /v1beta untuk model katalog mana pun.
// Catatan: Gemini CLI hanya membaca GOOGLE_GEMINI_BASE_URL dari .env di folder yang di-Trust.
import { geminiEnv, geminiSettings, findBin } from "../paths.js";
import { readText, readJsonObject, parseJsonText, jsonText, envUpsert, envGet, envRemove } from "../fsx.js";
import { isBwUrl, show, showKey } from "./common.js";

const VARS = ["GEMINI_API_KEY", "GOOGLE_GEMINI_BASE_URL", "GEMINI_MODEL"];

export default {
  id: "gemini",
  nama: "Gemini CLI",
  format: "gemini",
  bin: "gemini",
  run: "gemini",

  paths: (ctx) => [geminiEnv(ctx), geminiSettings(ctx)],

  detect(ctx) {
    const bin = findBin(ctx, "gemini");
    return { installed: !!bin, bin };
  },

  install: () => ({ show: "npm i -g @google/gemini-cli", cmd: "npm", args: ["i", "-g", "@google/gemini-cli"] }),

  inspect(ctx) {
    const file = geminiEnv(ctx);
    const env = readText(file);
    const { data } = readJsonObject(geminiSettings(ctx));
    const url = envGet(env, "GOOGLE_GEMINI_BASE_URL");
    return {
      file,
      exists: env !== null,
      configured: isBwUrl(url),
      url,
      key: envGet(env, "GEMINI_API_KEY"),
      model: data?.model?.name || envGet(env, "GEMINI_MODEL"),
    };
  },

  plan(ctx, o) {
    const envFile = geminiEnv(ctx);
    const before = readText(envFile);
    let env = before || "";
    env = envUpsert(env, "GEMINI_API_KEY", o.key);
    env = envUpsert(env, "GOOGLE_GEMINI_BASE_URL", o.router.gemini);
    env = envUpsert(env, "GEMINI_MODEL", o.model);
    const setFile = geminiSettings(ctx);
    const { data, raw, hadComment } = readJsonObject(setFile);
    const s = data ? JSON.parse(JSON.stringify(data)) : {};
    s.security = s.security && typeof s.security === "object" ? s.security : {};
    s.security.auth = s.security.auth && typeof s.security.auth === "object" ? s.security.auth : {};
    s.security.auth.selectedType = "gemini-api-key";
    s.model = s.model && typeof s.model === "object" && !Array.isArray(s.model) ? s.model : {};
    s.model.name = o.model;
    return {
      files: [
        {
          path: envFile,
          before,
          content: env,
          secret: true,
          ringkas: [showKey("GEMINI_API_KEY", o.key), show("GOOGLE_GEMINI_BASE_URL", o.router.gemini), show("GEMINI_MODEL", o.model)],
        },
        {
          path: setFile,
          before: raw,
          content: jsonText(s),
          secret: false,
          hadComment,
          ringkas: [show("security.auth.selectedType", "gemini-api-key"), show("model.name", o.model)],
        },
      ],
      notes: ["gemini_trust"],
    };
  },

  strip(ctx, file, text) {
    if (file === geminiEnv(ctx)) {
      if (!isBwUrl(envGet(text, "GOOGLE_GEMINI_BASE_URL"))) return text;
      let out = text;
      for (const v of VARS) out = envRemove(out, v);
      return out;
    }
    const { data } = parseJsonText(text, file);
    if (!data) return text;
    // auth dibiarkan (bisa jadi milik pengguna); model non-Gemini milik kita dibuang.
    if (data.model && typeof data.model === "object" && data.model.name && !/^gemini/i.test(data.model.name)) delete data.model.name;
    return jsonText(data);
  },

  envConflicts(ctx) {
    return ["GEMINI_API_KEY", "GOOGLE_GEMINI_BASE_URL", "GOOGLE_API_KEY"].filter((k) => ctx.env[k] && !(k === "GOOGLE_GEMINI_BASE_URL" && isBwUrl(ctx.env[k])));
  },
};
