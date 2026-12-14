# AVERRO ERP SUITE — SECURITY AUDIT (FRONTEND)

**Tanggal:** 2026-12-13 · Lingkup: aplikasi frontend Averro ERP (kode sumber, konfigurasi, penyimpanan klien, penanganan token, XSS, keterbukaan data).

## 1. Temuan & remediasi

| # | Risiko | Temuan | Klasifikasi | Remediasi | Status |
| --- | --- | --- | --- | --- | --- |
| S-1 | **Rendah (by-design, terdokumentasi)** | Izin diperiksa di frontend (route guard, `usePermission`, tombol conditional) — **bukan** batas keamanan | Informasi | dokumentasi eksplisit di setiap layer (`constants/permissions.ts`, README, arsitektur): backend FastAPI tetap enforcement; API key LLM hanya server-side | ✅ Terdokumentasi |
| S-2 | Sedang | Token akses disimpan di `localStorage` (magnet XSS) | Diterima dengan mitigasi | pola SPA umum; refresh single-retry + purge total saat 401; **rekomendasi hardening** cookie httpOnly + CSRF di fase backend | 🟡 Tersisa (butuh backend) |
| S-3 | Rendah | Pesan error teknis (`err.title/detail` backend) bisa tampil ke pengguna | Diperbaiki | `describeError` memetakan ke pesan terlokalisasi; `Error` JS generik **tidak membocorkan pesan internal** (unit terverifikasi `SQLSTATE` tidak lolos); correlation ID aman ditampilkan | ✅ Fixed |
| S-4 | Rendah | Tanpa correlation ID → sulit telusur insiden | Diperbaiki | `X-Request-ID` per request + ApiError.correlationId; log konsol berkorrelasi | ✅ Fixed |
| S-5 | Rendah | `v-html`/render HTML tak aman | Terverifikasi aman | grep audit: tidak ada `v-html` di source; `v-text`/interpolasi standar; RichTextEditor Tiptap (sanitasi bawaan) satu-satunya HTML kaya | ✅ Aman |
| S-6 | Rendah | URL eksternal / open redirect | Terverifikasi aman | navigasi hanya via RouterLink/router.push path internal; link luar tidak ada | ✅ Aman |
| S-7 | Sedang | Kredensial/API key di env frontend | Terverifikasi bersih | `.env.example` hanya konfigurasi publik (mode API, base URL, locale, tema); **tidak ada rahasia**; komentar eksplisit larangan kredensial | ✅ Bersih |
| S-8 | Rendah | Log sensitif ke konsol | Terverifikasi | console hanya correlation + komponen/log error (tanpa token/body); mock badge jelas | ✅ Aman |
| S-9 | Rendah | Informasi berlebih di pesan pengguna | Diperbaiki | stack trace/SQL/token tidak pernah tampil; hanya title terlokalisasi + detail + correlation | ✅ Fixed |
| S-10 | Rendah | Input tak tepercaya | Mitigasi | validasi zod + kontrol form (mask, persen 0–100, uang) + escape CSV (`csvCell` quote) saat ekspor; `printHtml` escape `<>&` pada title | ✅ Mitigasi |
| S-11 | Informasi | Lockfile/dependensi | Diperbaiki (sebagian) | `npm audit` awal: 11 temuan (2 kritis, 1 tinggi, 8 sedang) — **semua di devDependencies kecuali `zod`** (runtime). `npm audit fix` non-breaking diterapkan: zod 3.24.1 → 3.25.76 (dalam rentang semver), seluruh suite diverifikasi ulang hijau (129 unit + 22 e2e + build). Sisa temuan butuh major upgrade — lihat §2 | ✅ Sebagian + terdokumentasi |

## 2. Audit dependensi — detail

`npm audit fix` (non-breaking) diterapkan → **tersisa 10 temuan (2 kritis, 1 tinggi, 7 sedang)**:

| Paket | Tingkat | Runtime/Dev | Fix tersedia | Keputusan |
| --- | --- | --- | --- | --- |
| `vitest`/`tinypool`/`@vitest/mocker` | kritis | **devDependency** (test runner — tidak pernah dikirim ke browser) | vitest 5.1.2 (major) | Tidak dipaksa: major upgrade runner uji = risiko regression tanpa nilai keamanan runtime; dicatat sebagai tugas CI berikutnya |
| `zod` | tinggi | runtime | zod 4.6.7 (major) | **Tidak dipaksa** (melanggar "preserve approved stack"): eksploit butuh payload koleksi raksasa melewati validasi — di aplikasi ini zod hanya memvalidasi objek form kecil buatan sendiri (bukan input eksternal tak tepercaya); zod sudah dinaikkan ke 3.25.76 (semver-compatible) |
| `vue-tsc`, `@vue/language-core`, `glob`, `minimatch`, `js-beautify`, `editorconfig` | sedang | **devDependencies** (build tooling) | versi dalam major baru | di luar cakupan rilis; direkomendasikan `npm audit fix --force` terjadwal di CI dengan validasi penuh |

**Poin penting**: tidak ada kerentanan pada dependensi **runtime** yang dikirim ke browser (vue, pinia, vue-router, axios, chart.js, tailwind, headlessui, tiptap, three, lucide, vue-i18n bersih) selain advisori zod ber-risiko-praktis-rendah di atas.

## 3. Risiko tersisa (jujur)

1. **localStorage token (S-2)** — risiko XSS-ke-token inheren pola ini. Migrasi ke refresh-token cookie httpOnly memerlukan perubahan kontrak backend (IAM); dicatat sebagai rekomendasi fase berikutnya.
2. **Mode `http` belum diverifikasi terhadap backend asli** — kontrak keamanan (TLS, header CORS, cookie) di luar cakupan sandbox.
3. **CSP header** — harus diatur pada hosting (backend/CDN), di luar kendali repo frontend; rekomendasi `default-src 'self'` + allow font/chart.
4. **10 advisori dev-dependency** (tabel §2) — mayoritas tooling uji/build; upgrade major direkomendasikan terjadwal di CI, bukan dipaksakan di rilis ini.

## 4. Kesimpulan (termasuk pass-2)

Pass-2 tidak menemukan isu keamanan baru: skrip audit QA (`scripts/*.mjs`) hanya memuat akun demo publik (`averro123`, tercetak di layar login) — bukan kredensial; `.env.example` tetap bersih; tidak ada rahasia baru masuk repo. Tidak ditemukan kebocoran kredensial, XSS aktif, atau keterbukaan data. Remediasi nyata dilakukan: error normalization (S-3), correlation ID (S-4), zod 3.25.76 (S-11), sanitasi print/CSV. Risiko struktural tersisa (penyimpanan token, CSP, advisori devDependencies) didokumentasikan dengan rekomendasi — bukan disembunyikan.
