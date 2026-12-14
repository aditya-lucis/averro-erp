# Averro ERP Suite — Frontend

> **Where Wisdom Drives Business.** Frontend Vue 3 untuk Averro ERP Suite — ERP kelas enterprise untuk pasar Indonesia (Finance, Procurement, Inventory, Sales & CRM, Production, Human Capital, Project, Business Intelligence + Wisdom Engine AI).

## Stack (tetap, disetujui)

| Layer | Teknologi |
| --- | --- |
| Framework | Vue 3.5 (Composition API, `<script setup>`) |
| Bahasa | TypeScript 5.7 (strict) |
| Styling | Tailwind CSS 4 (CSS-first `@theme`, tanpa config JS) |
| State | Pinia (auth/app/toast) + TanStack Query for Vue (server state) |
| Routing | Vue Router 4 (lazy per-route, guard RBAC) |
| Form | Zod (validasi skema) + kontrol form Averro sendiri |
| Rich text | Tiptap 2 |
| 3D | Three.js (hanya Gudang 3D — dimuat lazy) |
| Charts | Chart.js + vue-chartjs |
| UI primitives | Headless UI (`@headlessui/vue`) |
| Ikon | lucide-vue-next |
| i18n | vue-i18n (id default / en) |
| Test | Vitest + Vue Test Utils (unit), Playwright (e2e) |
| Build | Vite 6 |

## Averro Frontend Core System

Seluruh modul membangun di atas **sistem inti terpusat** (tidak ada implementasi per-modul):

- **Select System** — `SearchSelect` (single: search, clear, keyboard, grouped, remote, creatable) & `MultiSelect` (chips, select-all/clear-all, maksimum, remote) di atas satu kontrak `SelectOption` (`src/components/ui/select/core.ts`).
- **Form System** — `FormField`, `Input`, `Textarea`, `NumberInput`, `MoneyInput` (IDR), `PercentInput`, `MaskedInput`, `DatePicker`, `DateRangePicker`, `TimePicker`, `Checkbox`, `RadioGroup`, `Switch`, `FileUpload`, `RichTextEditor` (Tiptap) + `useFormGuard` (unsaved-changes: route-leave + beforeunload).
- **Notification System** — store toast global (dedup by key, sticky `duration: 0`, pause-on-hover, varian toast/snackbar, action), `InlineAlert`, notification center (Topbar + `/notifications`), `useConfirm` untuk konfirmasi destruktif, dan API programatik `notify` (`src/services/notify.ts`).
- **Error Handling** — normalisasi terpusat `describeError` (`src/utils/errors.ts`): pesan manusiawi per status HTTP (400–504), field errors 422 untuk form, correlation ID `X-Request-ID`, retry terbatas HANYA untuk GET idempotent, handler global `app.config.errorHandler` + fallback render (`App.vue`) + `ErrorBoundary`.
- **Data Table** — `DataTable` dengan sorting server-side, visibility & resizing kolom, saved views (localStorage per `viewKey`), seleksi + bulk bar, ekspor CSV util, skeleton loading, empty/error/retry, sticky header, **virtual scrolling otomatis > 500 baris**.
- **Feedback & Overlay** — `Spinner`, `Skeleton`, `PageLoading`, `OfflineState` (+ `useOnline`), `Modal`, `Drawer`, `Tooltip`, `Popover`, `DropdownMenu`, `ContextMenu`, `Breadcrumb`, `Stepper`, `Accordion`, `Tabs`, `CommandPalette` (Ctrl+K via `useHotkeys`).
- **Workflow/Dokumen** — `StatusBadge`, `WorkflowStepper`, `LifecycleTracker` (STATUS_TRANSITIONS kanonik), `ApprovalTimeline`, `AuditTrail`, `ActivityFeed`, `DocumentNumber` (copy), `FinancialAmount` (IDR + accounting negatif).
- **Utilities** — `format.ts` (IDR, ribuan-titik, tanggal DD/MM/YYYY, **WIB/Asia-Jakarta** `formatDateTimeTz`, file size), `clipboard.ts`, `export.ts` (CSV titk-koma untuk Excel Indonesia), `print.ts`, `useHotkeys`, `usePermission`, `useTheme`.

## Adaptive UI & Personalization (v1.1.0)

- **Dynamic Theme Engine** — preset Terang/Gelap/System/Midnight/Ocean/Forest/Graphite/Sandstone/Tidal + **tema kustom 11 warna** (ramp 50–950 otomatis, guard kontras WCAG AA, palet saran, ekspor/impor JSON). Design token semantik via CSS variables — komponen tanpa warna hardcode.
- **4 layout navigasi** (sidebar / navigasi atas / atas+sidebar kedua / hybrid rail) + kustomisasi menu (urutkan, sematkan favorit, sembunyikan, grup pribadi) — murni visual, tidak melewati otorisasi.
- **Panel konteks kanan** (7 widget, lebar & urutan), **dashboard personal** (15 widget berbasis izin, grid resize, multi-view, drag & drop).
- **Halaman pengaturan terpusat** `/settings/appearance` — 11 kategori, pratinjau langsung + Simpan/Buang.
- **Persistensi** — prioritas pengguna > organisasi > aplikasi; payload korup didegradasi per-field, tidak pernah merusak startup. Detail: [docs/PERSONALIZATION.md](docs/PERSONALIZATION.md).

Lihat [docs/COMPONENT_LIBRARY.md](docs/COMPONENT_LIBRARY.md) untuk referensi props/event/slot + contoh, [docs/MIGRATION_GUIDE.md](docs/MIGRATION_GUIDE.md) untuk migrasi pola lama, dan [docs/REPLACED_COMPONENTS.md](docs/REPLACED_COMPONENTS.md) untuk daftar konsolidasi.

## Arsitektur modul (config-driven)

8 modul didaftarkan di `src/modules/registry.ts` (`finance`, `procurement`, `inventory`, `sales`, `production`, `hcm`, `project`, `bi`). Setiap `DocTypeDef` (kolom, filter, skema form, aksi workflow, seed) **menghasilkan** route list/detail/new/edit + navigasi + halaman generik:

```
DocTypeDef ──► registry.ts ──► router (4 routes per dokumen, lazy)
                          ├──► Sidebar nav (permission-filtered)
                          ├──► DocumentListPage  (tabel + filter + bulk + CSV + saved views)
                          ├──► DocumentDetailPage (header + sections + approval + audit + actions)
                          └──► DocumentFormPage  (schema-driven form + line items + totals + zod)
```

Halaman bespoke (dashboard modul, matching 3-arah, gudang 3D, payroll, WBS, NLQ BI, admin) tinggal mengonsumsi komponen inti yang sama. Detail: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Mode API (mock vs http)

`VITE_API_MODE` (default `mock`) memilih adapter: **mock in-browser** (data demo berlabel jelas, tanpa persistensi) atau **http** ke FastAPI backend (`/v1`, Bearer JWT, Idempotency-Key, RFC 7807). Tidak ada logika bisnis pajak di frontend — total resmi ditetapkan Tax Engine backend.

## Menjalankan

```bash
npm install
npm run dev          # http://localhost:3000
npm run typecheck     # vue-tsc strict
npm run lint          # eslint src
npm run test:unit     # vitest (unit + komponen)
npm run test:e2e     # playwright (butuh browser terinstal)
npm run build        # typecheck + vite build → dist/
```

Akun demo (mode mock): lihat layar login — kata sandi `averro123`.

## Struktur

```
src/
├── api/            # http adapter (retry+correlation), mock adapter, types RFC7807
├── modules/        # 8 modul ERP: config.ts (DocTypeDef[]) + index.ts + pages/
├── components/
│   ├── ui/         # sistem inti (form, overlay, feedback) + select/
│   ├── data/       # DataTable
│   ├── domain/     # workflow/dokumen (list/detail/form generik + badge)
│   ├── charts/ layout/
├── composables/    # useResource, useOptionSource, useConfirm, useFormGuard, useHotkeys, usePermission, useTheme, useOnline
├── services/       # notify (API programatik notifikasi+confirm)
├── stores/         # auth, app (tema), toast (notifikasi)
├── constants/      # permissions (katalog RBAC), statuses (lifecycle), navigation
├── utils/          # format, errors, clipboard, export, print, debounce
├── i18n/           # id/en
└── views/ ai/ admin/
tests/unit/         # vitest (10 file, 129 test)
tests/e2e/          # playwright (auth, finance-flow, inventory-flow, permissions, nlq)
```

## Catatan penting

- Pemeriksaan izin di frontend adalah **affordance UX** — backend FastAPI tetap batas keamanan.
- Data mock berlabel "DATA DEMO (MOCK)" di seluruh halaman.
- Semua uang ditampilkan IDR (`Rp 1.234.567`, tanpa desimal); tanggal `DD/MM/YYYY`; datetime WIB (`Asia/Jakarta`).
