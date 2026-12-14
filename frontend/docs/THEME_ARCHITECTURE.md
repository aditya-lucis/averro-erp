# Arsitektur Tema Averro — Design Tokens, Preset, dan Tema Kustom

Prinsip tunggal: **komponen tidak pernah hardcode warna**. Semua warna mengalir
melalui design token semantik (variabel CSS) yang dipetakan per-tema di
`src/styles/themes.css` dan di-apply oleh `src/theme/apply.ts`.

```
personalization/store ──apply()──▶ theme/apply.ts ──▶ <html data-…> + CSS vars
        │                              │
        │ preset: light|dark|system|…  ├─ data-theme="midnight"   (pilih ramp di themes.css)
        │                              ├─ .dark                    (mode gelap Tailwind)
        └─ custom ──▶ theme/color.ts ──┴─ 77× --color-* inline     (override token)
```

## Lapisan tema

1. **Preset** (`theme/presets.ts` + `styles/themes.css`) — 8 preset konkret
   (Terang, Gelap, Midnight, Ocean, Forest, Graphite, Sandstone, Tidal) plus
   `system` (ikut preferensi OS) dan `custom`. Satu sumber kebenaran warna ada
   di `themes.css` berbentuk variabel per data-tema.
2. **Tema kustom** (`theme/color.ts`) — pengguna memilih 11 warna jangkar
   (primary/secondary/accent/background/surface/text/border/success/warning/
   error/info) + mode dasar terang/gelap. Dari jangkar itu dihasilkan:
   - `brandRamp()` — ramp 50–950 per warna merek, dengan penjaga kontras:
     500 ≥ 3:1 di atas putih (focus ring), 600/700 ≥ 4.5:1 untuk teks putih.
   - `neutralRampDark()/neutralRampLight()` — ramp netral sesuai peran
     (900 = permukaan kartu, 950 = latar halaman, dst.).
   - `customThemeVars()` — memetakan seluruh ramp ke `--color-slate-*`,
     `--color-primary-*`, `--color-gold-*`, `--color-{emerald,amber,rose,sky}-*`
     plus `--color-accent`, `--color-white` (permukaan), `--color-black`.
3. **Penerapan** (`theme/apply.ts`) — satu-satunya modul yang menyentuh
   presentasi dokumen: `data-theme`, kelas `.dark`, variabel kustom (dibersihkan
   dulu setiap pergantian), `data-density`, `data-radius`, `data-card`,
   `data-button`, `data-table`, `data-sidebar-width`, `data-content-width`,
   `data-icon`, `data-animations`/`data-reduced-motion`, dan `--av-font-scale`.

## Kontrak penting

- **`text-onbrand` menggantikan `text-white`** pada permukaan merek — karena
  pada tema kustom `--color-white` berubah menjadi warna permukaan kartu.
- **Guard sidebar**: `primary-900/950` selalu digelapkan hingga kontras ≥ 7:1
  dan ≥ 9:1 terhadap teks putih — sidebar tetap terbaca untuk warna merek apa pun.
- **Kontras AA**: builder tema kustom menampilkan rasio teks/latar, teks/permukaan,
  dan putih/primary secara langsung; nilai < 4.5 ditandai.
- `mix()` mengembalikan hex dari kanal ternormalisasi 0–1 (kontrak `toHex`);
  `parseHex()` menghasilkan 0–255 — `mix()` yang menjembatani.

## Siklus hidup UI (pratinjau langsung)

Semua perubahan tema lewat `personalization/store.patch()` → langsung di-apply ke
dokumen sebagai **pratinjau**; `save()` menyimpan, `discard()` memulihkan.
Pengguna pada preset `system` otomatis mengikuti pergantian warna OS
(`onSystemThemeChange`). Saat `prefers-reduced-motion` aktif di OS dan level
animasi bukan `full`, gerakan dimatikan total (aksesibilitas > dekorasi).
