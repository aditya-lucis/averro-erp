# Adapter Persistensi Personalisasi

`src/personalization/adapter.ts` — kontrak `PersonalizationAdapter`:

```ts
interface PersonalizationAdapter {
  readonly scope: 'local' | 'server'
  loadUser(userId): Promise<Partial<PersonalizationConfig> | null>
  saveUser(userId, config): Promise<void>
  clearUser(userId): Promise<void>
  loadOrgDefaults(companyId): Promise<Partial<PersonalizationConfig> | null>
}
```

## Dua implementasi

| Adapter | Aktif saat | Kunci / endpoint | Jangkauan |
| --- | --- | --- | --- |
| `LocalStorageAdapter` | mode mock (default) | `averro.prefs.u.{userId}` · `averro.prefs.org.{companyId}` | **Perangkat ini saja** — diinformasikan jujur di UI (`scope === 'local'`, label "Tersimpan di perangkat ini"). Tidak ada klaim sinkronisasi lintas perangkat. |
| `HttpAdapter` | `VITE_API_MODE=http` | `GET/PUT iam/users/me/preferences` · `GET iam/companies/{id}/preferences` | Per akun, tersinkron. |

## Kontrak backend (FastAPI, belum tersedia di mock)

```
GET  iam/users/me/preferences      → 200 { "preferences": object | null }
PUT  iam/users/me/preferences      ← { "preferences": object }   (null = hapus)
GET  iam/companies/{id}/preferences → 200 { "preferences": object | null }
```

Payload yang tersimpan menjalani `migrateStored()` (pelipatan versi) saat
dimuat, lalu `normalizeConfig()` (zod per-leaf fallback) sebelum dipakai —
payload korup atau dari build lebih baru tidak pernah merusak startup.

## Aturan

1. **Tidak ada data sensitif** — hanya pilihan presentasi (tema, layout, widget).
   Tanpa kredensial, tanpa token, tanpa data bisnis.
2. **Adopsi kunci lama sekali jalan** — kunci pra-personalisasi
   (`averro.theme`, `averro.sidebar`) diadopsi lalu dihapus (lihat
   `legacyLocalStoragePartial`).
3. **Prioritas** pengguna > organisasi > aplikasi diterapkan di `mergePrecedence`
   — organisasi mengisi default, pengguna selalu menang.
4. Endpoint FastAPI dibangun saat integrasi; sampai saat itu mode mock secara
   jujur menyimpan lokal (badge cakupan di halaman pengaturan).
