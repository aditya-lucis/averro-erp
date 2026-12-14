# Panduan Migrasi — ke Averro Frontend Core System

Panduan memindahkan pola lama/ad-hoc ke komponen inti terpusat. Berlaku untuk semua 8 modul + halaman bespoke.

## 1. Native `<select>` → `<Select>` / `<SearchSelect>` / `<MultiSelect>`

```ts
// ❌ sebelum
const v = ref('')
<select v-model="v"><option …></select>

// ✅ sesudah — <option> < 12 & tanpa pencarian
<Select v-model="v" :options="opts" label="Jenis" />

// ✅ banyak opsi / perlu cari / sumber master data
<SearchSelect v-model="v" :options="opts" clearable label="Akun" :error="errors.account" />

// ✅ multi nilai
<MultiSelect v-model="ids" :options="opts" select-all label="Gudang" />
```

Aturan: gunakan `useOptionSource('accounts'|'customers'|'vendors'|'items'|'warehouses'|'employees'|'departments'|'companies'|'periods'|'taxCodes')` untuk sumber master — sudah cache TanStack Query 2 menit.

## 2. `window.confirm` / `window.alert` → `useConfirm` / `notify`

```ts
// ❌ sebelum
if (!window.confirm('Tinggalkan halaman?')) return

// ✏️ konfirmasi destruktif (irreversible, financial)
const { ask } = useConfirm()
const res = await ask({ title: 'Void dokumen?', danger: true, reason: true, reasonRequired: true })
if (!res.ok) return

// ✏️ programatik dari luar komponen (http adapter, global handler)
notify.error(title, detail, { key: 'load-x' })
```

Unsaved changes form → **jangan** tulis guard manual; pakai `useFormGuard({ dirty })`.

## 3. Toast manual / inline → store toast / notify

Semua notifikasi lewat `useToastStore()` atau `notify.*` — dedup key, sticky (`duration: 0`), varian snackbar, action link. Jangan buat sistem toast kedua per modul.

## 4. Validasi form manual → skema + `mapFieldErrors`

```ts
// ✏️ error 422 dari backend dipetakan otomatis ke field
try { await create.mutateAsync(body) }
catch (e) { Object.assign(errors, mapFieldErrors(e)) }   // tampil di :error tiap kontrol
```

Gunakan kontrol inti (`DatePicker`, `MoneyInput`, `PercentInput`, `FileUpload`, `RichTextEditor`…) — jangan buat input uang/date picker kedua. Kontrak model: tanggal `'YYYY-MM-DD'`, uang `number|null` (IDR), persen `number` 0–100.

## 5. Tabel hand-rolled → `<DataTable>`

- Definisikan `ColumnDef[]` (label dwibahasa `{id,en}`, `type`, `sortable`…).
- Sorting/pagination server-side via event `sort`/`update:page` (pattern lihat `DocumentListPage`).
- Aksi baris → slot `actions`; aksi massal → slot `bulk-actions`.
- Beri `viewKey` (mis. docKey) agar pengguna dapat **saved views** + resize kolom persist.
- > 500 baris otomatis virtual — jangan paginasi manual untuk daftar besar.
- Ekspor → `exportCsv(filename, columns, rows)` — jangan salin logika Blob/a.click.

## 6. Breadcrumb inline → `<Breadcrumb :items>`

Buat `Crumb[]` dari `route.matched` (pattern Topbar) — jangan markup nav chevron manual.

## 7. Keyboard shortcut manual → `useHotkeys`

```ts
// ❌ onMounted addEventListener 'keydown' + removeEventListener
// ✅
const { register } = useHotkeys()
register({ 'mod+k': toggle })   // cleanup otomatis saat unmount
```

## 8. Error handling inline → `describeError`

```ts
// ❌ toast.error(err.title, err.detail)
// ✅
const d = describeError(err, t)
toast.error(d.title, d.detail)
// atau langsung di useDocAction/useDocCreate/useDocUpdate (sudah terintegrasi)
```

Jangan tampilkan `err.message` JS mentah ke pengguna. Field-level: `mapFieldErrors`.

## 9. Format angka/tanggal manual → `utils/format`

`formatIDR` (uRp tanpa desimal), `formatNumber` (1.234,56), `formatDate` (DD/MM/YYYY), **`formatDateTimeTz`** untuk timestamp (WIB), `formatFileSize`. Jangan `toLocaleString('id')` tercecer.

## 10. Status lifecycle manual → konstanta kanonik

Label status → `STATUS_LABELS`; badge → `<StatusBadge>`; transisi diizinkan → `STATUS_TRANSITIONS` / `<LifecycleTracker>`; alur approval → `<ApprovalTimeline>`/`<WorkflowStepper>`. Jangan hard-code label/kelas status per modul.

## Checklist sebelum menambah komponen baru

1. Sudah ada di `components/ui`/`domain`? → pakai.
2. Beda hanya data → buat konfigurasi, bukan komponen baru.
3. Butuh varian baru → perluas komponen inti (props/slot), jangan duplikat.
4. Tambah i18n `id`+`en` untuk label baru.
5. Tulis unit test untuk logika baru (pattern `tests/unit/*.spec.ts`).
