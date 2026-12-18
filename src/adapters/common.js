import { ROUTER } from "../remote.js";
import { maskKey } from "../util.js";

export const PROVIDER_ID = "bangunweb";
export const PROVIDER_NAME = "BangunWeb AI";

/** URL menunjuk ke router BangunWeb (atau router override saat uji)? */
export function isBwUrl(u) {
  if (!u || typeof u !== "string") return false;
  try {
    const h = new URL(u).hostname;
    let own = "";
    try {
      own = new URL(ROUTER()).hostname;
    } catch {
      /* */
    }
    return h === own || h === "router.bangunweb.com" || h.endsWith(".bangunweb.com") || h === "bangunweb.com";
  } catch {
    return false;
  }
}

export const show = (k, v) => `${k} = ${v}`;
export const showKey = (k, key) => `${k} = ${maskKey(key)}`;

/** Cari kunci bwr_live_ di sembarang teks (untuk dipakai ulang). */
export function findKeyInText(text) {
  const m = /bwr_live_[A-Za-z0-9]{20,}/.exec(String(text || ""));
  return m ? m[0] : null;
}
