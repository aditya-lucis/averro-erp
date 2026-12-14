# Kontrak Tipe Personalisasi — Referensi `src/personalization/types.ts`

Dokumen ini adalah referensi kontrak tipe untuk seluruh mesin Adaptive UI.
Prioritas resolusi konfigurasi efektif (tertinggi menang):

```
1. Preferensi pengguna   (persisten per-user)
2. Default organisasi    (persisten per-company)
3. Default aplikasi      (APP_DEFAULTS di schema.ts)
```

## Peta konfigurasi (`PersonalizationConfig`, versi skema 1)

| Cabang | Bidang kunci | Catatan |
| --- | --- | --- |
| `theme` | `preset: ThemePresetId`, `custom?: CustomTheme` | `system` diresolusi saat apply; `custom` menyimpan 13 bidang (nama, mode, 11 warna hex). |
| `navigation` | `layout`, `collapsed`, `expandedGroups`, `customization` | Layout: `sidebar`/`topnav`/`topnav-sidebar`/`hybrid`. |
| `navigation.customization` | `order`, `hidden`, `pinned`, `groupMode`, `showIcons`, `personalGroups` | Murni visual — tidak pernah melemahkan otorisasi. |
| `navbar` | `shortcuts: string[]` | Maks 5 kunci item nav (dijepit saat set). |
| `rightPanel` | `enabled`, `width` (300–440), `widgets` | Widget dinonaktifkan hanya tersembunyi di render. |
| `dashboard` | `views[]`, `activeViewId` | Setiap view: `id`, `name`, `widgets: WidgetPlacement[]`. |
| `display` | `fontScale` (0,875–1,125), `density`, `radius`, `cardStyle`, `buttonStyle`, `tableDensity`, `sidebarWidth`, `contentWidth`, `animations`, `reducedMotion`, `iconStyle` | Semua di-apply sebagai atribut data / CSS var di `theme/apply.ts`. |
| `workspace` | `profiles: WorkspaceProfile[]` | Bundel cepat: tema + layout + density + view dasbor + panel. |

## Tipe penting

- `WidgetSpan = 3|4|6|8|12` dan `WidgetHeight = 'sm'|'md'|'lg'` — lebar kolom grid 12 dan tinggi kartu widget dasbor.
- `PanelWidgetId` — 7 widget panel kanan: `notifications`, `approvals`, `activities`, `quick-actions`, `favorites`, `calendar`, `recent-docs`.
- `DashboardWidgetId` — 15 widget dasbor; registry lengkap dengan izin per widget ada di `components/dashboard/registry.ts` dan `components/panel/registry.ts`.
- `CustomTheme` — `name` (≤40), `kind: 'light'|'dark'`, dan 11 warna hex `#rgb|#rrggbb`.
- `NavLayoutId`, `Density`, `RadiusLevel`, `CardStyle`, `ButtonStyle`, `SidebarWidth`, `ContentWidth`, `AnimationLevel`, `IconStyle`.

## Aturan invarian (diuji di `tests/unit/personalization.spec.ts`)

1. Konfigurasi korup/versi tak dikenal **tidak boleh merusak startup** — semua
   field divalidasi per-leaf dengan fallback (zod `.catch`, lihat `schema.ts`).
2. Nilai di luar rentang dijepit: lebar panel 300–440, fontScale 0,875–1,125
   (langkah 1/16), pintasan navbar ≤ 5.
3. `activeViewId` harus merujuk view yang ada; jika tidak → view pertama.
   Daftar view kosong → default aplikasi.
4. ID widget tidak dikenal disaring (schema filter whitelist).
5. Menyembunyikan item nav **bukan** batasan keamanan: guard route dan backend
   tetap otoritatif (lihat `navigation/model.ts` — filter izin diterapkan
   sebelum kustomisasi pengguna).
6. Kloning state memakai `cloneJson()` — bukan `structuredClone` — karena tampilan
   store Pinia berupa proxy reaktif yang tidak bisa di-clone structuredClone.
