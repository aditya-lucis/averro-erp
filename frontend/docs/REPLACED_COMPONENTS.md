# Komponen & Pola yang Dikonsolidasi

Audit sebelum integrasi menemukan pola duplikat/ad-hoc berikut; semuanya kini diganti oleh komponen inti terpusat (tanpa menghapus fungsionalitas yang bekerja).

## Diganti / dikonsolidasi

| # | Pola lama | Lokasi | Pengganti (core system) | Status |
| --- | --- | --- | --- | --- |
| 1 | `window.confirm` untuk unsaved-changes | `DocumentFormPage.vue` | `useFormGuard` (dialog `useConfirm` + beforeunload) | ✅ terintegrasi + test |
| 2 | Guard beforeunload manual (listener inline) | `DocumentFormPage.vue` (onMounted/onBeforeUnmount) | bagian dari `useFormGuard` | ✅ |
| 3 | Logika ekspor CSV inline (Blob + a.click + BOM) | `DocumentListPage.vue` | `utils/export.exportCsv` | ✅ |
| 4 | `statusTotal()` dead code + formatIDR import sisa | `DocumentListPage.vue` | dihapus (tidak dipakai template) | ✅ dihapus |
| 5 | `buildFieldSchema()` dead code (validasi zod tak terpakai) | `DocumentFormPage.vue` | `zodSchemaFor` (dipakai test/consumable) + validasi field terpusat | ✅ |
| 6 | Breadcrumb inline (nav + chevron manual) | `Topbar.vue` | `components/ui/Breadcrumb.vue` | ✅ |
| 7 | Keydown Ctrl+K manual + cleanup manual | `CommandPalette.vue` | `useHotkeys` (cleanup otomatis) | ✅ |
| 8 | Locale-hack `$t('app.notAuthorizedTitle') === 'Akses Ditolak'` | `ConfirmHost.vue` | kunci i18n `confirm.danger` yang benar | ✅ diperbaiki |
| 9 | Toast onError mentah `err.title/err.detail` | `useResource` (useDocAction/Create/Update) | `describeError` terpusat | ✅ |
| 10 | `cellNumeric()` dead code (selalu null) | `DataTable.vue` | dihapus | ✅ |
| 11 | Listener `averro:session-expired` tanpa cleanup | `App.vue` | onMounted/onBeforeUnmount + fallback render error | ✅ diperbaiki |
| 12 | Pointer listener 3D tanpa detach saat dispose | `Warehouse3d.vue` | detach eksplisit (boundMove/Leave/Click) | ✅ diperbaiki |
| 13 | Filter clear hack `router.replace(...) \|\| (...)` + tanpa reset page | `DocumentListPage.vue` | `clearFilters()` yang reset semua + page | ✅ diperbaiki |
| 14 | Input tanggal native dua kolom (from/to) | `DocumentListPage.vue` | `DateRangePicker` | ✅ |
| 15 | Tabel bulk-approve di baris filter | `DocumentListPage.vue` | slot `bulk-actions` DataTable (bulk bar) | ✅ |

## Dibangun baru (belum ada sebelumnya) — dipakai lintas modul

| Sistem | Komponen/fungsi baru |
| --- | --- |
| Select | `MultiSelect`, remote/debounced/infinite-scroll + creatable + grouped + disabled options pada `SearchSelect`, kontrak `SelectOption/RemoteSearch` (`select/core.ts`) |
| Form | `FormField`, `Checkbox`, `RadioGroup`, `Switch`, `Textarea`, `NumberInput`, `PercentInput`, `MaskedInput`, `DatePicker`, `DateRangePicker`, `TimePicker`, `FileUpload`, `RichTextEditor` (Tiptap), `useFormGuard` |
| Notifikasi | dedup key, sticky, pause-on-hover, varian snackbar, action link, `notify` service, `InlineAlert` |
| Error | `describeError`, `mapFieldErrors`, `isRetryable`, `withRetry`, correlation `X-Request-ID`, global errorHandler, `ErrorBoundary`, `OfflineState`+`useOnline` |
| Tabel | resize kolom, saved views (persist), bulk bar, virtual scrolling, sticky header, colgroup width |
| Overlay | `Drawer`, `Tooltip`, `Popover`, `DropdownMenu`, `ContextMenu`, `Breadcrumb`, `Stepper`, `Accordion` |
| Workflow | `WorkflowStepper`, `LifecycleTracker`, `DocumentNumber`, `FinancialAmount`, `ActivityFeed` |
| Util | `formatDateTimeTz` (WIB), `formatFileSize`, `formatTime`, clipboard, export, print, `useHotkeys`, `usePermission`, `useTheme` |

## Pembersihan pass-2 (audit final)

| # | Temuan | Perbaikan |
| --- | --- | --- |
| 16 | 51 unused-vars lintas 28 file (dead code `zodSchemaFor`, `localFilter`, ~44 import/var; termasuk 1 error duplikat key yang muncul saat refactor) | pembersihan menyeluruh → **eslint 0 error, 0 unused-vars** |
| 17 | Overflow mobile KPI + overflow desktop topbar (semua halaman) | `KpiCard` responsif (truncate/wrap/title) + `Breadcrumb`/`Topbar` min-w-0 & lebar adaptif |
| 18–20 | FileUpload (pesan tipe vs ukuran, sinkronisasi v-model, Space key) & DatePicker (klik label membuka kalender) | diperbaiki + 2 unit test regresi baru |

## Tidak diganti (sudah benar / disengaja)

- `Select.vue` native — dipertahankan untuk < 12 opsi tanpa pencarian (a11y native terbaik); dipakai bersama SearchSelect sesuai kebutuhan.
- `Modal.vue` (Headless UI Dialog) — basis yang benar; Drawer dibuat untuk kebutuhan side-panel, bukan menggantikan Modal.
- Chart components, Topbar/Sidebar, halaman generik `DocumentListPage/DetailPage/FormPage` — arsitektur config-driven tetap; hanya di-upgrade dari dalam.
