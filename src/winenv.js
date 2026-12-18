// Windows: variabel lingkungan PERMANEN untuk akun pengguna (HKCU\Environment) lewat setx/reg.
// Dipakai pilihan "Terminal" agar jendela PowerShell/CMD baru langsung memakai BangunWeb tanpa
// harus memuat env.ps1 tiap kali (profil PowerShell sering diblok ExecutionPolicy Restricted).
import { spawnSync } from "node:child_process";

const realRunner = (cmd, args) => spawnSync(cmd, args, { encoding: "utf8", windowsHide: true, timeout: 15000 });
let runner = realRunner;
/** Untuk uji: ganti pelaksana perintah (null = kembali ke asli). */
export function setRunner(f) {
  runner = f || realRunner;
}

/** Nilai variabel pengguna saat ini, null bila tidak ada. */
export function getUserEnv(name) {
  const r = runner("reg", ["query", "HKCU\\Environment", "/v", name]);
  if (!r || r.status !== 0) return null;
  const m = /REG_(?:EXPAND_)?SZ\s+(.*)$/m.exec(String(r.stdout || ""));
  return m ? m[1].replace(/\r$/, "").trim() : null;
}

export function setUserEnv(name, value) {
  const r = runner("setx", [name, String(value)]);
  return !!r && r.status === 0;
}

export function delUserEnv(name) {
  const r = runner("reg", ["delete", "HKCU\\Environment", "/v", name, "/f"]);
  return !!r && r.status === 0;
}
