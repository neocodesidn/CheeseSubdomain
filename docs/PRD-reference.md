# PRD — Free Subdomain Discord Bot

Versi: 1.1 Draft | Status: menunggu persetujuan | Bahasa UI: Indonesia

## 1. Tujuan
Membangun layanan pembagian subdomain gratis melalui Discord Forum dengan provisioning DNS otomatis melalui Cloudflare API. Seluruh pengelolaan pengguna dan admin dilakukan di Discord tanpa website. Domain induk tetap milik operator; pengguna hanya memperoleh hak mengelola record yang dialokasikan. Layanan tidak menyediakan hosting atau menjamin SSL origin.

## 2. Ruang lingkup dan keputusan awal
- Node.js 22 LTS atau LTS lebih baru yang kompatibel, discord.js dengan dukungan Components V2, TypeScript, Neon PostgreSQL (pg + Drizzle ORM), migrations, PM2 atau Docker.
- Multi-domain dan multi-server; domain dapat dibatasi per guild. Kepemilikan FQDN unik secara global, bukan hanya per guild.
- Default usulan: maksimal 3 subdomain aktif per akun secara global, maksimal 3 pembuatan berhasil per akun per domain dalam jendela bergulir 48 jam, serta maksimal 3 pembuatan berhasil total per akun per 48 jam. Penghapusan tidak mengembalikan kuota pembuatan. Reset kuota tidak menghapus subdomain aktif. Semua limit dapat dikonfigurasi admin. Pengguna yang mencapai batas aktif harus menghapus salah satu sebelum membuat baru.
- Default tanpa kedaluwarsa otomatis; kebijakan masa aktif opsional. Persetujuan otomatis atau manual per domain, default manual untuk peluncuran awal.
- MVP: A, AAAA, CNAME; TXT verifikasi opsional dengan namespace dan batas ketat pada fase berikutnya. Tidak mendukung wildcard, NS, MX atau delegasi zone pada MVP.

## 3. Peran dan akses
| Peran | Hak |
|---|---|
| Member | Melihat katalog, mengajukan, melihat dan mengelola miliknya, melaporkan penyalahgunaan |
| Moderator | Meninjau permintaan dan laporan pada guild yang ditugaskan |
| Admin guild | Mengatur panel, forum, role, kebijakan guild dalam batas global |
| Operator global | Mengelola domain, kredensial melalui environment, kebijakan global, pemulihan dan audit |

Semua interaksi memvalidasi guild, actor, role, ownership, status dan scope di server. Administrator Discord bukan otomatis operator global. Gunakan ID operator dari konfigurasi deployment. Jangan meminta izin Administrator untuk bot.

## 4. Desain forum dan Components V2
Forum `free-subdomain` berisi satu post katalog per domain, dibuat bot. Forum read-only bagi member untuk pembuatan post dan pesan publik jika diinginkan; interaksi melalui tombol. Post domain tetap tersedia meski kuota penuh. Forum publik bukan tempat menyimpan permintaan sensitif. Panel bantuan dan pengumuman dapat berada di channel terpisah. Forum review privat opsional untuk staff; pengguna menerima status melalui respons ephemeral dan dapat membuka kembali dashboard.

Tag katalog: Available, Limited, Maintenance, Closed. Tag review privat: Pending, Approved, Rejected, Failed. Bot menyimpan forum/thread/message ID; pemulihan panel tidak membuat duplikat. Periksa dukungan forum dan permission pada guild saat setup.

### 4.1 Aturan visual wajib
- Semua panel dan respons terstruktur memakai Components V2 (`IS_COMPONENTS_V2`), bukan embed klasik.
- Container tanpa accent color: jangan memanggil `setAccentColor`, jangan menyertakan `accent_color` pada payload, termasuk nilai hitam.
- Text Display untuk judul dan informasi, Section + thumbnail opsional, Separator untuk pemisah, Action Row untuk tombol/select. Thumbnail memakai icon server bila tersedia. Jangan menggunakan content/embed klasik pada pesan V2.
- Tampilan native Discord, ringkas, mobile-first; tombol Secondary sebagai default, Danger untuk hapus, Success untuk persetujuan. Warna tombol bukan accent container.
- Gunakan pagination dan batas komponen Discord; jangan menampilkan data sensitif di panel publik. Waktu menggunakan timestamp Discord; log UTC, tampilan administratif WIB.

### 4.2 Wireframe katalog (representasi teks)
```
# Free Subdomain
example.net
────────────────────
Status: Available
Record: A / AAAA / CNAME
Biaya: Gratis
Persetujuan: Manual
────────────────────
[ Claim Subdomain ] [ My Subdomains ]
[ Rules ] [ Report Abuse ]
```

### 4.3 Wireframe dashboard privat
```
# My Subdomains
Aktif: 2/3 | Kuota pembuatan: 1/3
Reset kuota berikutnya: <timestamp>
────────────────────
[ Pilih subdomain ▼ ]
[ DNS Details ] [ Edit Target ] [ Delete ]
[ Refresh ]
```
Panel detail menampilkan FQDN, tipe, target, proxy, TTL, status, waktu pembuatan dan instruksi konfigurasi sesuai jenis record. Status DNS aktif berarti record berhasil dibuat, bukan website pasti online.

## 5. Alur pengguna
1. Buka forum, pilih post domain, klik Claim.
2. Bot memeriksa role, status domain, ban, usia akun/membership jika kebijakan aktif, kuota dan rate limit.
3. Pilih tipe record; modal meminta label subdomain, target DNS, tujuan penggunaan. Proxy mengikuti kebijakan domain (default DNS only).
4. Normalisasi dan validasi input; periksa konflik database dan Cloudflare; tampilkan preview ephemeral dan persetujuan aturan.
5. Konfirmasi menggunakan nonce berumur pendek dan terikat actor. Buat reservasi nama dan kuota secara atomik. Untuk manual, buat request pending dan kirim ke staff.
6. Worker membuat DNS record setelah persetujuan. Simpan record ID, status dan audit. Tampilkan hasil melalui dashboard; DM opsional jika diizinkan, bukan satu-satunya jalur notifikasi.
7. Edit target memerlukan ownership dan konfirmasi; tidak boleh mengubah FQDN. Perubahan target dapat memerlukan review ulang. Rename dilakukan melalui penghapusan dan klaim baru, mengikuti kuota.
8. Delete menampilkan konfirmasi eksplisit; hanya hapus record milik layanan berdasarkan ID terverifikasi. Lepaskan slot aktif setelah penghapusan terkonfirmasi. Nama yang dilepas dapat dikarantina sebelum digunakan kembali (default 24 jam).
9. Laporan abuse meminta FQDN, alasan dan bukti; diteruskan ke staff secara privat.

## 6. Slash commands
| Command | Fungsi |
|---|---|
| `/subdomain claim` | Alternatif klaim melalui slash command |
| `/subdomain list` | Dashboard privat milik pengguna |
| `/subdomain info` | Detail record milik pengguna |
| `/subdomain report` | Laporan penyalahgunaan |
| `/subadmin setup` | Pilih forum katalog, review, log, role staff |
| `/subadmin panel publish` | Publikasi/refresh katalog |
| `/subadmin domain add` | Daftarkan domain yang sudah aktif di Cloudflare dengan zone ID dan alias credential |
| `/subadmin domain list` | Daftar domain dan status |
| `/subadmin domain edit` | Kebijakan, kapasitas, mode review, proxy, guild scope |
| `/subadmin domain disable` | Hentikan klaim baru tanpa menghapus record |
| `/subadmin domain enable` | Buka kembali klaim setelah validasi Cloudflare |
| `/subadmin domain delete` | Hapus domain dari katalog dengan pemeriksaan dependensi dan konfirmasi |
| `/subadmin request list` | Antrean permintaan |
| `/subadmin request approve/reject` | Keputusan staff beserta alasan |
| `/subadmin record inspect/revoke` | Pemeriksaan atau pencabutan terotorisasi |
| `/subadmin user block/unblock` | Pengendalian abuse |
| `/subadmin config show/set` | Pengaturan kuota, role, cooldown, kebijakan |
| `/subadmin stats` | Statistik kapasitas, request, kegagalan |
| `/subadmin sync` | Rekonsiliasi DNS dan database, dry-run default |

Notasi approve/reject berarti dua subcommand terpisah. Struktur registrasi harus mengikuti batas nesting Discord. Aksi admin sensitif menggunakan preview dan konfirmasi; domain removal permanen bukan operasi cascade otomatis.

### 6.1 Lifecycle domain
- Add: operator memasukkan domain, zone ID dan alias token yang sudah tersedia di secret store. Validasi zone, akses DNS dan duplikasi global; simpan konfigurasi lalu publikasikan post forum pada guild yang dipilih. Tidak perlu restart untuk domain dengan kredensial yang sudah tersedia. Token baru memerlukan konfigurasi secret melalui VPS.
- Disable: hentikan klaim dan approval baru; pertahankan DNS aktif dan akses pengelolaan pengguna. Panel berubah menjadi Closed.
- Enable: validasi ulang zone dan kredensial, lalu buka katalog kembali.
- Delete: tampilkan jumlah alokasi aktif, request pending, job dan panel terdampak. Tolak penghapusan jika masih ada dependensi aktif atau operasi ambigu. Operator harus menyelesaikan request dan mencabut atau menunggu pengguna menghapus alokasi terlebih dahulu. Setelah konfirmasi, soft-delete domain, arsipkan panel forum, pertahankan audit dan riwayat. Jangan menghapus zone Cloudflare atau record eksternal.
- Semua perubahan status dan pemeriksaan dependensi menggunakan transaksi dan lock domain yang sama dengan proses klaim; perubahan panel dijalankan melalui job yang dapat diulang. Domain yang dihapus dapat didaftarkan kembali melalui reaktivasi terkontrol setelah validasi.

## 7. Cloudflare integration
- Gunakan domain yang sudah aktif; jangan membuat zone baru untuk setiap subdomain.
- API token Bearer dengan DNS Write dan DNS Read bila diperlukan, dibatasi pada zone yang dialokasikan. Zone Read hanya bila perlu discovery/validasi metadata. Jangan gunakan Global API Key. Token tidak dikirim lewat Discord.
- Endpoint: GET/POST `/zones/{zone_id}/dns_records`; GET/PATCH/DELETE `/zones/{zone_id}/dns_records/{record_id}`. Validasi HTTP status, `success`, `errors` dan bentuk response.
- A menerima IPv4 publik, AAAA IPv6 publik, CNAME hostname valid tanpa skema/port/path. Tolak loop, target internal, reserved/private/link-local/loopback, label wildcard, apex, label yang diawali/diakhiri hyphen, dan karakter tidak valid. Default label 3–63 karakter ASCII lowercase; reserved names dan protected prefixes configurable.
- Periksa seluruh record pada nama yang sama, termasuk record yang tidak dikelola bot. Jangan overwrite record eksternal. Gunakan zone khusus distribusi untuk mengurangi blast radius.
- TTL auto (1) default; proxy hanya untuk tipe yang mendukung dan bila diizinkan kebijakan. Jangan menjanjikan HTTPS otomatis; jelaskan custom domain verification dan TLS origin.
- Tambahkan comment/marker layanan dan operation ID tanpa PII. Rekonsiliasi berdasarkan zone, record ID, FQDN, tipe dan marker. Jangan mengambil alih record eksternal secara otomatis.
- Timeout, retry terbatas dengan exponential backoff + jitter, hormati Retry-After/429. Untuk timeout mutasi, lakukan rekonsiliasi sebelum retry agar tidak membuat duplikat. Jika hasil ambigu, tahan reservasi dan tandai needs_review.

## 8. Arsitektur dan data
Discord Gateway → interaction router → authorization/validation → domain & quota services → PostgreSQL transactional outbox → provisioning worker → Cloudflare API → audit + notification.

Modul: commands, components, modals, policies, repositories, cloudflare adapter, worker, reconciliation, observability, migrations, tests. Tidak ada public HTTP server yang wajib dibuka untuk Gateway bot.

| Tabel | Data utama |
|---|---|
| guild_configs | guild_id, forum/log/review IDs, roles, policies |
| domains | id, zone_id, base_domain, credential_alias, status, capacity, policy, deleted_at |
| domain_guilds | domain_id, guild_id |
| panels | guild_id, domain_id, thread_id, message_id |
| requests | id, user_id, guild_id, fqdn, type, target, state, reviewer, timestamps |
| allocations | id, domain_id, owner_id, guild_id, fqdn, record_id, type, target, state, timestamps |
| name_reservations | fqdn unique, request_id, state, expires_at |
| quota_events | user_id, domain_id, operation_id unique, status, created_at |
| jobs | operation_id unique, payload, attempts, lease, state, next_run |
| blocks | scope, user_id, reason, expiry |
| audit_logs | actor, action, resource, result, correlation_id, timestamp |
| abuse_reports | reporter, allocation, reason, evidence, status |

State machine: pending_review → approved → provisioning → active; rejected/cancelled/expired untuk request sebelum provisioning; failed/needs_review untuk kegagalan; active → updating/deleting → active/deleted; suspended/revoked untuk tindakan moderasi (DNS removal terverifikasi). Pending dan operasi ambigu menahan slot dan reservasi; request pending memiliki expiry configurable (default 24 jam), tetapi operasi ambigu tidak dilepas tanpa rekonsiliasi. Kuota dihitung dari pembuatan sukses + reservasi in-flight, dengan rollback untuk kegagalan yang dipastikan tidak membuat record. Gunakan transaksi PostgreSQL, row locks pada counter kuota dan domain, foreign keys, unique index, serta SELECT FOR UPDATE SKIP LOCKED untuk klaim job dengan lease. Semua jalur mutasi mengikuti urutan lock konsisten; retry transaksi yang mengalami deadlock atau serialization failure. Jangan menahan transaksi selama request jaringan. Jika API sukses namun commit gagal, worker recovery menemukan record melalui marker. Neon mendukung beberapa worker dengan lease persisten; mulai dengan satu instance bot. Gunakan koneksi pooled TLS untuk runtime dan koneksi direct untuk migrasi.

## 9. Keamanan dan abuse prevention
- Least privilege, guild isolation, ownership checks pada setiap button/modal/command; custom ID tidak dipercaya. Nonce terikat actor dan action, expiry, replay protection; gunakan parameterized SQL.
- Rate limit per user/guild/global, limit antrean, batas kapasitas domain, denylist label (admin, login, bank, mail, dll.), aturan anti phishing/malware/spam/impersonation, review manual dan mekanisme takedown.
- Tidak melakukan HTTP fetch terhadap target pengguna pada MVP (mengurangi SSRF). Validasi DNS tidak menjamin konten aman; CNAME dapat berubah setelah persetujuan. Staff dapat mencabut akses dan melakukan review berkala.
- Token Discord dan Cloudflare hanya di environment/secret store VPS, tidak di database plaintext, repository, log, modal atau pesan. Redact secrets, gunakan file permission ketat, rotasi token dan dependency audit.
- Audit append-only pada level aplikasi, backup terenkripsi, akses log terbatas, retention configurable (usulan 90 hari audit, 30 hari request gagal). Hindari publikasi ID pengguna/target tanpa kebutuhan. Sediakan prosedur insiden: disable domain, revoke token, audit, rekonsiliasi, restore.
- Bot tidak meminta Message Content intent jika semua flow menggunakan interaksi; gunakan permission minimum untuk forum, thread, pesan dan log. Matikan mention otomatis pada input pengguna.

## 10. Deployment dan operasi
Environment: DISCORD_TOKEN, DISCORD_CLIENT_ID, OPERATOR_IDS, DATABASE_URL, DIRECT_DATABASE_URL, CLOUDFLARE_TOKEN_<ALIAS>, LOG_LEVEL. Sediakan .env.example tanpa secret, README, migration command, register-command script terpisah, PM2 config, Dockerfile opsional. Registrasi guild untuk staging, global setelah lulus uji. VPS restart otomatis, graceful shutdown, Neon pada region terdekat yang tersedia, pool koneksi kecil, timeout dan retry terbatas, backup PostgreSQL terenkripsi serta restore drill. Periksa kebijakan scale-to-zero dan batas paket Neon; cold start dapat menambah latensi. Pantau latency, job backlog, error API, quota conflicts, worker heartbeat dan drift. Target internal: acknowledge interaksi <3 detik, defer sebelum operasi jaringan, p95 respons lokal <1 detik pada beban staging yang disepakati; provisioning eksternal tidak dijamin.

## 11. Acceptance criteria dan pengujian
- Semua panel V2 tidak memiliki accent_color maupun embed klasik; uji snapshot payload dan tampilan mobile Discord.
- Dua user mengklaim nama sama bersamaan: maksimal satu reservasi dan satu record; konflik lintas guild juga ditolak.
- Klaim keempat ditolak saat kuota aktif atau kuota 48 jam habis; delete tidak memulihkan kuota pembuatan; batas waktu diuji dengan fake clock.
- User A tidak bisa membaca detail privat, edit atau delete milik B melalui custom ID yang dimodifikasi; staff guild A tidak bisa mengelola guild B.
- Nama eksternal/protected tidak pernah ditimpa; domain disabled menolak klaim baru.
- Add domain memvalidasi zone dan menolak duplikat; delete ditolak jika ada alokasi/request/job aktif; penghapusan katalog tidak menghapus zone atau DNS eksternal. Uji race antara klaim dan penghapusan domain.
- Uji koneksi Neon terputus, cold start, pool exhaustion, migrasi dan recovery job.
- Approval ganda, replay, restart worker, timeout API, 429, 5xx, sukses API sebelum crash DB, dan delete ambigu tidak menghasilkan duplikat atau pelepasan slot prematur.
- Panel forum dapat dipulihkan tanpa post duplikat; DM gagal tidak menghilangkan akses status.
- Unit test validasi/policy, integration test PostgreSQL dan mocked Cloudflare, end-to-end staging dengan zone khusus dan Discord test guild. Tidak menjalankan tes destruktif di zone produksi.
- Release gate: seluruh tes kritis lulus, tidak ada temuan security high/critical yang belum ditangani, dokumentasi setup dan rollback tersedia.

## 12. Tahapan implementasi (setelah PRD disetujui)
1. Fondasi project, database, permission, konfigurasi dan test harness.
2. Forum katalog, Components V2, modal dan dashboard privat.
3. Kuota/reservasi, review, Cloudflare adapter dan worker recovery.
4. Admin, audit, abuse, reconciliation dan backup.
5. Security review, staging, deployment dan dokumentasi.

## 13. Di luar MVP dan keputusan terbuka
TXT verification, beberapa record per alokasi, integrasi hosting, custom branding, statistik publik, renewal/expiry otomatis dan web dashboard adalah fase berikutnya. Konfirmasi nama bot, daftar domain, apakah forum katalog per domain sesuai, kuota global vs per domain, mode approval, role member, dan kebijakan proxy sebelum coding. Tidak ada kode aplikasi yang dibuat pada tahap PRD ini.

## 14. Referensi teknis
- Discord Components: https://discord.com/developers/docs/components/reference
- Discord API docs source: https://github.com/discord/discord-api-docs/blob/main/developers/components/reference.mdx
- Cloudflare DNS create: https://developers.cloudflare.com/api/dns/records/methods/create/
- Cloudflare token permissions: https://developers.cloudflare.com/fundamentals/api/reference/permissions/
