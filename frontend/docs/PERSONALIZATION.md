# Adaptive UI, Dynamic Theming & User Personalization Engine

Dokumen induk fitur personalisasi Averro (Task D). Referensi internal:
arsitektur warna → `THEME_ARCHITECTURE.md` · kontrak tipe → `PERSONALIZATION_TYPES.md` ·
persistensi → `PERSISTENCE_ADAPTER.md`.

## Peta fitur → implementasi

| Kapabilitas | Implementasi | Titik masuk UI |
| --- | --- | --- |
| Tema preset (8 + system) | `theme/presets.ts` + `styles/themes.css` | Galeri tema, Topbar quick-switch |
| Tema kustom (11 warna + nama + mode) | `theme/color.ts` (ramp + guard WCAG) | Builder Warna + pratinjau langsung |
| Layout navigasi (4 mode) | `layouts/AppShell.vue` + `Sidebar/TopNav/SecondarySidebar/RailNav` | Panel Navigasi + WorkspaceMenu |
| Kustomisasi sidebar (urut/pin/sembunyi/grup pribadi) | `navigation/model.ts` + `stores` | Panel Sidebar (drag & drop + keyboard) |
| Pintasan navbar (≤5) | `personalization/store.setNavbarShortcuts` | Panel Navbar |
| Panel konteks kanan (7 widget, lebar, urutan) | `components/panel/*` | Panel Panel Kanan + resize in-place |
| Dasbor personal (15 widget, view banyak, resize) | `components/dashboard/*` | Halaman Dasbor (edit) + Panel Dasbor (view) |
| Display & density (font, radius, kartu, tombol, tabel, lebar) | `theme/apply.ts` (atribut data) | Panel Tipografi + Kepadatan Layout |
| Aksesibilitas (animasi, reduced motion, ikon) | `theme/apply.ts` + `Icon.vue` | Panel Aksesibilitas |
| Halaman pengaturan terpusat (11 kategori) | `views/common/Settings.vue` + `components/settings/*` | `/settings/appearance` (Topbar + WorkspaceMenu) |
| Persistensi (user > org > app, migrasi, fallback) | `personalization/schema.ts` + `adapter.ts` + `migration.ts` | Otomatis |
| Profil ruang kerja | `personalization/store` (workspace) | WorkspaceMenu + Panel Navigasi |

## Prinsip desain yang dijaga

1. **Pratinjau langsung, simpan eksplisit** — setiap perubahan di halaman
   pengaturan langsung terlihat; bilah Simpan/Buang muncul saat dirty.
   Penyusunan widget dasbor adalah interaksi cepat → langsung tersimpan.
2. **Personalisasi ≠ otorisasi** — menyembunyikan menu hanya visual; guard
   route, matriks izin, dan backend tetap otoritatif (dicantumkan di UI).
3. **Data dasbor selalu nyata** — widget menarik endpoint modul; tanpa data →
   empty state jujur ("Data akan tampil setelah modul terkait digunakan").
   Tidak ada metrik palsu.
4. **Kontras terjamin** — tema kustom dijaga AA/AA-large untuk pasangan
   kritikal (teks/latar, teks/permukaan, teks putih pada tombol, sidebar gelap).
5. **Tahan korupsi** — payload rusak/versi lama didegradasi per-field ke
   default; startup tidak pernah gagal karena preferensi.

## Pengujian

`tests/unit/personalization.spec.ts` (54 tes): ilmu warna (ramp, kontras,
customThemeVars), normalisasi & prioritas schema, migrasi payload, adapter
localStorage (termasuk adopsi kunci lama sekali jalan), dan siklus hidup store
(load/patch/dirty/save/discard/reset + penerapan ke dokumen).
Audit visual: Playwright smoke (`scripts/settings-smoke.mjs`) + verifikasi VLM
desktop 1440px, dark theme, builder warna, dan mobile 390px — semua PASS,
overflow horizontal 0px di kedua lebar.

## Menambahkan tema preset baru (tanpa menyentuh komponen)

1. Tambahkan blok variabel `[data-theme='nama'] { … }` di `styles/themes.css`.
2. Tambahkan metadata di `THEME_PRESETS` (`theme/presets.ts`) — label, deskripsi
   dwibahasa, swatch galeri, kind terang/gelap.
3. Selesai — galeri pengaturan, quick-switch Topbar, dan profil ruang kerja
   memilihnya otomatis dari registry.
