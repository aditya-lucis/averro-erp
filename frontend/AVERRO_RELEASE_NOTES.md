# AVERRO ERP SUITE — RELEASE NOTES

## Averro-ERP-Frontend-v1.1.0-Release.zip

**Tanggal rilis:** 2026-12-14 · **Stack:** sama dengan v1.0.0 (Vue 3.5 + TypeScript 5.7 strict + Tailwind CSS 4 + Pinia + Vite 6)

### Isi utama v1.1.0 — Adaptive UI, Dynamic Theming & User Personalization Engine

- **Dynamic Theme Engine** — 8 preset (Terang, Gelap, Midnight, Ocean, Forest, Graphite, Sandstone, Tidal) + `system` (ikut OS) + **tema kustom penuh** (11 warna jangkar, nama, mode terang/gelap) dengan ramp 50–950 otomatis, guard kontras WCAG AA, palet saran, ekspor/impor JSON. Token semantik via CSS variables — tanpa warna hardcode di komponen; menambah preset baru = 2 file config.
- **4 layout navigasi** — sidebar kiri, navigasi atas, atas + sidebar kedua, hybrid rail — berganti tanpa memutus route, status aktif, breadcrumb, atau izin.
- **Kustomisasi menu** — urutkan grup (drag & drop + alternatif keyboard), sematkan favorit, sembunyikan grup/item, grup menu pribadi. **Murni visual — tidak melewati otorisasi** (guard route & backend tetap otoritatif; dicatat eksplisit di UI).
- **Panel konteks kanan** — 7 widget (notifikasi, persetujuan, aktivitas, aksi cepat, favorit, kalender, dokumen terbaru), urutan + visibilitas + lebar 300–440px (resize in-place).
- **Dashboard builder** — 15 widget berbasis izin (keuangan, AR/AP, inventori, penjualan, produksi, SDM, proyek, persetujuan, aktivitas), grid 12 kolom resize (3/4/6/8/12 × sm/md/lg), multi-view, edit drag & drop langsung di dasbor. **Data selalu nyata dari endpoint modul** — empty state jujur saat kosong.
- **Display & density** — skala font 87,5–112,5%, 3 kepadatan UI/baris tabel, 4 radius, 3 gaya kartu, tombol, lebar sidebar/konten.
- **Aksesibilitas** — level animasi + reduced motion eksplisit (di atas preferensi OS), gaya ikon outline/solid.
- **Halaman pengaturan terpusat** `/settings/appearance` — 11 kategori dengan pratinjau langsung + bilah Simpan/Buang, scrollspy kategori, responsif penuh (chips horizontal di mobile).
- **Persistensi** — prioritas pengguna > organisasi > aplikasi, migrasi versi, adopsi kunci lama sekali jalan, fallback per-field (payload korup tidak pernah merusak startup). Mode mock jujur menyimpan lokal per perangkat (badge cakupan); kontrak FastAPI terdokumentasi di `docs/PERSISTENCE_ADAPTER.md`.

### Bug fix v1.1.0

1. **`mix()` color science** — kontrak kanal `toHex` (0–1) vs `parseHex` (0–255) tidak konsisten → `lighten/darken/ensureContrast` dan ramp netral tema kustom menghasilkan ekstrem putih/hitam. Diperbaiki dengan normalisasi; guard kontras kini benar-benar berfungsi (tertemu lewat unit test baru).
2. **`structuredClone` pada proxy Pinia** — `discard()`/`save()` dasbor bisa melempar `DataCloneError` di browser karena tampilan store Pinia reaktif. Diganti `cloneJson()` (JSON round-trip) di seluruh lapisan personalisasi.
3. `label: 'DSO'` bertipe string di `dashboard/registry.ts` (harus `L` dwibahasa) + narrowing `DASHBOARD_WIDGETS` di `DashboardGrid` (error TS).
4. `prefer-const` di `personalization/adapter.ts` (eslint 1 error → 0).
5. Overlap chip kategori mobile dengan header halaman pengaturan → chips bar `sticky` in-flow; bilah Simpan/Buang kini pointer-transparan + padding bawah.

### Validasi v1.1.0 (hasil eksekusi nyata, lingkungan rilis ini)

`vue-tsc` 0 error · `eslint` 0 error · **vitest 185/185** (131 v1.0.0 + 54 baru: personalization/theme) · build produksi ✓ · smoke Playwright + audit visual VLM (desktop 1440, mobile 390, dark theme, builder warna) semua PASS, overflow horizontal 0px.

Dokumentasi baru: `docs/PERSONALIZATION.md` (induk), `THEME_ARCHITECTURE.md`, `PERSONALIZATION_TYPES.md`, `PERSISTENCE_ADAPTER.md`.

---

## Averro-ERP-Frontend-v1.0.0-Release.zip

**Tanggal rilis:** 2026-12-13 · **Stack:** Vue 3.5 + TypeScript 5.7 (strict) + Tailwind CSS 4 + Pinia + Vue Router + TanStack Query + Headless UI + Tiptap + Three.js + Chart.js · **Build:** Vite 6

---

## 1. Versi & isi rilis

Rilis frontend **produksi** Averro ERP Suite — 8 modul ERP lengkap (Finance, Procurement, Inventory, Sales & CRM, Production, Human Capital, Project, Business Intelligence), Wisdom Engine AI, Administrasi Sistem, plus **Averro Frontend Core System** terpusat yang dibangun pada siklus ini:

- **Select System** — `SearchSelect`/`MultiSelect`: single/multi/grouped/remote-debounced/infinite-scroll/creatable/disabled-options, keyboard penuh.
- **Form System** — 15 kontrol (`DatePicker`, `DateRangePicker`, `TimePicker`, `MoneyInput`, `PercentInput`, `MaskedInput`, `NumberInput`, `FileUpload`, `RichTextEditor` Tiptap, `Checkbox`, `RadioGroup`, `Switch`, `Textarea`, `FormField`, `Input`) + `useFormGuard` (unsaved changes).
- **Notification System** — toast dedup/sticky/pause-on-hover/snackbar/action, notification center, confirm dialog destruktif, API `notify`.
- **Error Handling** — `describeError` terpusat (400–504 i18n), field errors 422, **correlation ID `X-Request-ID`**, retry terbatas GET-only, global errorHandler + fallback render + `ErrorBoundary` + `OfflineState`.
- **DataTable** — resize kolom, **saved views persist**, bulk bar, **virtual scrolling > 500 baris**, sticky header.
- **Overlay/Workflow** — `Drawer`, `Tooltip`, `Popover`, `DropdownMenu`, `ContextMenu`, `Breadcrumb`, `Stepper`, `Accordion`, `WorkflowStepper`, `LifecycleTracker`, `FinancialAmount`, `DocumentNumber`, `ActivityFeed`.
- **Utilities** — WIB `formatDateTimeTz`, clipboard, ekspor CSV/JSON, print, `useHotkeys`, `usePermission`, `useTheme`.

## 2. Peningkatan utama

1. Konsistensi lintas-modul: satu implementasi kontrol/UX (lihat `docs/REPLACED_COMPONENTS.md` — 15 pola duplikat/ad-hoc dikonsolidasi).
2. Pesan error manusiawi dwibahasa per status HTTP + correlation ID untuk dukungan.
3. Kinerja: virtual table, remote select debounced + infinite scroll, chunk terpisah (chartjs/tiptap/three).
4. Keamanan UX: tidak ada stack trace/SQL/token ke pengguna; sanitasi CSV/print.
5. Zona waktu operasional WIB eksplisit untuk datetime.

## 3. Bug fix (23 total — 15 pass-1 + 8 pass-2; detail lengkap di `AVERRO_QA_AUDIT_REPORT.md`)

**Pass-1:** listener session-expired bocor → lifecycle benar (F-01) · dead code form/tabel (F-02, F-10) · `window.confirm` → dialog terpusat (F-03) · CSV inline → util · hack locale ConfirmHost (F-07) · listener 3D (F-14) · clear-filter hack + reset page (F-15) · breadcrumb inline → komponen · Ctrl+K → `useHotkeys` · toast error mentah → `describeError` (F-04/F-05) · date-from/to dua kolom → `DateRangePicker` · bulk approve → bulk bar DataTable · timezone WIB (F-12).

**Pass-2 (audit final):** **overflow horizontal mobile 390px di dashboard** — KPI card responsif (F-16) · **overflow horizontal desktop semua halaman (≤1536px)** — topbar/breadcrumb dapat menyusut benar (F-17) · pesan penolakan tipe vs ukuran FileUpload dipisah (F-18) · `v-model:files` reset induk tersinkron (F-19) · klik label DatePicker membuka kalender (F-20) · pembersihan 51 unused-vars + dead code (`zodSchemaFor`, `localFilter`, 40+ import/var) → eslint 0 error 0 unused-vars (F-21) · aria-label Stepper akurat · dukungan tombol Space pada FileUpload.

## 4. Batasan yang diketahui (diungkap penuh)

1. **Mode `http` belum teruji terhadap backend FastAPI asli** (backend tidak berjalan di lingkungan rilis) — kontrak diverifikasi lewat unit + adapter mock 15 alur. Set `VITE_API_MODE=http` + `VITE_API_BASE_URL` untuk integrasi.
2. **10 advisori `npm audit`** tersisa — mayoritas devDependencies (vitest/tinypool/glob/minimatch); 1 runtime advisori zod (naik ke 3.25.76; fix penuh butuh zod 4 major). Rincian + keputusan di `AVERRO_SECURITY_AUDIT.md`.
3. **eslint 5.429 warning kosmetik** (0 error) — fix massal ditunda (P3).
4. **Token di localStorage** — rekomendasi migrasi cookie httpButuh dicatat (butuh backend IAM).
5. **Playwright project mobile** dinonaktifkan; responsivitas via breakpoint Tailwind.
6. Data **mock** berlabel jelas di seluruh UI; tidak ada data nyata dalam rilis.

## 5. Instalasi

```bash
unzip Averro-ERP-Frontend-v1.0.0-Release.zip -d averro-frontend
cd averro-frontend
npm ci                # dari package-lock.json (diverifikasi)
cp .env.example .env  # sesuaikan VITE_API_MODE / VITE_API_BASE_URL
npm run dev           # http://localhost:3000
```

## 6. Build produksi

```bash
npm run build         # vue-tsc (strict) + vite build → dist/
npm run preview       # serve hasil build
```

## 7. Validasi

```bash
npm run typecheck     # vue-tsc
npm run lint          # eslint (0 error)
npm run test:unit     # vitest — 131/131
npx playwright test   # 22/22 (butuh browser: npx playwright install chromium)
node scripts/ui-audit-programmatic.mjs   # audit UI programatik (3 viewport × 7 halaman)
```

Hasil eksekusi aktual pada lingkungan rilis ini: **semua hijau** (tsc, eslint 0 error/0 unused-vars, vitest 131/131, Playwright 22/22, build, probe overflow 5 lebar layar × 7 halaman) — rincian perintah/suite di `AVERRO_TEST_REPORT.md`.

## 8. Struktur ZIP

`src/` (lengkap) · `public/` (logo resmi, manifest) · `tests/unit` · `tests/e2e` · `scripts/` (skrip audit QA yang dapat direproduksi: `ui-audit*.mjs`, `perf-audit*.mjs`) · `docs/` (arsitektur, komponen, migrasi, konsolidasi) · `README.md` · `package.json` + `package-lock.json` · `tsconfig.json` · `vite.config.ts` · `eslint.config.js` · `playwright.config.ts` · `index.html` · `.env.example` · laporan (QA/TEST/SECURITY/RELEASE).

**Dikecualikan:** `node_modules/`, `dist/`, `test-results/`, `.git`, cache, log, file env personal, kredensial (tidak ada dalam sumber — diverifikasi).
