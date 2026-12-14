# AVERRO ERP SUITE — QA AUDIT REPORT

**Tanggal:** 2026-12-13 · **Versi auditan:** `averro-frontend` (pra-core-system) → v1.0.0 (pasca-integrasi + **audit pass-2**) · **Auditor:** Senior QA Engineer / Frontend Architect

> **Pass-2** dilakukan setelah Frontend Core System terintegrasi: audit-diri seluruh komponen baru + audit UI/UX responsivitas programatik nyata (browser Playwright) + audit performa. Temuan pass-2 = F-16…F-21 (§3), semua diperbaiki & diverifikasi ulang.

## 1. Ruang lingkup audit

Audit penuh proyek frontend yang sudah berjalan (bukan rebuild): arsitektur, seluruh komponen Vue, composables, Pinia stores, router, klien API + interceptor, tipe TypeScript, utilitas, validasi form, sistem notifikasi, penanganan error, auth/RBAC, komponen bersama, 8 modul ERP + Wisdom Engine + Administrasi, konfigurasi environment, dependensi paket. Fokus tugas: **audit + bangun Frontend Core System terpusat + integrasi + pengujian + dokumentasi**.

**Baseline pra-audit:** `vue-tsc` PASS · vitest 48/48 PASS · eslint 0 error · build PASS — aplikasi berfungsi; audit menemukan 15 cacat (0 P0, 0 P1, 13 P2, 2 P3) yang semuanya diperbaiki dan diverifikasi ulang.

## 2. Temuan bug & perbaikan

| ID | Tingkat | Lokasi | Temuan | Akar masalah | Perbaikan | Verifikasi |
| --- | --- | --- | --- | --- | --- | --- |
| F-01 | P2 | `App.vue` | Listener `averro:session-expired` diregistrasi tanpa cleanup (bocor listener saat remount/HMR) | registrasi di scope setup tanpa lifecycle | `onMounted`/`onBeforeUnmount` + fallback UI render-error (`onErrorCaptured`) | tsc+e2e PASS |
| F-02 | P2 | `DocumentFormPage.vue` | Dead code `buildFieldSchema()` (tidak pernah dipanggil) — validasi diduplikasi manual | sisa refactor | diganti `zodSchemaFor()` yang terpakai + path validasi terpusat | vitest `errors/form` PASS |
| F-03 | P2 | `DocumentFormPage.vue` | Guard unsaved-changes pakai `window.confirm` native (inkonsisten UX, tak dwibahasa) | implementasi ad-hoc | `useFormGuard` (route-leave dialog `useConfirm` + beforeunload) | vitest form-system PASS |
| F-04 | P2 | `api/http.ts` | Tanpa correlation ID; pesan error HTTP mentah (teknis) ke pengguna | normalisasi tidak terpusat | header `X-Request-ID` + `describeError` (peta 400–504 i18n) | vitest `errors.spec` PASS |
| F-05 | P2 | `api/http.ts` | Tanpa retry untuk operasi aman; tanpa Vue global error handler | — | retry terbatas GET-only (3 upaya) + `app.config.errorHandler` + `ErrorBoundary` | vitest PASS |
| F-06 | P2 | `stores/toast.ts` | Tanpa dedup, semua auto-dismiss (tak ada sticky), tanpa pause/snackbar | store minimal | dedup key, `duration:0` sticky, pause-on-hover, varian snackbar, action | vitest `notify.spec` PASS |
| F-07 | P2 | `ConfirmHost.vue` | Hack deteksi locale: `$t('app.notAuthorizedTitle') === 'Akses Ditolak'` untuk memilih teks | kunci i18n tidak ada | kunci `confirm.danger` (id/en) | vitest+e2e PASS |
| F-08 | P2 | `SearchSelect.vue` | Single-select saja; tanpa multi/grouped/remote/creatable/disabled-options | varian belum dibangun | Select System penuh (`select/core.ts` + SearchSelect + MultiSelect) | vitest `select-system` PASS |
| F-09 | P2 | `DataTable.vue` | Tanpa resize kolom/saved views/virtual scroll; CSV duplikat inline di list page | fitur belum ada | upgrade DataTable + `utils/export` | vitest `datatable.spec` PASS |
| F-10 | P3 | `DataTable.vue` | Dead function `cellNumeric()` selalu return null | sisa refactor | dihapus | tsc PASS |
| F-11 | P2 | seluruh modul | 15+ kontrol form/overlay/workflow belum ada (Checkbox, DatePicker, Drawer, Tooltip, Stepper, …) | belum dibangun | dibangun di core system & diintegrasikan | vitest form-system PASS |
| F-12 | P2 | `utils/format.ts` | Datetime dirender timezone browser lokal padahal operasional WIB | tanpa opsi tz | `formatDateTimeTz` (default `Asia/Jakarta`) | vitest format-export PASS |
| F-13 | P2 | utils | Tanpa clipboard/export/print/hotkey/permission util; izin tak diekspos composable | — | `clipboard.ts`, `export.ts`, `print.ts`, `useHotkeys`, `usePermission`, `useTheme` | vitest PASS |
| F-14 | P3 | `Warehouse3d.vue` | Pointer listener canvas tak pernah dilepas saat dispose | cleanup tidak eksplisit | detach eksplisit `boundMove/Leave/Click` di `disposeScene()` | tsc+e2e (3D mount) PASS |
| F-15 | P3 | `DocumentListPage.vue` | `router.replace({}) \|\| (...)` side-effect di template + clear tak reset halaman | hack template | `clearFilters()` (reset q/status/dates/page) | e2e list flows PASS |

## 3. PASS-2 — Temuan, perbaikan, dan verifikasi (audit-diri core system + UI/UX + performa)

Metode: audit kode seluruh komponen baru, `eslint --format` untuk unused-vars, probe browser Playwright nyata (overflow dokumen & per-elemen di 390/768/1280/1366/1440/1536px, blank-page, clipping teks, error konsol, dialog fit, a11y, dark mode), audit request duplikat.

| ID | Tingkat | Lokasi | Temuan | Akar masalah | Perbaikan | Verifikasi |
| --- | --- | --- | --- | --- | --- | --- |
| F-16 | **P2** | `KpiCard.vue` / dashboard | Overflow horizontal mobile 390px (dokumen 465px > 390px) — nilai Rp KPI & badge delta tidak menyusut di grid 2 kolom | nilai `text-xl` tanpa truncate/min-w-0; delta tanpa shrink | nilai `truncate`+`title`+`text-lg sm:text-xl`, delta `shrink-0`, row `flex-wrap min-w-0` | probe mobile 390px → **390/390 ok** (7/7 halaman) |
| F-17 | **P2** | `Topbar.vue` + `Breadcrumb.vue` | Overflow horizontal desktop di SEMUA halaman (1396–1442px > 1366px) — klaster kanan topbar terdorong keluar | truncate tanpa `min-w-0` tidak bisa menyusut di bawah lebar teks (nowrap min-content); tombol pencarian `w-64` | `min-w-0` pada nav+crumb breadcrumb, chevron `shrink-0`, pencarian `w-48 2xl:w-64`, badge/periode/nama perusahaan dinaikkan ke `xl` | probe 1280/1366/1440/1536 × 7 halaman → **semua ok** |
| F-18 | P2 | `FileUpload.vue` | Berkas ditolak karena TIPE salah menampilkan pesan "melebihi batas ukuran" | satu pesan dipakai untuk dua alasan penolakan | kunci i18n `upload.badType` terpisah (id/en) | unit test baru: pesan ukuran vs jenis dibedakan — **PASS** |
| F-19 | P3 | `FileUpload.vue` | Parent mereset `v-model:files = []` tidak mengosongkan daftar (state internal desync) | tanpa watch prop | prop `files` + `watch` sinkronisasi model terkontrol | unit test baru: reset parent mengosongkan daftar — **PASS** |
| F-20 | P3 | `DatePicker.vue` | Klik label tidak membuka kalender; input dekoratif tidak bisa diklik | input readonly dengan hack blur; label `for` menunjuk input | trigger dijadikan satu `PopoverButton` (button = labelable) berisi input display | tsc+unit+e2e PASS |
| F-21 | P3 | lint/dead code | 51 unused-vars: `zodSchemaFor` (dead code terulang dari pass-1!), `localFilter` mati, ~44 import/var tak terpakai lintas 28 file, 1 error duplikat key saat refactor | akumulasi + sisa refactor | pembersihan menyeluruh via script ber-asesi (58 edit) + perbaikan dupe key | eslint: **0 error & 0 unused-vars**; tsc, 131 unit, 22 e2e tetap PASS |
| — | P3 | `Stepper.vue` | `aria-label` ol memakai kunci tak relevan (`app.shortcuts`) | salah kunci | `aria-label` = posisi langkah akurat | tsc PASS |
| — | P3 | komentar `handlers.ts` | `/* global search */` diterjemahkan ESLint sebagai deklarasi global (warning semu) | konvensi `/* global */` | komentar diganti | eslint PASS |
| — | dibuktikan | dark mode | Probe audit menandai bg `oklch(0.129 0.042 264.695)` "tak terduga" | heuristik mengecek format rgb; oklch = slate-950 Tailwind 4 | tidak ada bug — dark mode benar | verifikasi ulang presisi |
| — | dibuktikan | a11y tombol | Heuristik audit "2 tombol tanpa nama" | filter skrip cacat | probe presis: 0 tombol tanpa nama di journal-list | verifikasi ulang presis |

**Catatan metode:** audit visual citra diganti **audit programatik** (probe geometri elemen + console error + aria) karena lebih objektif dan dapat direproduksi; skrip tersedia di `scripts/ui-audit*.mjs` (ikut dalam ZIP untuk reproduksi).

### Hasil audit performa (bukti)
- **Bundle**: chunk terpisah lazy — `three-3d` 121,3 kB gzip, `chartjs` 102,7 kB, `tiptap` 92,3 kB, `index` 123,8 kB; 60+ chunk per-route.
- **Request duplikat**: mode mock = 0 panggilan jaringan API (adapter in-browser; 6 "call" yang terdeteksi awalnya adalah modul dev-server `src/api/*.ts`, bukan request) — dedup/caching via TanStack Query (staleTime 30s) + invalidasi mutasi (teruji `mock-flow.spec`).
- **Tabel besar**: virtual scrolling aktif >500 baris (unit test: 1000 baris → subset dirender), sticky header.
- **Pencarian**: debounce 300ms (list) / 350ms + AbortController + seq-guard race condition (unit test).
- **Memory leak**: listener session-expired (F-01), pointer 3D (F-14), tooltip timer, hotkey, resize — semua dibersihkan saat unmount.
## 4. Audit fungsional per area (pasca-perbaikan, pass-1 + pass-2)

- **Navigasi**: 22 test e2e memverifikasi route, guard izin (ESS diblokir dari admin/finance), redirect login, teardown sesi. Breadcrumb → komponen `Breadcrumb` (aria-current) — tanpa overflow (F-17).
- **Form**: validasi required/angka/persen terverifikasi unit; error server dipetakan `mapFieldErrors` ke `:error` tiap kontrol; guard unsaved; DatePicker kontrak `YYYY-MM-DD`; MoneyInput/PercentInput konvensi id-ID.
- **Searchable select**: single/multi/grouped/remote+debounce+infinite/creatable/disabled/max — unit terverifikasi (`select-system.spec`).
- **Notifikasi & error**: 4 jenis + dedup + sticky + pause + snackbar + confirm destruktif + retry + correlation — unit terverifikasi (`notify.spec`, `errors.spec`).
- **Tabel**: sorting event, visibility, seleksi/bulk, skeleton/empty/error/retry, virtual > 500 baris, saved views persist — unit terverifikasi (`datatable.spec`).
- **Keuangan (fokus khusus)**: `formatIDR` 0-desimal & tanda kurung accounting (negatif), `formatThousands` titik, tnum; PPN tampilan klien 11% dengan disclaimer nilai resmi backend Tax Engine; status posted immutable (e2e mock-flow: PATCH posted ditolak 409).
- **8 modul**: regression e2e — Finance (dashboard KPI, daftar JV, detail + workflow + audit, CoA tree, trial balance), Inventory (KPI, gudang, cari item, 3D WebGL, stock ledger), BI NLQ (tabel+chart, chip, history, guard ESS), permission guard, auth. Modul Procurement/Sales/Production/HCM/Project memakai jalur generik yang sama via registry (tercakup mock-flow unit 15 test + route permission).

## 5. Isu tersisa (jujur)

1. **P3 — eslint style warnings (5.386, turun 43 setelah pembersihan pass-2; 0 error, 0 unused-vars)**: seluruhnya kosmetik (`vue/singleline-html-element-content-newline` dll.), 0 error. Fix massal `--fix` menabrak 4.080 baris gaya lama — **sengaja tidak dijalankan** untuk menghindari diff besar tanpa nilai fungsional di rilis ini.
2. **P3 — E2E mobile project dinonaktifkan** di `playwright.config.ts` (komentar). Responsivitas diverifikasi manual via layout breakpoint Tailwind; katalog perangkat e2e mobile ditunda.
3. **P3 — `SearchSelect` creatable hanya menambah opsi lokal** (tidak menulis ke master data) — sesuai batas: penulisan master harus lewat API backend.
4. **Terbatas-backend**: mode `http` tidak dapat diverifikasi end-to-end di sandbox (backend FastAPI tidak berjalan); kontrak diverifikasi lewat normalisasi error unit + adapter mock 15 test alur. Terdaftar di AVERRO_RELEASE_NOTES.

## 6. Kesimpulan rilis

Tidak ada P0/P1 tersisa. Pass-1: 13 P2 + 2 P3 diperbaiki & diverifikasi. Pass-2: 4 P2 + 4 P3 baru (F-16…F-21 + Stepper/komentar) diperbaiki & diverifikasi ulang dengan probe browser nyata; 2 kandidat temuan dibuktikan sebagai false positive dengan metode presisi. Isu tersisa (P3, diungkap §5) tidak menghalangi rilis. **Release gate: LULUS.**
