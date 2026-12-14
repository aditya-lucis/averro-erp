# Arsitektur Frontend Averro ERP — Core System + Modul

```
┌──────────────────────────────────────────────────────────────────────┐
│ main.ts — Pinia, Router, i18n, TanStack Query, global errorHandler     │
│ App.vue — fallback render error, ToastHost, ConfirmHost               │
├──────────────────────────────────────────────────────────────────────┤
│ AVERRO FRONTEND CORE SYSTEM (terpusat, dipakai semua modul)          │
│                                                                      │
│  Select      ui/select/core.ts + SearchSelect + MultiSelect          │
│  Form        FormField + 15 kontrol + useFormGuard                   │
│  Notifikasi  stores/toast + services/notify + InlineAlert + center   │
│  Error       utils/errors + http (X-Request-ID, retry GET) + UI     │
│  Tabel       data/DataTable (resize, saved views, bulk, virtual)     │
│  Overlay     Modal, Drawer, Tooltip, Popover, Dropdown, ContextMenu │
│  Workflow    StatusBadge, WorkflowStepper, LifecycleTracker, …       │
│  Util        format (IDR/WIB), clipboard, export, print, hotkeys     │
├──────────────────────────────────────────────────────────────────────┤
│ LAPISAN API  api/index (mock ⇄ http) · RFC7807 ApiError · Idempotency │
├──────────────────────────────────────────────────────────────────────┤
│ MODUL REGISTRY (modules/registry.ts)                                │
│  DocTypeDef × N → routes (lazy) + nav + 3 halaman generik            │
│  finance │ procurement │ inventory │ sales │ production │ hcm       │
│  project │ bi         + Wisdom Engine AI + Administrasi              │
└──────────────────────────────────────────────────────────────────────┘
```

## Prinsip arsitektur

1. **Config-driven**: satu `DocTypeDef` per jenis dokumen → route, nav, list/detail/form generik. Menambah dokumen baru = menambah konfigurasi, bukan menyalin halaman.
2. **Satu sistem inti**: komponen UI/composable/utility hanya ada satu implementasi di `components/ui|data|domain|feedback`, `composables/`, `utils/`, `services/`. Modul tidak boleh punya implementasi paralel (lihat `docs/REPLACED_COMPONENTS.md`).
3. **Server state via TanStack Query**: `useResource/useDocList/useOptionSource` — cache, invalidation, loading/error state seragam; mutasi memicu toast via `describeError`.
4. **UX izin ≠ keamanan**: route guard + `usePermission` hanya affordance; backend FastAPI batas keamanan.
5. **Lokalisasi Indonesia**: IDR 0-desimal, ribuan-titik, `DD/MM/YYYY`, datetime WIB, PPN/PPh istilah lokal, i18n id/en.
6. **Keamanan tampilan**: stack/SQL/token tidak pernah tampil; hanya correlation ID aman.
7. **Performa**: lazy route-level, manual chunk (chartjs/tiptap/three), virtual table > 500 baris, remote select debounced + infinite scroll, bundle di-audit.

## Alur data dokumen (contoh: Purchase Order)

```
config.ts (DocTypeDef) ──► registry ──► /procurement/po  (list)
      │                                      │ row-click
      │                                      ▼
      │                        DocumentDetailPage + WorkflowStepper
      │                        + ApprovalTimeline + AuditTrail
      └─ form: {fields, lines} ──► /procurement/po/new
                                    DocumentFormPage + DatePicker/MoneyInput
                                    + SearchSelect(optionSource 'vendors')
                                    + useFormGuard + zod
              submit ──► useDocCreate ──► mock|http adapter ──► toast + invalidasi cache
```

## Keputusan penting (ringkas)

- **Tailwind 4 CSS-first** (`styles/app.css` `@theme`) — tanpa tailwind.config.js; dark mode class-based.
- **Mock adapter terpisah** dari http adapter (`VITE_API_MODE`); mock tidak menyamar sebagai backend.
- **Retry GET-only**: POST/PATCH/PUT/DELETE tidak pernah auto-retry (integritas transaksi keuangan); POST membawa `Idempotency-Key`.
- **3D hanya gudang** — Three.js dimuat lazy chunk terpisah; listener dipasang/dilepas eksplisit.
- **Zod di form generik** untuk kontrak skema; validasi UX manual tetap ada untuk pesan dwibahasa.
- **Test strategy**: unit+komponen Vitest (129 test) untuk core system & domain; Playwright e2e untuk alur auth/finance/inventory/permission/NLQ (butuh browser terinstal).
