import claude from "./claude.js";
import codex from "./codex.js";
import opencode from "./opencode.js";
import hermes from "./hermes.js";
import openclaw from "./openclaw.js";
import cline from "./cline.js";
import gemini from "./gemini.js";
import terminal from "./terminal.js";

export const ADAPTERS = [claude, codex, opencode, hermes, openclaw, cline, gemini, terminal];
export const IDS = ADAPTERS.map((a) => a.id);
export const byId = Object.fromEntries(ADAPTERS.map((a) => [a.id, a]));

export function getAdapter(id) {
  return byId[id] || null;
}
