# COMPONENT REGISTRY — Averro ERP Frontend

**Scope:** Every reusable component, composable, service, and utility in the approved
frontend (`frontend/src/`), inventoried by direct source inspection (package v1.0.0,
2026-12-14). **Purpose:** prevent future agents from recreating existing functionality.
Reuse is mandatory (AGENTS.md §5).

**Status legend (required classification):**
- **S1** — Fully implemented and verified (unit/e2e evidence)
- **S2** — Implemented, requires backend integration (works against the mock adapter; `VITE_API_MODE=http` contract ready)
- **S3** — Partially implemented (known gaps, see notes)
- **S4** — Planned, not implemented

**Test status legend:** `✔ spec` = covered by a unit spec file (mounted or contract);
`e2e` = exercised by a Playwright journey; `—` = no automated coverage yet.

---

## A. Core UI Components — `src/components/ui/`

### A.1 Inputs & Form Controls

| Component | Purpose | Key props | Events | Slots | Status | Tests |
|---|---|---|---|---|---|---|
| `Button.vue` | Standard action button, 7 variants × 3 sizes, loading state | `variant` (primary/secondary/outline/ghost/danger/gold/subtle), `size` (sm/md/lg), `loading`, `block`, `disabled`, `type` | native click | default | S1 | — (used everywhere) |
| `Input.vue` | Text/number/date/email/password/month/textarea input | `modelValue`, `type` (7), `label`, `required`, `disabled`, `error`, `help`, `min/max/step`, `name`, `autocomplete`, `ariaLabel` | `update:modelValue`, `blur` | — | S1 | e2e (login/forms) |
| `Textarea.vue` | Multiline text | `modelValue`, `label`, `rows` (3), `maxlength`, standard set | `update:modelValue`, `blur` | — | S1 | — |
| `MoneyInput.vue` | **IDR currency input** (Rp prefix, thousands separators, numeric inputmode) | `modelValue: number\|null`, `label`, `placeholder` ('0') | `update:modelValue` | — | S1 | via DocumentFormPage e2e |
| `NumberInput.vue` | Numeric input, id-ID formatting on blur (`1.234,56`) | `modelValue`, `decimals` (2), `min/max/step`* | `update:modelValue` | — | S3* (*min/max/step declared but not bound — do not rely on them yet) | — |
| `PercentInput.vue` | 0–100% with blur validation (localized range error) | `modelValue`, `decimals` (2) | `update:modelValue` | — | S1 | ✔ form-system |
| `MaskedInput.vue` | Fixed-pattern mask (NPWP `99.999.999.9-999.999`); model = masked string | `modelValue`, `mask` (tokens `9 a *`) | `update:modelValue` | — | S1 | ✔ form-system |
| `DatePicker.vue` | Calendar popover, model `YYYY-MM-DD`, keyboard nav (arrows/PageUp/Down), min/max, DD/MM/YYYY display | `modelValue`, `min`, `max`, standard set | `update:modelValue` | — | S1 | ✔ form-system |
| `DateRangePicker.vue` | from/to pair in one popover (implicit swap logic) | `from`, `to` | `update:from`, `update:to` | — | S1 | ✔ form-system |
| `TimePicker.vue` | HH:MM 24h, preset grid + validated free entry | `modelValue`, `stepMinutes` (30) | `update:modelValue` | — | S1 | — |
| `Checkbox.vue` | Boolean control, `role="checkbox"`, label/help/error wiring | `modelValue`, `label`, `help`, `error`, `readonly` | `update:modelValue` | — | S1 | ✔ form-system |
| `RadioGroup.vue` | Accessible single choice (fieldset/legend, `role="radio"`) | `modelValue`, `options[]`, `name` | `update:modelValue` | — | S1 | — |
| `Switch.vue` | Boolean toggle (Headless UI) | `modelValue`, `label`, `srLabel` | `update:modelValue` | — | S1 | ✔ form-system |
| `FileUpload.vue` | Drag&drop + browse, type/size validation (5 MB default), per-file removal, fully controlled | `files: File[]`, `accept`, `multiple`, `maxSize` | `update:files`, | — | S1 | ✔ form-system (3) |
| `RichTextEditor.vue` | Tiptap WYSIWYG, HTML model, 10-button toolbar with a11y states | `modelValue` (html), standard set | `update:modelValue` | — | S1 | ✔ form-system |
| `FormField.vue` | Label/required/help/error wrapper wiring a11y ids for slotted controls | `label`, `required`, `help`, `error`, `hint` | — | default (scoped `{id, describedBy, invalid}`) | S1 | — |
| `Select.vue` | **Lightweight native select** (NOT part of the Select System; use for ≤ ~12 fixed options) | `modelValue`, `options {value,label}[]`, `placeholder` | `update:modelValue` | default (extra `<option>`s) | S1 | via DocumentFormPage |

**Usage examples**

```vue
<Button variant="primary" :loading="saving" @click="save">Simpan</Button>
<MoneyInput v-model="form.amount" label="Jumlah" required />
<DatePicker v-model="form.dueDate" :min="todayIso" label="Jatuh Tempo" />
<FormField label="NPWP" required :error="errors.npwp" #default="{ id, describedBy, invalid }">
  <MaskedInput :id="id" v-model="form.npwp" mask="99.999.999.9-999.999" :aria-describedby="describedBy" />
</FormField>
```

### A.2 Select System — `ui/select/core.ts` + `SearchSelect.vue` + `MultiSelect.vue`

**The centralized searchable-select system. ALL searchable selects MUST use it.**
Contract (`core.ts`): `SelectOption {value, label, sub?, disabled?, group?}`,
`SelectGroup`, `RemotePage {items, hasMore?}`, `RemoteSearch (ctx{query,page,signal}) => Promise<RemotePage>`;
pure `filterOptions()` (label/sub/group/value, capped 200), `groupOptions()`;
composables `useRemoteOptions` (debounce 350 ms, AbortController, stale-response guard, paging) and `useSelection` (max clamp + toast, toggle, remove, selectAllVisible, clearAll).

| Component | Purpose | Key props | Events | Slots | Status | Tests |
|---|---|---|---|---|---|---|
| `SearchSelect.vue` | Single select: local filter / grouped / **remote debounced + infinite scroll** / creatable / clearable; Headless UI keyboard model | `modelValue`, `options`, `remote?`, `debounceMs` (350), `creatable`, `grouped`, `clearable`, `max?` | `update:modelValue`, `create(label)` | `option` (scoped) | S1 | ✔ select-system |
| `MultiSelect.vue` | Multi with chips, select-all, max limit, remote, creatable | `modelValue: string[]`, same as above + `selectAll`, `max` | `update:modelValue`, `create` | `option` | S1 | ✔ select-system |

```vue
<SearchSelect v-model="form.customerId" :remote="searchCustomers" creatable
              label="Pelanggan" required clearable />
<MultiSelect v-model="filters.warehouses" :options="whOpts" :max="5" select-all />
```

### A.3 Overlays, Menus & Display

| Component | Purpose | Key props / slots | Events | Status | Tests |
|---|---|---|---|---|---|
| `Modal.vue` | Centered dialog, focus trap, ESC, sizes sm–xl | `open`, `title`, `description`, `size`; slot default | `close` | S1 | e2e |
| `Drawer.vue` | Side panel (left/right), slide animation | `open`, `side`, `size`; slots default, `footer` | `close` | S1 | — |
| `DropdownMenu.vue` | Action menu, dividers, disabled/danger items, custom trigger | `items: DropdownItem[]`, `align`, `ariaLabel`; slot `trigger` | `select(key)` | S1 | via DataTable |
| `ContextMenu.vue` | Right-click menu (Shift+F10 fallback, viewport clamping, teleport) | `items[]`; slot default | `select(key)` | S1 | — |
| `Popover.vue` | Thin Headless UI anchored panel | `align`, `panelClass`; slots `trigger`, default | — | S1 | via DatePicker |
| `Tooltip.vue` | Hover/focus tooltip, 4 placements, delay 200 ms | `text`, `placement`, `delay`; slot default | — | S1 | — |
| `Tabs.vue` | Tab strip + panels, badges, per-key slots (scoped `{tab}`) | `tabs {key,label,icon?,badge?}[]` | `change(key)` | S1 | e2e (COA/detail tabs) |
| `Accordion.vue` | Collapsible sections | `items: string[]`, `defaultOpen`; slots `item-${i}`, `content` | — | S1 | — |
| `Stepper.vue` | Numbered wizard steps, clickable up to current | `steps[]`, `current`, `clickable` | `jump(i)` | S1 | — |
| `Badge.vue` | Inline pill, 7 tones | `tone`, `pill`; slot default | — | S1 | via DataTable |
| `StatusBadge.vue` | **Canonical status pill** from the shared 12-status vocabulary | `status`, `short` | — | S1 | via datatable spec + e2e |
| `KpiCard.vue` | Stat card (label/value/delta/tone/icon) | `label`, `value`, `delta`, `deltaUp`, `tone`, `icon` | — | S1 | e2e (dashboards) |
| `Card.vue` | Surface with optional header (title/subtitle/actions) | `title`, `subtitle`, `pad`; slots default, `actions` | — | S1 | everywhere |
| `Icon.vue` | Central icon registry (~100 names, lucide; fallback FileText) | `name`, `size` | — | S1 | everywhere |
| `Breadcrumb.vue` | A11y nav trail (`aria-current="page"`), home link | `items: Crumb[]`, `home` | — | S1 | e2e |
| `ProgressBar.vue` | Determinate progress, `role="progressbar"` | `value` | — | S1 | e2e (projects) |
| `Skeleton.vue` | Placeholder loaders: line/card/table/form × count | `variant`, `count` | — | S1 | — |
| `Spinner.vue` | Inline loading indicator | `size`, `label` | — | S1 | everywhere |
| `PageLoading.vue` | Full-region centered loading | `label` | — | S1 | e2e |
| `ConfirmHost.vue` | Global confirm dialog driven by `useConfirm` (mounted once in App.vue) | none (reads `confirmState`) | resolves via promise | S1 | ✔ notify (contract) |
| `ToastHost.vue` | Global toast/snackbar host (pause-on-hover, actions, `aria-live`) | none (store-driven) | — | S1 | ✔ notify (store) |

---

## B. Feedback System — `components/feedback/` + services

| Component | Purpose | Key props | Events | Status | Tests |
|---|---|---|---|---|---|
| `InlineAlert.vue` | Contextual alert in forms/cards (4 kinds, dismissible) | `kind`, `title`, `detail`, `dismissible` | `dismiss` | S1 | via forms |
| `OfflineState.vue` | Connectivity banner with retry | — | `retry` | S1 | — |
| `services/notify.ts` | **THE notification facade**: `success/error/warning/info`, variants toast/snackbar, duration (default 4200 ms; 6000 error; 0 sticky), dedup key, action buttons, `confirm()` for destructive ops | — | — | S1 | ✔ notify |
| `composables/useConfirm.ts` | Promise-based confirm with optional mandatory reason (`danger`, `reasonRequired`) | `ask(options)` | — | S1 | ✔ notify |
| `ui/ErrorState.vue` | Error block with retry | `title`, `detail` | `retry` | S1 | ✔ datatable |
| `ui/EmptyState.vue` | No-data placeholder with action slot | `hint`, slot default | — | S1 | ✔ datatable |
| `ui/ErrorBoundary.vue` | Subtree error isolation with re-render retry | `title` | — | S1 | e2e |

**Global error handling** — `utils/errors.ts` (S1, ✔ errors, 22 tests): `describeError`
(→ `{title, detail, status, fieldErrors, correlationId, offline}`; never leaks
stack/SQL/tokens), `statusMessageKey` mapping **400, 401, 403, 404, 409, 422, 429,
500, 502, 503, 504**, `mapFieldErrors` (RFC 7807 `errors[]` + FastAPI `detail[]`),
`isRetryable` (only network/429/5xx), `backoffDelay`, `withRetry` — **GET-only; never
POST/PATCH/PUT/DELETE: financial mutations must not auto-repeat**. Plus app-level
`errorHandler` (main.ts) and render fallback (App.vue).

---

## C. Data Display System — `components/data/` + `components/domain/`

### C.1 `DataTable.vue` — the enterprise table (S1, ✔ datatable 11 tests + e2e)

Used by every module list. Server-side pagination/sort events; config-driven columns.

- **Props:** `columns: ColumnDef[]`, `rows`, `rowKey` ('id'), `loading`, `error`,
  `selectable`, `sortKey/sortOrder`, `page/perPage/total`, `dense`, `viewKey`,
  `virtual` (auto >500 rows), `stickyHeader` (default true).
- **ColumnDef:** `key, label {id,en}, type` (text/money/qty/number/percent/date/datetime/
  status/pill/bool/period), `align`, `width`, `sortable`, `hidden`, `pills`.
- **Events:** `sort(key,order)`, `row-click(row)`, `selection(ids)`,
  `update:page`, `update:perPage`, `retry`.
- **Slots:** `bulk-actions` (scoped selected ids), `toolbar-left`, `actions` (per row).
- **Features:** column visibility + resize (60–720 px), saved views persisted to
  `localStorage['averro.view.<viewKey>']` (save/apply/delete + toast), select-all with
  indeterminate, bulk bar, per-type cell rendering (money→`formatIDR`, status→
  StatusBadge, pill→Badge), 8 skeleton rows, Empty/Error states, virtual window
  (44 px rows, overscan), `tnum` alignment.
- **Cell formatting is centralized — never hand-format in templates.**

### C.2 Domain Components (workflow/ERP semantics)

| Component | Purpose | Key props | Status | Tests |
|---|---|---|---|---|
| `domain/FinancialAmount.vue` | **Canonical money display** (tone auto/positive/negative/neutral, accounting parentheses, sizes) | `value`, `tone`, `accounting`, `suffix`, `bold`, `size` | S1 | ✔ form-system |
| `domain/DocumentNumber.vue` | Monospace doc number + copy-to-clipboard with toast | `number`, `label` | S1 | e2e |
| `domain/WorkflowStepper.vue` | Document lifecycle pill flow over the canonical status vocabulary | `status`, `steps?` (default DRAFT→PENDING_APPROVAL→APPROVED→POSTED) | S1 | ✔ form-system |
| `domain/LifecycleTracker.vue` | Current status + allowed next transitions from `STATUS_TRANSITIONS` | `status` | S1 | ✔ form-system |
| `domain/ApprovalTimeline.vue` | Approval chain rail (approved/rejected/current/pending + comments) | `steps: ApprovalStep[]` | S1 | e2e (journal detail) |
| `domain/AuditTrail.vue` | Tabular audit history (10 bilingual action verbs) | `events: AuditEvent[]` | S1 | e2e |
| `domain/ActivityFeed.vue` | Vertical activity timeline with relative times | `events`, (dense prop unused) | S3 (minor: `dense` prop not rendered) | — |
| `domain/PageHeader.vue` | Page title block (icon/title/subtitle/count/actions) | `icon`, `title`, `subtitle`, `count`, `loading`; slot `actions` | S1 | e2e |
| `domain/DocumentListPage.vue` | **Config-driven generic list page** (search/filters/KPI stats/bulk actions/CSV export/pagination) | route-driven via `route.meta.docKey`; slot `bulk` | S1 | e2e (module lists) |
| `domain/DocumentFormPage.vue` | **Config-driven generic create/edit form** (typed fields, line editor, totals, `useFormGuard`, edit-lock by status) | route-driven | S1 | e2e (form flows) |
| `domain/DocumentDetailPage.vue` | **Config-driven generic detail page** (status actions with permissions + confirm/reason, approval rail, audit, line totals, GL ref) | route-driven | S1 | e2e (detail flows) |

> The three generic document pages are driven by `DocTypeDef` configs in
> `src/modules/<module>/config.ts` — a new document type is a config, not a page.
> **All document UIs must be expressed this way before writing a bespoke page.**

---

## D. Navigation System — `components/layout/` + `navigation/model.ts`

| Piece | Purpose | Status | Tests |
|---|---|---|---|
| `navigation/model.ts` (`useNavModel`) | Nav resolution layer: **permission filter FIRST** (customization can only remove visibility, never grant), then user order → hidden removal → pinned resolution → personal groups → active group | S1 | ✔ statuses-permissions (registry integrity), e2e |
| `Sidebar.vue` | Traditional + collapsible + mobile drawer; pinned favorites, personal groups, accordion with auto-expand of active group, density-aware | S1 | e2e |
| `TopNav.vue` | Horizontal module bar (topnav/topnav-sidebar layouts) with dropdowns + pinned links | S1 | — |
| `SecondarySidebar.vue` | Contextual left panel for topnav-sidebar (active module + children + quick switcher) | S1 | — |
| `RailNav.vue` | Compact icon rail + contextual flyout for hybrid layout | S1 | — |
| `Topbar.vue` | Universal header: breadcrumb, quick shortcuts, global search trigger, fiscal period, company switcher, notifications, panel toggle, theme switch, language, user menu | S1 | e2e |
| `CommandPalette.vue` | Ctrl/Cmd+K: permitted navigation + live `api.get('search')` (≥2 chars), full keyboard nav | S1 | e2e (nlq/flows use search) |
| `WorkspaceMenu.vue` | Layout/focus-mode/profile quick switcher | S1 | — |
| `constants/navigation.ts` | `NavItem/NavGroup` primitives, `navLabel()` | S1 | ✔ statuses-permissions |
| `modules/registry.ts` | Module registry: nav groups, `docRoutes(def)` generic routes, `docRegistryGet/List` | S1 | ✔ mock-flow + statuses-permissions |

---

## E. Personalization System — `src/personalization/` + `src/theme/` + settings

*(Full architecture: `frontend/docs/PERSONALIZATION.md`, `THEME_ARCHITECTURE.md`,
`PERSISTENCE_ADAPTER.md`.)*

| Piece | Purpose | Status | Tests |
|---|---|---|---|
| `personalization/schema.ts` | Zod schema, every leaf `.catch()` (corrupt data degrades to defaults), `APP_DEFAULTS`, `mergePrecedence(app, org, user)` | S1 | ✔ personalization (54) |
| `personalization/store.ts` | Pinia store; live-preview mutations, staged Save/Discard, workspace profiles, focus mode | S1 | ✔ personalization |
| `personalization/adapter.ts` | `LocalStorageAdapter` (scope 'local', legacy key adoption) + `HttpAdapter` (`iam/users/me/preferences`, scope 'server') — **server scope pending backend (S2)** | S2 | ✔ personalization (local) |
| `personalization/migration.ts` | Version folding (future version → defaults), legacy adoption | S1 | ✔ personalization |
| `theme/presets.ts` | 9 presets: light, dark, system, midnight, ocean, forest, graphite, sandstone, tidal (+custom) | S1 | ✔ personalization |
| `theme/color.ts` | Dependency-free color science: hex/hsl, WCAG contrast + `ensureContrast`, 11-step brand/neutral ramps, `customThemeVars` | S1 | ✔ personalization (WCAG) |
| `theme/apply.ts` | **Only module mutating document presentation state** (data-attributes, CSS vars, system watcher) | S1 | ✔ personalization |
| `components/settings/*` (13 files) | 11 categories: Themes, Colors (custom builder, 11 colors, AA guards, JSON import/export), Navigation, Sidebar, Navbar, Panel, Dashboard, Typography, Density, Accessibility, Reset | S1 | settings-smoke (Playwright programmatic run, 2026-12-14) |
| `panel/RightPanel.vue` + `registry.ts` | Resizable (300–440 px) right panel, widget order/visibility, permission-gated | S1 | e2e (panel toggle) |
| `panel/widgets/*` (7) | Notifications, Approvals, Activities, QuickActions, Favorites, Calendar, RecentDocs — honest empty states | S1 | — |
| `dashboard/DashboardGrid.vue` + `registry.ts` | Drag-and-drop + keyboard reorder, 15 widgets, sizes 3/4/6/8/12 × sm/md/lg, multi-view, immediate persistence | S1 | e2e (dashboard) |
| `dashboard/{KpiRow,Chart}Widget.vue` | Generic config-driven KPI/chart renderers (`endpoint`/`kpis`/`datasets`) | S2 (mock endpoints; real backend pending) | e2e |
| `layout/AppShell.vue` | 4 navigation layouts, right-panel gutter, focus mode, prefs load lifecycle | S1 | e2e |

**Precedence:** user > organization > app defaults. **Authorization boundary:** nav
customization applies only AFTER the permission filter. Honest scoping: local adapter
is device-only (no fake cross-device sync).

---

## F. Shared Utilities — `src/utils/` + `src/composables/`

| Export | Purpose | Status | Tests |
|---|---|---|---|
| `utils/format.ts` | `formatIDR` (accounting option), `formatThousands`, `formatNumber` (id-ID `1.234,56`), `formatQty`, `formatDate/DateTime`, `formatMonth(MonthShort)`, `timeAgo`, `parseIdNumber`, `isoDate`, `formatDateTimeTz` (Asia/Jakarta WIB), `formatTime`, `formatFileSize`, `periodLabel/currentPeriod/previousPeriod` | S1 | ✔ format (19) + format-export (10) |
| `utils/errors.ts` | See §B above | S1 | ✔ errors (22) |
| `utils/export.ts` | **ID-Excel CSV** (semicolon, BOM, CRLF, dot-path columns, per-column formatters), `exportCsv`, `exportJson`, `downloadTextFile` | S1 | ✔ format-export |
| `utils/print.ts` | `printHtml` (branded iframe stylesheet), `printWithToast` | S1 | — |
| `utils/clipboard.ts` | `copyToClipboard` (fallback), `copyWithToast` (60-char preview) | S1 | ✔ format-export |
| `utils/debounce.ts` | Trailing debounce (default 300 ms) | S1 | via DocumentListPage tests |
| `composables/usePermission.ts` | Reactive RBAC: `can/canAll/canAny/computedCan` — **UX affordance only** | S1 | ✔ hotkeys-permissions |
| `composables/useHotkeys.ts` | Declarative shortcuts (`mod+k`), auto cleanup, exact modifier matching | S1 | ✔ hotkeys-permissions |
| `composables/useFormGuard.ts` | Unsaved-changes protection (beforeunload + route-leave via confirm dialog) | S1 | ✔ form-system |
| `composables/useOnline.ts` | Reactive connectivity | S1 | — |
| `composables/useOptionSource.ts` | Cached option sources for selects (10 masters: accounts, customers, vendors, items, warehouses, employees, departments, companies, periods, taxCodes) | S2 (mock-backed; endpoint contract pending) | via form e2e |
| `composables/useResource.ts` | TanStack Query integration: `useDocList/Detail/Action/Create/Update`, generic `useResource` — invalidations + `describeError` toasts | S2 (mock-backed) | ✔ mock-flow (15) |
| `composables/useConfirm.ts` | See §B | S1 | ✔ notify |
| `stores/auth.ts` | Session (user, permissions, companies, switchCompany), `can()` | S2 (mock login; JWT refresh contract in http.ts ready) | ✔ mock-flow + e2e auth |
| `stores/toast.ts` | Toast store (dedup, pause/resume, snackbar variant) | S1 | ✔ notify |
| `constants/statuses.ts` | 12-status vocabulary + `STATUS_TRANSITIONS` state machine + period statuses (ADR-005) + `EDITABLE_STATUSES` | S1 | ✔ statuses-permissions |
| `constants/permissions.ts` | ~200 permission codes, 12 builtin roles, 7 SoD pairs, wildcard matcher | S1 (backend will own it later) | ✔ statuses-permissions |

---

## G. Cross-Cutting Application Services — `src/api/` + `src/services/` + i18n + styles

| Piece | Purpose | Status | Tests |
|---|---|---|---|
| `api/http.ts` | Axios instance: `baseURL = ${VITE_API_BASE_URL}/v1`, Bearer JWT, `X-Request-ID`, **Idempotency-Key on every POST** (ADR-025), 401→refresh→replay once, `ApiError` normalization (RFC 7807 + FastAPI detail), GET-only bounded retry (3) | S2 (contract-ready, backend pending) | ✔ errors + mock-flow |
| `api/index.ts` | `api` facade Proxy; mock lazy-imported; registry binding for document CRUD | S1 (facade) | ✔ mock-flow |
| `api/mock/` | **DEMO adapter**: deterministic seed 20261213 (mulberry32), 3 companies (canon: PT Maju Jaya Sentosa, PT Karya Baja Nusantara, PT Bangun Cipta Persada), 63-account SAK EP COA, 15 effective-dated tax codes, RBAC mirroring, document CRUD + workflow + audit + dashboard computation | S1 (as demo; never a backend substitute — labeled DATA DEMO in UI) | ✔ mock-flow (15) + statuses-permissions |
| `api/types.ts` | `Paginated<T>`, `ApiError`, `ApiFieldError`, `RequestOptions.idempotency`, `uuid()` | S1 | ✔ mock-flow |
| `services/notify.ts` | See §B | S1 | ✔ notify |
| `i18n/index.ts` | vue-i18n, id first / en fallback, persisted locale, `setLocale` | S1 | e2e (language toggle) |
| `styles/app.css` + `themes.css` | Tailwind 4 `@theme` design tokens, personalization display tokens, per-preset palettes — **all colors via tokens, never hardcoded** | S1 | ✔ personalization (contrast) |
| `charts/{Bar,Line,Doughnut}Chart.vue` | Chart.js wrappers used by dashboard/BI | S1 | e2e (dashboards/BI) |

**Feature flags:** Admin UI page exists (`admin/pages/FeatureFlags.vue`, S2 demo) —
the backend foundation scaffold has no feature-flag service, and none is approved yet;
treat this page as presentation until an ADR defines the mechanism.

---

## H. New Shared Component Checklist

1. Search this registry + codebase + related domain modules (prove no fit).
2. Propose the reusable API (props/events/slots + i18n + a11y contract).
3. Ownership + location agreed (ui/ vs domain/ vs module).
4. Tests added (unit; e2e when user-visible).
5. This registry updated (row with status + tests).
6. Usage documented (example snippet in the PR).

---

## I. Known Inventory Defects (S3 items — fix before extending)

1. `NumberInput.min/max/step` props declared but not bound to the input.
2. `EmptyState.icon` prop unused (icon hardcoded).
3. `ActivityFeed.dense` prop not referenced in template.
4. `DocumentNumber.clickable=false` does not disable copy (only cursor).
5. `themes.css` header cites `tests/unit/theme-engine.spec.ts` which does not exist
   (contrast tests live in `personalization.spec.ts`).
6. `Input.vue`/`Select.vue` use `Math.random()` ids instead of `useId()` (a11y id stability).
7. Mock dashboard KPIs: `cash, revenueYtd, grossMargin, dso, fillRate, scrapRate` are
   hardcoded demo constants (the rest are computed from seeded documents) — flagged
   so no one mistakes them for derived metrics.

None of these block reuse; they are registered as candidate bug-fix issues.
