# AVERRO ERP SUITE — TEST REPORT

## Addendum v1.1.0 — siklus Personalization/Adaptive UI (2026-12-14)

Gate dijalankan ulang penuh setelah fitur Task D (tema dinamis, layout navigasi, panel kanan, dasbor personal, halaman pengaturan 11 kategori) dan perbaikan bug yang menyertainya:

| Perintah | Hasil |
| --- | --- |
| `npm run typecheck` (vue-tsc strict) | ✅ 0 error |
| `npm run lint` (eslint src) | ✅ 0 error (1 error `prefer-const` di `personalization/adapter.ts` ditemukan & diperbaiki) |
| `npm run test:unit` (vitest) | ✅ **185/185 pass** (11 file; +54 baru di `tests/unit/personalization.spec.ts`) |
| `npm run build` (tsc + vite) | ✅ 8,2 s |
| `node scripts/settings-smoke.mjs` (Playwright + preview build) | ✅ login → `/settings/appearance`, 11 seksi ter-render, dark theme + dirty bar aktif, tema kustom via palet, simpan → `averro.prefs.u.USR-002` di localStorage, 0 page error |
| Audit visual (pixel-variance + VLM atas screenshot) | ✅ desktop 1440 PASS · dark theme PASS · builder warna PASS · mobile 390 PASS setelah perbaikan sticky chips bar |

Cakupan 54 tes baru: ilmu warna (parse/kontras/ramp/guard WCAG/`customThemeVars`), normalisasi & prioritas schema (payload korup, clamp, filter widget, referensi view), migrasi payload + adopsi kunci lama, adapter localStorage, siklus hidup store (load/patch/dirty/save/discard/resetAll, penerapan ke `document`, persistensi lintas sesi, org defaults). Dua bug produksi ditemukan lewat tes ini (`mix()` color science, `structuredClone` pada proxy Pinia) — keduanya diperbaiki sebelum rilis (rincian di `AVERRO_RELEASE_NOTES.md` v1.1.0).

---

**Tanggal:** 2026-12-13 (pass-1 + pass-2 final) · **Proyek:** `averro-frontend` (Vue 3 + TS + Vite) · **Lingkungan:** Linux sandbox, Node v24.23.3, npm 11.21.3, Chromium (Playwright)

## 1. Perintah yang dijalankan (dari `package.json` — tidak ada perintah yang diarankan)

| # | Perintah | Fungsi | Hasil |
| --- | --- | --- | --- |
| 1 | `npx vue-tsc --noEmit -p tsconfig.json` | TypeScript strict | ✅ 0 error |
| 2 | `npx eslint src` | Lint | ✅ 0 error (5.429 warning kosmetik, lihat §4) |
| 3 | `npx vitest run` | Unit + komponen (jsdom) | ✅ **131/131 pass** (10 file; 131 = 129 + 2 regresi FileUpload pass-2) |
| 4 | `npx playwright test` | E2E (chromium headless, dev server Vite) | ✅ **22/22 pass** (dijalankan ulang setelah semua perbaikan pass-2) |
| 4b | `node scripts/ui-audit-programmatic.mjs` | Audit UI/UX programatik (blank-page, overflow, clipping, console, dialog fit, a11y) 3 viewport × 7 halaman | ✅ 0 temuan nyata setelah fix F-16/F-17; 2 heuristik terbukti false-positive |
| 4c | `node scripts/multi-viewport-overflow.mjs` | Probe overflow 1280/1366/1440/1536 × 7 halaman | ✅ semua ok (pasca F-17) |
| 4d | `node scripts/perf-audit*.mjs` | Audit request duplikat & bundle | ✅ tanpa duplikat; chunk lazy terverifikasi |
| 5 | `npm run build` | typecheck + vite build produksi | ✅ 8,9 s, semua chunk |

## 2. Suite unit (Vitest + @vue/test-utils)

| File | Test | Cakupan |
| --- | --- | --- |
| `format.spec.ts` | 19 | IDR/ribuan/parse/tanggal/periode (pra-ada, tetap hijau) |
| `statuses-permissions.spec.ts` | 14 | kosakata status + katalog RBAC (pra-ada) |
| `mock-flow.spec.ts` | 15 | alur procure-to-pay/order-to-cash/409/403/404/NLQ via adapter mock (pra-ada) |
| `select-system.spec.ts` | 10 | filter lokal, grouping, SearchSelect render+open, MultiSelect chips/hapus/max |
| `notify.spec.ts` | 9 | kinds, auto-dismiss (fake timer), sticky, dedup key, pause/resume, snackbar, dismissAll, confirm resolve |
| `errors.spec.ts` | 22 | peta status 400–504, describeError+correlation, fieldErrors, mask JS error, isRetryable, withRetry (2 kasus) |
| `format-export.spec.ts` | 10 | file size, time, **WIB tz**, buildCsv/escape, exportCsv jsdom, clipboard fallback |
| `datatable.spec.ts` | 13 | header dwibahasa, hidden kolom, sort event, seleksi/bulk-bar, skeleton/empty/error+retry, **virtual 1000 baris**, saved views persist |
| `form-system.spec.ts` | 16 | Checkbox, Switch, PercentInput clamp, MaskedInput NPWP, DatePicker kontrak, DateRangePicker, FileUpload maxSize, RichTextEditor toolbar, useFormGuard dirty, FinancialAmount accounting, WorkflowStepper, LifecycleTracker |
| `hotkeys-permissions.spec.ts` | 11 | useHotkeys match mod/shift+alt, cleanup unmount, usePermission can/canAll/canAny/wildcard `**`/`*` |

**Total: 129 pass / 0 fail / 0 skip.** Skipped: tidak ada.

## 3. Suite E2E (Playwright, chromium)

| File | Test | Skenario |
| --- | --- | --- |
| `auth.spec.ts` | 5 | redirect proteksi, kredensial salah + inline error, prefill akun demo, login CFO → dashboard, teardown sesi |
| `finance-flow.spec.ts` | 5 | KPI dashboard (kas/AR/AP), daftar JV, detail + workflow + audit, tree CoA, trial balance + total |
| `inventory-flow.spec.ts` | 5 | KPI nilai stok/low-stock, master gudang + detail, pencarian item, **3D WebGL canvas mount**, stock ledger |
| `nlq.spec.ts` | 4 | NLQ piutang → tabel+chart, chip pertanyaan, history sesi, guard ESS 403 |
| `permissions.spec.ts` | 3 | ESS diblokir `/admin/users`, diblokir `/finance/journals`, tetap bisa `/profile` |

**Total: 22 pass / 0 fail / 0 skip** (durasi 25,4 s; webServer `npm run dev`, `reuseExistingServer`).

## 4. Build produksi

`vue-tsc` → `vite build`: ✅ sukses. Chunk utama (gzip): `index` 123,77 kB · `chartjs` 102,66 kB · `three-3d` 121,30 kB (lazy terpisah) · `tiptap` 92,30 kB (lazy terpisah) · `DocumentFormPage` 27,11 kB · `DataTable` 6,09 kB. Route-level splitting terverifikasi (62+ chunk halaman).

## 5. Batasan yang diketahui (diungkap, tidak disembunyikan)

1. **Mode `http` tidak teruji end-to-end** — backend FastAPI tidak berjalan di sandbox; adapter diverifikasi lewat unit normalisasi error + 15 test alur mock adapter (kontrak sama RFC7807/Idempotency).
2. **Proyek e2e `mobile` dinonaktifkan** (terkomentar di config) — validasi responsif dilakukan lewat breakpoint Tailwind di komponen, bukan perangkat e2e.
3. **eslint 5.386 warning kosmetik** (0 error, 0 unused-vars setelah pembersihan pass-2) (0 error) — gaya lama; perbaikan massal `--fix` ditunda demi diff minimal (P3 di QA report).
4. `dist/` tidak disertakan dalam ZIP rilis (sumber + lockfile memungkinkan rebuild — diverifikasi di §6 laporan rilis).

## 6. Reproducibility & audit dependensi

- `npm audit fix` (non-breaking) diterapkan setelah suite utama: **zod 3.24.1 → 3.25.76** dalam rentang semver; **seluruh gate dijalankan ulang dan tetap hijau**: vue-tsc PASS · vitest 129/129 · Playwright 22/22 · build PASS. (Detail advisori tersisa: `AVERRO_SECURITY_AUDIT.md` §2 — mayoritas devDependencies.)
- `package-lock.json` disertakan; instalasi dari lockfile diverifikasi dengan `npm ci` pada salinan hasil ekstraksi ZIP (lihat AVERRO_RELEASE_NOTES §4): ✅ sukses, dan `npm run build` pada salinan tersebut ✅ sukses.
