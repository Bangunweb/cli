// Memasang agen yang belum ada dengan perintah resmi (atas persetujuan pengguna).
import { spawn } from "node:child_process";

export function runInstall(ctx, spec) {
  return new Promise((resolve) => {
    const isNpm = spec.cmd === "npm";
    const p = spawn(ctx.isWin && isNpm ? "npm.cmd" : spec.cmd, spec.args, {
      stdio: "inherit",
      shell: ctx.isWin && isNpm,
      env: process.env,
    });
    p.on("error", () => resolve(false));
    p.on("exit", (code) => resolve(code === 0));
  });
}
