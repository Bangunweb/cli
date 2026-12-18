// Teks antarmuka: id (bawaan), en, zh. Tambah kunci baru di KETIGA bahasa.

const id = {
  st_error: "config rusak",
  dr_fix_corrupt: "perbaiki atau ganti nama berkas itu, lalu: npx bangunweb apply --agents {id}",
  dr_fix_profile: "hapus baris profile = ... di ~/.codex/config.toml, atau jalankan codex --profile lain",
  no_agents: "Tidak ada agen coding yang terdeteksi. Sebutkan: --agents claude,opencode (atau --agents terminal).",
  tagline: "Pakai token BangunWeb di Claude Code, Codex, OpenCode, dan agen coding lain.",
  step: "Langkah {n}/3 · {title}",
  step1: "Pilih agen",
  step2: "Akun BangunWeb",
  step3: "Model, pratinjau, uji",
  detected: "Terdeteksi di komputer ini: {list}",
  detected_none: "Belum ada agen coding yang terdeteksi. Pilih satu, nanti bisa dipasangkan.",
  choose_agents: "Agen mana yang mau disambungkan?",
  choose_hint: "(spasi = pilih, enter = lanjut)",
  lbl_installed: "terpasang",
  lbl_missing: "belum terpasang",
  lbl_connected: "sudah tersambung",
  need_one: "Pilih minimal satu agen.",
  offer_install: "{name} belum terpasang. Pasang sekarang dengan perintah resmi?",
  installing: "Memasang {name}: {cmd}",
  install_ok: "{name} terpasang.",
  install_fail: "Gagal memasang {name}. Pasang manual: {cmd}",
  install_path: "Bila perintah {bin} belum dikenali, buka terminal baru (PATH diperbarui).",
  login_how: "Cara masuk",
  login_browser: "Login 1 klik lewat browser (disarankan)",
  login_paste: "Tempel kunci API (bwr_live_...)",
  saved_key: "Memakai kunci yang sudah tersimpan {key}",
  saved_key_dead: "Kunci tersimpan {key} sudah tidak aktif, perlu masuk lagi.",
  open_link: "Buka tautan ini, masuk, lalu klik Izinkan:",
  code: "Kode",
  browser_opened: "Browser dibuka otomatis. Tidak terbuka? Salin tautan di atas (boleh dibuka di HP).",
  waiting: "Menunggu persetujuan",
  login_ok: "Tersambung sebagai {who}",
  login_denied: "Permintaan ditolak di browser.",
  login_expired: "Kode kedaluwarsa. Jalankan perintah ini lagi.",
  login_fail: "Login browser gagal: {msg}",
  login_fallback: "Tidak apa-apa, tempel kunci saja.",
  paste_prompt: "Kunci API (ambil di {url})",
  paste_invalid: "Kunci BangunWeb diawali bwr_live_ lalu huruf/angka.",
  key_checking: "Memeriksa kunci",
  key_ok: "Kunci aktif · {who}",
  need_key: "Belum ada kunci. Jalankan tanpa argumen untuk login 1 klik, atau beri --key bwr_live_... (atau env BANGUNWEB_API_KEY).",
  model_for: "Model untuk {name}",
  model_suggested: "{model} (saran)",
  model_other: "Model lain (ketik nama)",
  model_type: "Nama model",
  model_unknown: "Model \"{model}\" tidak ada di katalog BangunWeb. Lihat daftar: npx bangunweb list --models",
  same_model_all: "Model yang dipakai",
  model_use_suggested: "Model saran per agen (disarankan)",
  preview: "Perubahan yang akan ditulis",
  preview_backup: "cadangan isi asli: {path}",
  preview_new: "berkas baru",
  confirm_write: "Tulis perubahan ini?",
  cancelled: "Dibatalkan. Tidak ada berkas yang diubah.",
  dry_run: "Mode --dry-run: tidak ada berkas yang diubah.",
  written: "{name}: ditulis {path}",
  corrupt: "{name}: {file} tidak bisa dibaca ({reason}). Agen ini dilewati, tidak ada yang diubah. Perbaiki berkasnya lalu jalankan lagi.",
  comments_lost: "{name}: komentar di {file} tidak ikut tersimpan (salinan asli ada di cadangan).",
  test_title: "Uji permintaan nyata",
  test_ok: "{fmt} · {model} menjawab dalam {ms} ms",
  test_fail: "{fmt} · {model} gagal: {msg}",
  test_skipped: "Uji dilewati (--no-test).",
  done: "Siap.",
  yes: "Ya",
  no: "Tidak",
  done_partial: "Terpasang, tapi sebagian belum bisa dipakai.",
  done_test_fail: "Terpasang, tapi uji gagal: belum bisa dipakai.",
  done_no_balance: "Terpasang, tapi belum bisa dipakai: saldo habis.",
  card_not_working: "belum jalan",
  card_skipped: "dilewati (berkas config rusak, tidak diubah)",
  card_buy: "Beli token:",
  card_trial: "Atau klaim token coba:",
  card_doctor: "Cari penyebabnya:",
  balance_key: "Sisa batas kunci ini: {n} token",
  key_limit_hit: "Batas token kunci ini sudah habis (saldo akun masih ada). Naikkan batasnya atau buat kunci baru: {url}",
  run_terminal_win: "Variabel sudah dipasang permanen untuk akun Windows-mu. Buka jendela PowerShell/CMD BARU lalu pakai alat apa pun yang mendukung OpenAI.",
  lbl_terminal: "untuk skrip / alat lain",
  install_skip: "{name} dilewati karena belum terpasang. Pasang dulu, lalu jalankan lagi: npx bangunweb",
  inq_help: "panah = pindah, spasi = pilih, a = semua, enter = lanjut",
  inq_help_select: "panah = pindah, enter = pilih",
  run: "Jalankan",
  run_terminal: "Muat variabel lalu pakai alat apa pun yang mendukung OpenAI:",
  balance: "Sisa saldo: {n} token",
  balance_zero: "Saldo token kamu habis, jadi agen belum bisa menjawab.",
  claim_trial: "Klaim token coba gratis (bila belum pernah): {url}",
  buy: "Beli token (QRIS, langsung aktif): {url}",
  low_balance: "Saldo menipis ({n} token). Isi ulang sebelum habis di tengah kerja: {url}",
  promo_sub: "Pakai tiap hari? Langganan bulanan lebih hemat: {url}",
  gemini_trust: "Gemini CLI: saat ditanya \"Do you trust this folder?\", pilih Trust agar pengaturan BangunWeb terbaca.",
  env_conflict: "Terminal ini punya {vars} sendiri; nilai itu bisa menimpa pengaturan BangunWeb. Hapus dulu: {cmd}",
  outdated: "Versi CLI ini ({v}) sudah usang. Jalankan: npx bangunweb@latest",
  newer: "Ada versi baru {v}: npx bangunweb@latest",
  no_tty: "Mode interaktif butuh terminal. Untuk skrip pakai: npx bangunweb apply --key bwr_live_... --agents claude --yes",
  // status
  st_title: "Status BangunWeb",
  st_agent: "Agen",
  st_state: "Keadaan",
  st_model: "Model",
  st_not_installed: "belum terpasang",
  st_not_connected: "belum tersambung",
  st_connected: "tersambung",
  st_other: "memakai layanan lain",
  st_key_dead: "kunci tidak aktif",
  st_account: "Akun: {who} · saldo {n} token · 7 hari: {req} permintaan",
  st_hint: "Sambungkan: npx bangunweb · Diagnosa: npx bangunweb doctor",
  // saldo
  saldo_title: "Saldo BangunWeb AI",
  saldo_7d: "7 hari terakhir: {req} permintaan, {tok} token",
  saldo_key_limit: "Batas kunci ini: {used}/{limit} token",
  // model
  model_set: "{name}: model diganti ke {model}",
  model_none: "Belum ada agen yang tersambung ke BangunWeb. Jalankan: npx bangunweb",
  model_need: "Tulis nama model, contoh: npx bangunweb model bw-swift",
  // reset
  reset_restored: "{name}: {path} dikembalikan dari cadangan",
  reset_removed: "{name}: {path} dihapus (dibuat oleh BangunWeb)",
  reset_cleaned: "{name}: pengaturan BangunWeb dibuang dari {path} (berkas sudah diubah sejak dipasang; cadangan tetap di {bak})",
  reset_cleaned2: "{name}: pengaturan BangunWeb dibuang dari {path} (isi lain tetap)",
  reset_nothing: "{name}: tidak ada pengaturan BangunWeb",
  reset_confirm: "Kembalikan pengaturan agen ke keadaan sebelum BangunWeb?",
  reset_done: "Selesai. Kunci API tetap aktif di akunmu; cabut di {url} bila tak dipakai.",
  // list
  list_title: "Agen yang didukung",
  list_models: "Model saran",
  // doctor
  dr_title: "Diagnosa BangunWeb",
  dr_net: "Jaringan ke router",
  dr_key: "Kunci API",
  dr_balance: "Saldo token",
  dr_model: "Model {model}",
  dr_agent: "Pengaturan {name}",
  dr_nonstream: "Uji jawaban biasa",
  dr_stream: "Uji stream",
  dr_tools: "Uji tools (fungsi)",
  dr_anthropic: "Uji format Anthropic (Claude Code)",
  dr_ok_all: "Semua beres. Kalau agen masih error, kirim hasil ini ke CS: npx bangunweb doctor --json",
  dr_bad: "{n} masalah ditemukan. Ikuti perbaikan di atas lalu jalankan doctor lagi.",
  dr_fix: "Perbaikan",
  dr_no_key: "Belum ada kunci tersimpan.",
  dr_agent_missing: "terpasang tapi belum tersambung ke BangunWeb",
  dr_agent_other: "menunjuk ke {url}, bukan BangunWeb",
  dr_agent_keydiff: "kunci di pengaturan berbeda dan tidak aktif",
  dr_agent_ok: "menunjuk ke BangunWeb · model {model}",
  dr_tools_text: "model menjawab teks, tidak memanggil fungsi (agen coding bisa kurang andal dengan model ini)",
  dr_codex_profile: "profil Codex \"{p}\" aktif dan bisa menimpa model/provider",
  // galat
  e_dns: "Tidak bisa menemukan {host}. Cek internet/DNS (coba buka https://bangunweb.com di browser).",
  e_timeout: "Koneksi ke {host} terlalu lama atau terputus. Coba lagi; bila di kantor/kampus, cek proxy (HTTPS_PROXY).",
  e_tls: "Sertifikat HTTPS ditolak ({code}). Biasanya jam/tanggal perangkat salah, antivirus, atau proxy kantor. Cek jam, atau set NODE_EXTRA_CA_CERTS.",
  e_net: "Gagal terhubung ke {host}: {msg}",
  e_401: "Kunci API tidak dikenal atau sudah dicabut.",
  e_401_fix: "Masuk lagi: npx bangunweb   (atau buat kunci baru di {url})",
  e_402: "Saldo token habis.",
  e_402_limit: "Kunci ini sudah mencapai batas token yang kamu tetapkan.",
  e_402_limit_fix: "Naikkan batas kunci di {url}",
  e_403_claude: "Model Claude hanya untuk akun yang pernah membeli paket token.",
  e_403_claude_fix: "Beli paket di {url} atau pakai model lain: npx bangunweb model bw-swift",
  e_403: "Akses ditolak: {msg}",
  e_404: "Model \"{model}\" tidak ditemukan.",
  e_404_fix: "Ganti model: npx bangunweb model bw-swift",
  e_429: "Terlalu banyak permintaan dalam waktu singkat.",
  e_429_fix: "Tunggu 1 menit lalu coba lagi.",
  e_5xx: "Model sedang gangguan di sisi penyedia ({status}).",
  e_5xx_fix: "Coba lagi sebentar, atau ganti model: npx bangunweb model bw-focus",
  e_other: "Router menjawab HTTP {status}: {msg}",
  help: `Pemakaian: npx bangunweb [perintah] [opsi]

Perintah:
  (kosong)          Wizard 3 langkah: pilih agen, login 1 klik, uji
  apply             Pasang tanpa tanya (skrip/VPS/CI)
  status            Agen yang tersambung + saldo
  doctor            Diagnosa lengkap + saran perbaikan
  model <id>        Ganti model semua agen yang tersambung
  saldo             Sisa token + tautan beli
  reset             Kembalikan pengaturan agen dari cadangan
  list [--models]   Daftar agen / model saran

Opsi:
  -k, --key <kunci>     Kunci API bwr_live_... (atau env BANGUNWEB_API_KEY)
  -m, --model <id>      Model untuk semua agen
      --agents <daftar> installed | all | claude,codex,opencode,hermes,openclaw,cline,gemini,terminal
  -y, --yes             Jangan tanya (setuju semua)
      --dry-run         Tampilkan perubahan tanpa menulis
      --no-test         Lewati uji permintaan nyata
      --json            Keluaran JSON (status, doctor, saldo, list, apply)
      --lang id|en|zh   Bahasa (bawaan: dari sistem)
  -v, --version         Versi
  -h, --help            Bantuan ini

Variabel: BANGUNWEB_NO_PROMO=1 (tanpa baris promo), BANGUNWEB_NO_TELEMETRY=1 (tanpa lapor hasil uji),
          BANGUNWEB_MCP_KEY (MCP akun BangunWeb di OpenCode)

Contoh:
  npx bangunweb
  npx bangunweb apply --agents claude,opencode --model bw-swift --yes
  npx bangunweb doctor`,
};

const en = {
  st_error: "broken config",
  dr_fix_corrupt: "fix or rename that file, then: npx bangunweb apply --agents {id}",
  dr_fix_profile: "remove the profile = ... line in ~/.codex/config.toml, or run codex with another --profile",
  no_agents: "No coding agent detected. Name them: --agents claude,opencode (or --agents terminal).",
  tagline: "Use BangunWeb tokens in Claude Code, Codex, OpenCode and other coding agents.",
  step: "Step {n}/3 · {title}",
  step1: "Choose agents",
  step2: "BangunWeb account",
  step3: "Model, preview, test",
  detected: "Found on this computer: {list}",
  detected_none: "No coding agent found yet. Pick one and we can install it.",
  choose_agents: "Which agents should be connected?",
  choose_hint: "(space = select, enter = continue)",
  lbl_installed: "installed",
  lbl_missing: "not installed",
  lbl_connected: "already connected",
  need_one: "Select at least one agent.",
  offer_install: "{name} is not installed. Install it now with the official command?",
  installing: "Installing {name}: {cmd}",
  install_ok: "{name} installed.",
  install_fail: "Could not install {name}. Install manually: {cmd}",
  install_path: "If {bin} is not recognized yet, open a new terminal (PATH was updated).",
  login_how: "Sign in",
  login_browser: "One-click browser login (recommended)",
  login_paste: "Paste an API key (bwr_live_...)",
  saved_key: "Using your saved key {key}",
  saved_key_dead: "Saved key {key} is no longer active, please sign in again.",
  open_link: "Open this link, sign in, then click Allow:",
  code: "Code",
  browser_opened: "Browser opened. Nothing happened? Copy the link above (works on your phone too).",
  waiting: "Waiting for approval",
  login_ok: "Connected as {who}",
  login_denied: "The request was denied in the browser.",
  login_expired: "The code expired. Run this command again.",
  login_fail: "Browser login failed: {msg}",
  login_fallback: "No problem, paste a key instead.",
  paste_prompt: "API key (get one at {url})",
  paste_invalid: "BangunWeb keys start with bwr_live_ followed by letters/numbers.",
  key_checking: "Checking key",
  key_ok: "Key active · {who}",
  need_key: "No key yet. Run without arguments for one-click login, or pass --key bwr_live_... (or env BANGUNWEB_API_KEY).",
  model_for: "Model for {name}",
  model_suggested: "{model} (suggested)",
  model_other: "Another model (type its name)",
  model_type: "Model name",
  model_unknown: "Model \"{model}\" is not in the BangunWeb catalog. See: npx bangunweb list --models",
  same_model_all: "Model to use",
  model_use_suggested: "Suggested model per agent (recommended)",
  preview: "Changes to be written",
  preview_backup: "original backed up to: {path}",
  preview_new: "new file",
  confirm_write: "Write these changes?",
  cancelled: "Cancelled. No files were changed.",
  dry_run: "--dry-run: no files were changed.",
  written: "{name}: wrote {path}",
  corrupt: "{name}: {file} cannot be read ({reason}). Skipped, nothing changed. Fix the file and run again.",
  comments_lost: "{name}: comments in {file} were not kept (the original is in the backup).",
  test_title: "Real request test",
  test_ok: "{fmt} · {model} answered in {ms} ms",
  test_fail: "{fmt} · {model} failed: {msg}",
  test_skipped: "Test skipped (--no-test).",
  done: "Ready.",
  yes: "Yes",
  no: "No",
  done_partial: "Installed, but some agents are not working yet.",
  done_test_fail: "Installed, but the test failed: not usable yet.",
  done_no_balance: "Installed, but not usable yet: your balance is empty.",
  card_not_working: "not working yet",
  card_skipped: "skipped (config file is broken, left unchanged)",
  card_buy: "Buy tokens:",
  card_trial: "Or claim trial tokens:",
  card_doctor: "Find the cause:",
  balance_key: "Remaining limit for this key: {n} tokens",
  key_limit_hit: "This key's token limit is used up (your account still has balance). Raise the limit or create a new key: {url}",
  run_terminal_win: "The variables are saved permanently for your Windows account. Open a NEW PowerShell/CMD window, then use any OpenAI-compatible tool.",
  lbl_terminal: "for scripts / other tools",
  install_skip: "{name} skipped because it is not installed. Install it, then run again: npx bangunweb",
  inq_help: "arrows = move, space = select, a = all, enter = continue",
  inq_help_select: "arrows = move, enter = choose",
  run: "Run",
  run_terminal: "Load the variables, then use any OpenAI-compatible tool:",
  balance: "Balance: {n} tokens",
  balance_zero: "Your token balance is empty, so agents cannot answer yet.",
  claim_trial: "Claim free trial tokens (if not claimed yet): {url}",
  buy: "Buy tokens (instant): {url}",
  low_balance: "Balance is low ({n} tokens). Top up before it runs out mid-task: {url}",
  promo_sub: "Using it daily? A monthly plan is cheaper: {url}",
  gemini_trust: "Gemini CLI: when asked \"Do you trust this folder?\", choose Trust so the BangunWeb settings load.",
  env_conflict: "This terminal has its own {vars}; they may override BangunWeb settings. Remove them first: {cmd}",
  outdated: "This CLI version ({v}) is outdated. Run: npx bangunweb@latest",
  newer: "New version {v} available: npx bangunweb@latest",
  no_tty: "Interactive mode needs a terminal. For scripts use: npx bangunweb apply --key bwr_live_... --agents claude --yes",
  st_title: "BangunWeb status",
  st_agent: "Agent",
  st_state: "State",
  st_model: "Model",
  st_not_installed: "not installed",
  st_not_connected: "not connected",
  st_connected: "connected",
  st_other: "uses another provider",
  st_key_dead: "key inactive",
  st_account: "Account: {who} · balance {n} tokens · 7 days: {req} requests",
  st_hint: "Connect: npx bangunweb · Diagnose: npx bangunweb doctor",
  saldo_title: "BangunWeb AI balance",
  saldo_7d: "Last 7 days: {req} requests, {tok} tokens",
  saldo_key_limit: "This key's limit: {used}/{limit} tokens",
  model_set: "{name}: model changed to {model}",
  model_none: "No agent is connected to BangunWeb yet. Run: npx bangunweb",
  model_need: "Give a model name, e.g.: npx bangunweb model bw-swift",
  reset_restored: "{name}: {path} restored from backup",
  reset_removed: "{name}: {path} removed (it was created by BangunWeb)",
  reset_cleaned: "{name}: BangunWeb settings removed from {path} (file changed since setup; backup kept at {bak})",
  reset_cleaned2: "{name}: BangunWeb settings removed from {path} (other settings kept)",
  reset_nothing: "{name}: no BangunWeb settings",
  reset_confirm: "Restore agent settings to how they were before BangunWeb?",
  reset_done: "Done. Your API key is still active; revoke it at {url} if unused.",
  list_title: "Supported agents",
  list_models: "Suggested models",
  dr_title: "BangunWeb diagnostics",
  dr_net: "Network to router",
  dr_key: "API key",
  dr_balance: "Token balance",
  dr_model: "Model {model}",
  dr_agent: "{name} settings",
  dr_nonstream: "Plain answer test",
  dr_stream: "Streaming test",
  dr_tools: "Tools (function calling) test",
  dr_anthropic: "Anthropic format test (Claude Code)",
  dr_ok_all: "All good. If an agent still fails, send this to support: npx bangunweb doctor --json",
  dr_bad: "{n} problem(s) found. Apply the fixes above and run doctor again.",
  dr_fix: "Fix",
  dr_no_key: "No saved key yet.",
  dr_agent_missing: "installed but not connected to BangunWeb",
  dr_agent_other: "points to {url}, not BangunWeb",
  dr_agent_keydiff: "the key in its settings is different and inactive",
  dr_agent_ok: "points to BangunWeb · model {model}",
  dr_tools_text: "the model replied with text instead of calling the function (coding agents may be less reliable with it)",
  dr_codex_profile: "Codex profile \"{p}\" is active and may override model/provider",
  e_dns: "Cannot resolve {host}. Check your internet/DNS (try opening https://bangunweb.com).",
  e_timeout: "Connection to {host} timed out or dropped. Try again; behind a proxy, check HTTPS_PROXY.",
  e_tls: "HTTPS certificate rejected ({code}). Usually a wrong device clock, antivirus or corporate proxy. Fix the clock or set NODE_EXTRA_CA_CERTS.",
  e_net: "Could not reach {host}: {msg}",
  e_401: "The API key is unknown or revoked.",
  e_401_fix: "Sign in again: npx bangunweb   (or create a new key at {url})",
  e_402: "Your token balance is empty.",
  e_402_limit: "This key reached the token limit you set.",
  e_402_limit_fix: "Raise the key limit at {url}",
  e_403_claude: "Claude models are only for accounts that have bought a token package.",
  e_403_claude_fix: "Buy a package at {url} or use another model: npx bangunweb model bw-swift",
  e_403: "Access denied: {msg}",
  e_404: "Model \"{model}\" was not found.",
  e_404_fix: "Change model: npx bangunweb model bw-swift",
  e_429: "Too many requests in a short time.",
  e_429_fix: "Wait a minute and try again.",
  e_5xx: "The model is having upstream trouble ({status}).",
  e_5xx_fix: "Retry shortly, or switch model: npx bangunweb model bw-focus",
  e_other: "Router answered HTTP {status}: {msg}",
  help: `Usage: npx bangunweb [command] [options]

Commands:
  (none)            3-step wizard: pick agents, one-click login, test
  apply             Non-interactive setup (scripts/VPS/CI)
  status            Connected agents + balance
  doctor            Full diagnosis with fixes
  model <id>        Change the model of every connected agent
  saldo             Token balance + buy link
  reset             Restore agent settings from backup
  list [--models]   Supported agents / suggested models

Options:
  -k, --key <key>       API key bwr_live_... (or env BANGUNWEB_API_KEY)
  -m, --model <id>      Model for all agents
      --agents <list>   installed | all | claude,codex,opencode,hermes,openclaw,cline,gemini,terminal
  -y, --yes             Do not ask (accept all)
      --dry-run         Show changes without writing
      --no-test         Skip the real request test
      --json            JSON output (status, doctor, saldo, list, apply)
      --lang id|en|zh   Language (default: from system)
  -v, --version         Version
  -h, --help            This help

Env: BANGUNWEB_NO_PROMO=1 (no promo line), BANGUNWEB_NO_TELEMETRY=1 (no test-result report),
     BANGUNWEB_MCP_KEY (BangunWeb account MCP in OpenCode)

Examples:
  npx bangunweb
  npx bangunweb apply --agents claude,opencode --model bw-swift --yes
  npx bangunweb doctor`,
};

const zh = {
  st_error: "配置损坏",
  dr_fix_corrupt: "修复或重命名该文件，然后运行：npx bangunweb apply --agents {id}",
  dr_fix_profile: "删除 ~/.codex/config.toml 中的 profile = ... 行，或用其他 --profile 运行 codex",
  no_agents: "未检测到编程智能体。请指定：--agents claude,opencode（或 --agents terminal）。",
  tagline: "在 Claude Code、Codex、OpenCode 等编程智能体中使用 BangunWeb 令牌。",
  step: "第 {n}/3 步 · {title}",
  step1: "选择智能体",
  step2: "BangunWeb 账户",
  step3: "模型、预览、测试",
  detected: "本机已检测到：{list}",
  detected_none: "尚未检测到编程智能体。选择一个，稍后可帮你安装。",
  choose_agents: "要连接哪些智能体？",
  choose_hint: "（空格 = 选择，回车 = 继续）",
  lbl_installed: "已安装",
  lbl_missing: "未安装",
  lbl_connected: "已连接",
  need_one: "请至少选择一个智能体。",
  offer_install: "{name} 未安装。现在用官方命令安装吗？",
  installing: "正在安装 {name}：{cmd}",
  install_ok: "{name} 已安装。",
  install_fail: "{name} 安装失败。请手动安装：{cmd}",
  install_path: "如果还无法识别 {bin} 命令，请打开新的终端（PATH 已更新）。",
  login_how: "登录方式",
  login_browser: "浏览器一键登录（推荐）",
  login_paste: "粘贴 API 密钥（bwr_live_...）",
  saved_key: "使用已保存的密钥 {key}",
  saved_key_dead: "已保存的密钥 {key} 已失效，请重新登录。",
  open_link: "打开此链接，登录后点击“允许”：",
  code: "代码",
  browser_opened: "已自动打开浏览器。没有打开？复制上面的链接（手机也可以打开）。",
  waiting: "等待授权",
  login_ok: "已连接：{who}",
  login_denied: "请求在浏览器中被拒绝。",
  login_expired: "代码已过期，请重新运行此命令。",
  login_fail: "浏览器登录失败：{msg}",
  login_fallback: "没关系，直接粘贴密钥即可。",
  paste_prompt: "API 密钥（在 {url} 获取）",
  paste_invalid: "BangunWeb 密钥以 bwr_live_ 开头，后接字母或数字。",
  key_checking: "正在检查密钥",
  key_ok: "密钥有效 · {who}",
  need_key: "还没有密钥。不带参数运行可一键登录，或使用 --key bwr_live_...（或环境变量 BANGUNWEB_API_KEY）。",
  model_for: "{name} 使用的模型",
  model_suggested: "{model}（推荐）",
  model_other: "其他模型（输入名称）",
  model_type: "模型名称",
  model_unknown: "BangunWeb 目录中没有模型“{model}”。查看：npx bangunweb list --models",
  same_model_all: "使用的模型",
  model_use_suggested: "按智能体使用推荐模型（推荐）",
  preview: "将写入的更改",
  preview_backup: "原文件备份：{path}",
  preview_new: "新文件",
  confirm_write: "写入这些更改吗？",
  cancelled: "已取消，未修改任何文件。",
  dry_run: "--dry-run：未修改任何文件。",
  written: "{name}：已写入 {path}",
  corrupt: "{name}：无法读取 {file}（{reason}）。已跳过，未做任何修改。修复文件后再运行。",
  comments_lost: "{name}：{file} 中的注释未保留（原文件在备份中）。",
  test_title: "真实请求测试",
  test_ok: "{fmt} · {model} 用时 {ms} 毫秒作答",
  test_fail: "{fmt} · {model} 失败：{msg}",
  test_skipped: "已跳过测试（--no-test）。",
  done: "就绪。",
  yes: "是",
  no: "否",
  done_partial: "已安装，但部分智能体暂不可用。",
  done_test_fail: "已安装，但测试失败：暂不可用。",
  done_no_balance: "已安装，但暂不可用：余额已用完。",
  card_not_working: "暂不可用",
  card_skipped: "已跳过（配置文件损坏，未修改）",
  card_buy: "购买令牌：",
  card_trial: "或领取试用令牌：",
  card_doctor: "查找原因：",
  balance_key: "此密钥剩余额度：{n} 令牌",
  key_limit_hit: "此密钥的令牌额度已用完（账户仍有余额）。请提高额度或新建密钥：{url}",
  run_terminal_win: "变量已为你的 Windows 账户永久保存。请打开新的 PowerShell/CMD 窗口，然后使用任何兼容 OpenAI 的工具。",
  lbl_terminal: "用于脚本 / 其他工具",
  install_skip: "{name} 未安装，已跳过。安装后再运行：npx bangunweb",
  inq_help: "方向键 = 移动，空格 = 选择，a = 全选，回车 = 继续",
  inq_help_select: "方向键 = 移动，回车 = 选择",
  run: "运行",
  run_terminal: "加载变量后，即可使用任何兼容 OpenAI 的工具：",
  balance: "余额：{n} 令牌",
  balance_zero: "你的令牌余额已用完，智能体暂时无法回答。",
  claim_trial: "领取免费试用令牌（如尚未领取）：{url}",
  buy: "购买令牌（即时到账）：{url}",
  low_balance: "余额不足（{n} 令牌）。请在用完前充值：{url}",
  promo_sub: "每天都用？月度套餐更划算：{url}",
  gemini_trust: "Gemini CLI：当询问“Do you trust this folder?”时，选择 Trust 以加载 BangunWeb 设置。",
  env_conflict: "此终端设置了自己的 {vars}，可能覆盖 BangunWeb 设置。请先移除：{cmd}",
  outdated: "此 CLI 版本（{v}）已过时。运行：npx bangunweb@latest",
  newer: "有新版本 {v}：npx bangunweb@latest",
  no_tty: "交互模式需要终端。脚本请使用：npx bangunweb apply --key bwr_live_... --agents claude --yes",
  st_title: "BangunWeb 状态",
  st_agent: "智能体",
  st_state: "状态",
  st_model: "模型",
  st_not_installed: "未安装",
  st_not_connected: "未连接",
  st_connected: "已连接",
  st_other: "使用其他服务",
  st_key_dead: "密钥失效",
  st_account: "账户：{who} · 余额 {n} 令牌 · 7 天：{req} 次请求",
  st_hint: "连接：npx bangunweb · 诊断：npx bangunweb doctor",
  saldo_title: "BangunWeb AI 余额",
  saldo_7d: "最近 7 天：{req} 次请求，{tok} 令牌",
  saldo_key_limit: "此密钥上限：{used}/{limit} 令牌",
  model_set: "{name}：模型已改为 {model}",
  model_none: "还没有智能体连接到 BangunWeb。运行：npx bangunweb",
  model_need: "请写模型名称，例如：npx bangunweb model bw-swift",
  reset_restored: "{name}：已从备份恢复 {path}",
  reset_removed: "{name}：已删除 {path}（由 BangunWeb 创建）",
  reset_cleaned: "{name}：已从 {path} 移除 BangunWeb 设置（安装后文件有改动；备份保留在 {bak}）",
  reset_cleaned2: "{name}：已从 {path} 移除 BangunWeb 设置（其他设置保留）",
  reset_nothing: "{name}：没有 BangunWeb 设置",
  reset_confirm: "将智能体设置恢复到使用 BangunWeb 之前的状态？",
  reset_done: "完成。你的 API 密钥仍然有效；如不再使用，请在 {url} 撤销。",
  list_title: "支持的智能体",
  list_models: "推荐模型",
  dr_title: "BangunWeb 诊断",
  dr_net: "到路由器的网络",
  dr_key: "API 密钥",
  dr_balance: "令牌余额",
  dr_model: "模型 {model}",
  dr_agent: "{name} 设置",
  dr_nonstream: "普通回答测试",
  dr_stream: "流式测试",
  dr_tools: "工具（函数调用）测试",
  dr_anthropic: "Anthropic 格式测试（Claude Code）",
  dr_ok_all: "一切正常。如果智能体仍报错，请把结果发给客服：npx bangunweb doctor --json",
  dr_bad: "发现 {n} 个问题。按上面的修复方法操作后再运行 doctor。",
  dr_fix: "修复",
  dr_no_key: "尚未保存密钥。",
  dr_agent_missing: "已安装但未连接到 BangunWeb",
  dr_agent_other: "指向 {url}，不是 BangunWeb",
  dr_agent_keydiff: "设置中的密钥不同且已失效",
  dr_agent_ok: "指向 BangunWeb · 模型 {model}",
  dr_tools_text: "模型返回文本而未调用函数（编程智能体使用此模型可能不够可靠）",
  dr_codex_profile: "Codex 配置档“{p}”已启用，可能覆盖模型/提供方",
  e_dns: "无法解析 {host}。请检查网络/DNS（试试打开 https://bangunweb.com）。",
  e_timeout: "连接 {host} 超时或中断。请重试；如在代理后面，请检查 HTTPS_PROXY。",
  e_tls: "HTTPS 证书被拒绝（{code}）。通常是设备时间错误、杀毒软件或公司代理。请校准时间或设置 NODE_EXTRA_CA_CERTS。",
  e_net: "无法连接 {host}：{msg}",
  e_401: "API 密钥无效或已撤销。",
  e_401_fix: "重新登录：npx bangunweb   （或在 {url} 创建新密钥）",
  e_402: "令牌余额已用完。",
  e_402_limit: "此密钥已达到你设置的令牌上限。",
  e_402_limit_fix: "在 {url} 提高密钥上限",
  e_403_claude: "Claude 模型仅向购买过令牌套餐的账户开放。",
  e_403_claude_fix: "在 {url} 购买套餐，或换用其他模型：npx bangunweb model bw-swift",
  e_403: "访问被拒绝：{msg}",
  e_404: "找不到模型“{model}”。",
  e_404_fix: "更换模型：npx bangunweb model bw-swift",
  e_429: "短时间内请求过多。",
  e_429_fix: "请等待 1 分钟后重试。",
  e_5xx: "模型上游暂时故障（{status}）。",
  e_5xx_fix: "稍后重试，或更换模型：npx bangunweb model bw-focus",
  e_other: "路由器返回 HTTP {status}：{msg}",
  help: `用法：npx bangunweb [命令] [选项]

命令：
  （无）            三步向导：选择智能体、一键登录、测试
  apply             非交互式安装（脚本/VPS/CI）
  status            已连接的智能体 + 余额
  doctor            完整诊断并给出修复方法
  model <id>        更改所有已连接智能体的模型
  saldo             令牌余额 + 购买链接
  reset             从备份恢复智能体设置
  list [--models]   支持的智能体 / 推荐模型

选项：
  -k, --key <密钥>      API 密钥 bwr_live_...（或环境变量 BANGUNWEB_API_KEY）
  -m, --model <id>      所有智能体使用的模型
      --agents <列表>   installed | all | claude,codex,opencode,hermes,openclaw,cline,gemini,terminal
  -y, --yes             不询问（全部同意）
      --dry-run         只显示更改，不写入
      --no-test         跳过真实请求测试
      --json            JSON 输出（status、doctor、saldo、list、apply）
      --lang id|en|zh   语言（默认：跟随系统）
  -v, --version         版本
  -h, --help            帮助

环境变量：BANGUNWEB_NO_PROMO=1（不显示推广），BANGUNWEB_NO_TELEMETRY=1（不上报测试结果），
          BANGUNWEB_MCP_KEY（在 OpenCode 中启用 BangunWeb 账户 MCP）

示例：
  npx bangunweb
  npx bangunweb apply --agents claude,opencode --model bw-swift --yes
  npx bangunweb doctor`,
};

export const MESSAGES = { id, en, zh };

const ID_TZ = /^Asia\/(Jakarta|Makassar|Jayapura|Pontianak)$/;

export function detectLang(env = process.env) {
  const forced = String(env.BANGUNWEB_LANG || "").toLowerCase();
  if (MESSAGES[forced]) return forced;
  let loc = String(env.LC_ALL || env.LC_MESSAGES || env.LANG || "").toLowerCase();
  if (!loc || loc === "c" || loc.startsWith("c.") || loc === "posix") {
    try {
      loc = Intl.DateTimeFormat().resolvedOptions().locale.toLowerCase();
    } catch {
      loc = "";
    }
  }
  if (loc.startsWith("zh")) return "zh";
  if (loc.startsWith("en")) {
    // Banyak VPS Indonesia memakai en_US; zona waktu WIB/WITA/WIT → tetap Bahasa Indonesia.
    let tz = env.TZ || "";
    try {
      tz = tz || Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    } catch {
      /* abaikan */
    }
    return ID_TZ.test(tz) ? "id" : "en";
  }
  return "id";
}

let current = "id";
export function setLang(l) {
  current = MESSAGES[l] ? l : "id";
}
export function lang() {
  return current;
}

export function t(key, vars = {}) {
  const s = MESSAGES[current][key] ?? MESSAGES.id[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? String(vars[k]) : m));
}
