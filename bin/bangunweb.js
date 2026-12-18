#!/usr/bin/env node
// npx bangunweb — sambungkan agen coding ke BangunWeb AI Router.
const [maj] = process.versions.node.split(".").map(Number);
if (maj < 18) {
  console.error(`bangunweb butuh Node.js 18 atau lebih baru (sekarang ${process.versions.node}). Unduh: https://nodejs.org`);
  process.exit(1);
}
const { main } = await import("../src/cli.js");
main().then(
  (code) => process.exit(code ?? 0),
  (e) => {
    console.error(e && e.stack ? e.stack : e);
    console.error("\nGalat tak terduga. Kirim pesan di atas ke CS BangunWeb atau jalankan: npx bangunweb doctor");
    process.exit(1);
  },
);
