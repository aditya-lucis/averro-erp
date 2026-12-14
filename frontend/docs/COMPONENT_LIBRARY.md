# Averro Frontend Core System — Component Reference

Kontrak komponen terpusat yang dipakai lintas 8 modul. Semua komponen dwibahasa (id/en via vue-i18n), mendukung dark mode, keyboard-accessible, dan type-safe.

## Daftar Isi
1. [Select System](#select-system)
2. [Form System](#form-system)
3. [Notification System](#notification-system)
4. [Error Handling](#error-handling)
5. [Data Table](#data-table)
6. [Feedback & Loading](#feedback--loading)
7. [Navigation & Overlay](#navigation--overlay)
8. [Workflow & Dokumen](#workflow--dokumen)
9. [Utilities & Composables](#utilities--composables)

---

## Select System

Kontrak bersama (`src/components/ui/select/core.ts`):

```ts
interface SelectOption { value: string; label: string; sub?: string; disabled?: boolean; group?: string }
type RemoteSearch = (ctx: { query: string; page: number; signal: AbortSignal }) => Promise<{ items: SelectOption[]; hasMore?: boolean }>
```

### `<SearchSelect>` — single select

| Prop | Tipe | Default | Keterangan |
| --- | --- | --- | --- |
| `modelValue` | `string \| null` | — | nilai terpilih |
| `options` | `SelectOption[]` | `[]` | opsi lokal |
| `remote` | `RemoteSearch` | — | aktifkan varian remote (debounced) |
| `debounceMs` | `number` | `350` | debounce pencarian remote |
| `creatable` | `boolean` | — | boleh membuat opsi baru dari query |
| `grouped` | `boolean` | — | render header seksi dari `option.group` |
| `loading` | `boolean` | — | state loading untuk sumber lokal |
| `label / required / disabled / error / clearable / placeholder` | | | standar |

**Events**: `update:modelValue(v)`, `create(label)`.
**Slots**: `option` ({ option, active, selected }).
**Keyboard**: panah/Home/End/Enter/Esc (Headless UI Combobox). Opsi `disabled` tampil redup & tak terpilih.

```vue
<SearchSelect v-model="form.counterpartyId"
  :options="source.data ?? []" clearable required
  label="Pelanggan" :error="errors.counterpartyId" />
```

### `<MultiSelect>` — multi select

Semua prop SearchSelect ditambah: `modelValue: string[]`, `max?: number` (batas + toast peringatan), `selectAll?: boolean`.
Chips dapat dihapus satu-satu; tombol "Pilih Semua/Bersihkan Semua"; penghitung `n dipilih`; pencarian di dalam dropdown; infinite scroll remote (`loadMore` otomatis saat hampir dasar).

```vue
<MultiSelect v-model="filter.warehouses" :options="whOpts" max={5} select-all label="Gudang" />
```

### Pola remote (dipakai form config-driven)

```ts
const remote: RemoteSearch = async ({ query, page, signal }) => {
  const res = await api.get<Paginated<Item>>(`inventory/items?q=${query}&page=${page}`, { signal })
  return { items: res.items.map((i) => ({ value: i.code, label: i.name, sub: i.category })), hasMore: res.page * res.perPage < res.total }
}
```

---

## Form System

### `<FormField>` — wrapper konsisten
Props: `label, required, help, error, disabled, hint`. Slot terima `{ id, describedBy, invalid }` untuk kaitkan kontrol ke label/aria.

### Kontrol

| Komponen | Model | Fitur khusus |
| --- | --- | --- |
| `<Input>` | `string` | type text/number/date/email/password/textarea/month, min/max/step |
| `<Textarea>` | `string` | rows, maxlength, readonly |
| `<MoneyInput>` | `number \| null` | prefix Rp, format ribuan-titik saat blur, parse "1.234.567" |
| `<NumberInput>` | `number \| null` | desimal `1.234,56`, `decimals` |
| `<PercentInput>` | `number \| null` | 0–100, penanda rentang invalid saat blur |
| `<MaskedInput>` | `string` | mask token `9`/`a`/`*` — mis. NPWP `99.999.999.9-999.999` |
| `<DatePicker>` | `'YYYY-MM-DD' \| null` | kalender popover, keyboard (panah/PgUp/PgDn), today/clear, min/max, hari ini diberi ring |
| `<DateRangePicker>` | `from`, `to` (prop terpisah) | kalender bersama, highlight rentang, auto-swap |
| `<TimePicker>` | `'HH:MM' \| null` | preset grid tiap `stepMinutes`, validasi format |
| `<Checkbox>` | `boolean` | role=checkbox, disabled/readonly |
| `<RadioGroup>` | `string \| number` | options + disabled per item, fieldset/legend |
| `<Switch>` | `boolean` | Headless UI, ukuran konsisten |
| `<FileUpload>` | `File[]` (v-model:files) | drag&drop, accept, `maxSize` per berkas (default 5 MB), daftar berkas + hapus, ukuran manusiawi |
| `<RichTextEditor>` | html string | Tiptap: bold/italic/strike/H2/H3/list/quote/undo/redo, disabled → readonly |

### `useFormGuard` — unsaved changes

```ts
const dirty = ref(false)
const { markClean } = useFormGuard({ dirty })
// setelah simpan sukses:
markClean() // redirect berikutnya tanpa prompt
```

Menangani: `beforeunload` (dialog browser), `onBeforeRouteLeave` (dialog `useConfirm` dwibahasa: Buang/Tetap Edit), disarm otomatis saat unmount.

---

## Notification System

### Store `useToastStore` / API programatik `notify`

```ts
notify.success('Draft tersimpan', 'JV-2026-0001')
notify.error(describeError(err, t).title, d.detail)      // normalisasi errors.ts
notify.push({ kind: 'warning', variant: 'snackbar', duration: 0, key: 'sync', action: { label: 'Buka', to: '/approvals' } })
notify.confirm({ title: 'Void dokumen?', danger: true })  // → Promise<{ok, reason?}>
```

- `duration: 0` = sticky. Dedup via `key` (dorongan ulang me-refresh, bukan menumpuk).
- Pause-on-hover; varian `snackbar` dirender band bawah-tengah.
- Notification center: Topbar bell + `/notifications` (dari API `notifications`).
- Konfirmasi destruktif selalu lewat `useConfirm` (reason required untuk reject/void).

### `<InlineAlert>` — alert dalam form/halaman
Props: `kind: 'success'|'warning'|'error'|'info'`, `title`, `detail`, `dismissible`.

---

## Error Handling

`src/utils/errors.ts`:

- `describeError(err, t?) → { title, detail, status, fieldErrors, correlationId, offline }` — **satu jalur semua UI**.
- `mapFieldErrors(err) → Record<field, message>` — untuk form 422.
- `isRetryable(err)` — hanya network/429/5xx.
- `withRetry(fn, maxAttempts)` — retry terbatas dengan backoff; **tidak pernah untuk POST/PATCH/PUT/DELETE**.

HTTP adapter (`src/api/http.ts`): `X-Request-ID` per request → `ApiError.correlationId`; GET auto-retry (3 upaya, network/5xx/429); 401 → refresh → logout; RFC7807 + FastAPI `detail:[{loc,msg}]` dipetakan ke fieldErrors.

Global: `app.config.errorHandler` (main.ts) → toast + correlation; `onErrorCaptured` fallback render (App.vue); `<ErrorBoundary>` per subtree; `useOnline` + `<OfflineState>`.

**Keamanan**: stack trace/SQL/token tidak pernah tampil ke pengguna — hanya correlation ID yang aman ditampilkan.

---

## Data Table

`<DataTable>` (`src/components/data/DataTable.vue`):

| Prop | Keterangan |
| --- | --- |
| `columns: ColumnDef[]` | label dwibahasa, type (money/qty/number/percent/date/datetime/period/status/pill/bool), align, sortable, hidden, width |
| `rows`, `rowKey`, `loading`, `error`, `dense` | data & state |
| `selectable` | checkbox + event `selection(ids)` + **bulk bar** (`slot bulk-actions`) |
| `sortKey`, `sortOrder` | sorting server-side → event `sort(key, order)` |
| `page`, `perPage`, `total` | pagination server-side (footer `Pagination`) |
| `viewKey` | **saved views** (nama → hidden kolom + lebar) persist di localStorage `averro.view.{viewKey}` |
| `virtual` | auto > 500 baris — windowing (padding-row spacer), sticky header |
| `stickyHeader` | default true |

Events: `sort, row-click, selection, update:page, update:perPage, retry`.
Slots: `actions` ({ row }), `bulk-actions` ({ selected }), `toolbar-left`.
Ekspor CSV: `exportCsv(filename, columns, rows)` (utils/export — titk-koma untuk Excel Indonesia, BOM UTF-8).
Resize kolom: tarik pegangan tepi kanan header (pointer events, lebar persist di saved view).

---

## Feedback & Loading

`<Spinner size label>`, `<Skeleton variant="line|card|table|form" count>`, `<PageLoading label>`, `<EmptyState hint>`, `<ErrorState title detail @retry>`, `<OfflineState @retry>` + `useOnline()`, `<InlineAlert>`.

---

## Navigation & Overlay

`<Modal size title description @close>`, `<Drawer side size title footer>`, `<Tabs tabs @change>`, `<Popover align>`, `<Tooltip text placement delay>`, `<DropdownMenu items @select>` (icon/danger/divider), `<ContextMenu items @select>` (klik kanan / Shift+F10), `<Breadcrumb items home>` (aria-current), `<Stepper steps current clickable @jump>`, `<Accordion items default-open>`, `CommandPalette` (Ctrl+K — `useHotkeys`).

`useHotkeys`:

```ts
const { register, unregister } = useHotkeys()
register({ 'mod+k': openPalette, 'shift+alt+d': () => dump() })
```

`mod` = Ctrl (Win/Linux) / Cmd (Mac); listener otomatis dilepas saat unmount.

---

## Workflow & Dokumen

| Komponen | Kontrak |
| --- | --- |
| `<StatusBadge status short>` | presentasi status kanonik (STATUS_BADGE_CLASS) |
| `<WorkflowStepper status steps?>` | siklus DRAFT→…→terminal + chip status non-standar |
| `<LifecycleTracker status>` | transisi berikutnya yang diizinkan (STATUS_TRANSITIONS) |
| `<ApprovalTimeline steps>` | jejak persetujuan |
| `<AuditTrail events>` | riwayat audit |
| `<ActivityFeed events dense>` | feed aktivitas (initial, timeAgo) |
| `<DocumentNumber number label>` | monospace + copy-to-clipboard + toast |
| `<FinancialAmount value tone accounting size bold suffix>` | IDR, negatif merah/accounting kurung |

---

## Utilities & Composables

| Util | Fungsi |
| --- | --- |
| `formatIDR`, `formatThousands`, `formatNumber`, `formatQty` | konvensi Indonesia (titik ribuan, koma desimal) |
| `formatDate` (`DD/MM/YYYY`), `formatDateTimeTz` (**WIB**), `formatTime`, `formatMonth`, `timeAgo` | tanggal Indonesia |
| `formatFileSize`, `parseIdNumber`, `isoDate` | pendukung form/upload |
| `copyToClipboard` / `copyWithToast` | clipboard + fallback + toast |
| `exportCsv` / `exportJson` / `buildCsv` / `csvCell` | ekspor |
| `printHtml` / `printWithToast` | cetak via iframe tersembunyi |
| `usePermission` | `can/canAll/canAny/computedCan` |
| `useTheme` | light/dark/system + persist |
| `useFormGuard` | unsaved changes |
| `useHotkeys` | pintasan terpusat |
| `useOnline` | status jaringan |
| `useResource`/`useDocList`/`useDocDetail`/`useDocAction`/`useDocCreate`/`useDocUpdate` | TanStack Query + toast error via `describeError` |
| `useOptionSource` | sumber opsi (accounts/customers/vendors/items/warehouses/employees/…) cache 2 menit |
