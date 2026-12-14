/**
 * Averro Finance — module document configuration (Stage 3 FIN / Stage 4 TD-01).
 * Generic document pages (list/detail/form) are driven entirely by this
 * config; bespoke screens live in ./pages/*.
 */
import type { DocTypeDef, StatDef } from '@/types'
import { dateWithin, docNumber, journalLines, makeDoc, taxLine } from '../shared-seeds'

const FINANCE_COMPANY = 'COM-MJS'

function postable(ctx: { db: { accounts: { code: string; name: { id: string; en: string }; isPostable: boolean }[] } }) {
  return ctx.db.accounts.filter((a: { isPostable: boolean }) => a.isPostable).map((a: { code: string; name: { id: string } }) => ({ code: a.code, name: a.name.id }))
}

const STATUS_WEIGHTS: [string, number][] = [
  ['DRAFT', 12], ['SUBMITTED', 6], ['PENDING_APPROVAL', 4], ['APPROVED', 5],
  ['POSTED', 55], ['REJECTED', 4], ['REVERSED', 2], ['CANCELLED', 2],
]

/* ── Jurnal Manual ──────────────────────────────────────────────────── */

const journal: DocTypeDef = {
  key: 'journal',
  module: 'finance',
  title: { id: 'Jurnal Manual', en: 'Manual Journals' },
  singular: { id: 'Jurnal', en: 'Journal' },
  numberPrefix: 'JV',
  permissionBase: 'finance.journal',
  icon: 'journal',
  routePath: 'finance/journal-entries',
  resource: 'finance/journals',
  columns: [
    { key: 'docNumber', label: { id: 'Nomor Jurnal', en: 'Journal No.' }, type: 'text' },
    { key: 'docDate', label: { id: 'Tanggal', en: 'Date' }, type: 'date' },
    { key: 'description', label: { id: 'Deskripsi', en: 'Description' }, type: 'text' },
    { key: 'amount', label: { id: 'Nilai', en: 'Amount' }, type: 'money' },
    { key: 'journalRef', label: { id: 'Ref. GL', en: 'GL Ref' }, type: 'text' },
    { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
  ],
  filters: [
    { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
  ],
  form: {
    fields: [
      { key: 'docDate', label: { id: 'Tanggal Jurnal', en: 'Journal Date' }, type: 'date', required: true },
      { key: 'reference', label: { id: 'Referensi', en: 'Reference' }, type: 'text' },
      { key: 'description', label: { id: 'Deskripsi', en: 'Description' }, type: 'textarea', required: true, colSpan: 2 },
    ],
    lines: {
      label: { id: 'Baris Jurnal', en: 'Journal Lines' },
      min: 2,
      columns: [
        { key: 'accountCode', label: { id: 'Akun', en: 'Account' }, type: 'searchselect', required: true, optionSource: 'accounts' },
        { key: 'lineDescription', label: { id: 'Keterangan', en: 'Line Description' }, type: 'text', required: true },
        { key: 'debit', label: { id: 'Debit', en: 'Debit' }, type: 'money' },
        { key: 'credit', label: { id: 'Kredit', en: 'Credit' }, type: 'money' },
      ],
    },
  },
  actions: [
    {
      key: 'submit', label: { id: 'Ajukan', en: 'Submit' }, permission: 'finance.journal.submit',
      fromStatuses: ['DRAFT', 'REJECTED'], toStatus: 'SUBMITTED', variant: 'primary',
      endpoint: '/finance/journals/{id}/submit',
    },
    {
      key: 'approve', label: { id: 'Setujui', en: 'Approve' }, permission: 'finance.journal.approve',
      fromStatuses: ['SUBMITTED'], toStatus: 'APPROVED', variant: 'primary',
      endpoint: '/finance/journals/{id}/approve',
    },
    {
      key: 'reject', label: { id: 'Tolak', en: 'Reject' }, permission: 'finance.journal.approve',
      fromStatuses: ['SUBMITTED'], toStatus: 'REJECTED', variant: 'outline',
      confirm: { title: { id: 'Tolak Jurnal', en: 'Reject Journal' }, body: { id: 'Jurnal akan dikembalikan ke draft dengan alasan penolakan.', en: 'The journal returns to draft with a rejection reason.' }, reason: true },
      endpoint: '/finance/journals/{id}/reject',
    },
    {
      key: 'post', label: { id: 'Posting ke GL', en: 'Post to GL' }, permission: 'finance.journal.post',
      fromStatuses: ['APPROVED'], toStatus: 'POSTED', variant: 'primary',
      confirm: {
        title: { id: 'Posting Jurnal', en: 'Post Journal' },
        body: { id: 'Jurnal akan menjadi immutable setelah posting. Pastikan total debit = kredit.', en: 'The journal becomes immutable after posting. Ensure debit = credit.' },
      },
      endpoint: '/finance/journals/{id}/post',
    },
    {
      key: 'reverse', label: { id: 'Jurnal Pembalik', en: 'Reversing Journal' }, permission: 'finance.journal.reverse',
      fromStatuses: ['POSTED'], toStatus: 'REVERSED', variant: 'danger',
      confirm: { title: { id: 'Balik Jurnal', en: 'Reverse Journal' }, body: { id: 'Jurnal pembalik berpasangan akan dibuat pada periode berjalan (BR-AE-14).', en: 'A paired reversing journal is created in the current period (BR-AE-14).' }, reason: true },
      endpoint: '/accounting/journals/{id}/reverse',
    },
    {
      key: 'cancel', label: { id: 'Batalkan', en: 'Cancel' }, permission: 'finance.journal.submit',
      fromStatuses: ['DRAFT'], toStatus: 'CANCELLED', variant: 'ghost',
      confirm: { title: { id: 'Batalkan Draft Jurnal', en: 'Cancel Journal Draft' }, body: { id: 'Draft jurnal akan dibatalkan.', en: 'The journal draft will be cancelled.' } },
      endpoint: '/finance/journals/{id}/cancel',
    },
  ],
  detailSections: [
    { title: { id: 'Baris Jurnal', en: 'Journal Lines' }, type: 'lines' },
  ],
  stats: (rows): StatDef[] => [
    { label: { id: 'Total Nilai', en: 'Total Value' }, value: String(rows.filter((r) => r.status === 'POSTED').reduce((a, r) => a + r.amount, 0)), tone: 'default', icon: 'journal' },
  ],
  seed: (ctx) => {
    const accs = postable(ctx)
    const rows = []
    for (let i = 0; i < 30; i++) {
      const status = ctx.weighted(STATUS_WEIGHTS)
      const date = dateWithin(ctx, 70)
      const total = ctx.intStep(2_500_000, 180_000_000, 250_000)
      const desc = ctx.pick([
        'Akrual beban kantor bulan berjalan',
        'Koreksi pisah batas piutang',
        'Penyesuaian persediaan akhir bulan',
        'Jurnal depresiasi aset tetap',
        'Revaluasi kurs piutang valas',
        'Akrual utilitas listrik & air',
        'Reklasifikasi uang muka pemasok',
        'Jurnal penyelesaian biaya angkutan',
        'Alokasi biaya bersama departemen',
        'Koreksi beban BPJS bulan lalu',
      ])
      rows.push(
        makeDoc(ctx, {
          id: `JRN-${1000 + i}`,
          docNumber: docNumber('JV', date, i + 1),
          docDate: date,
          status,
          companyId: FINANCE_COMPANY,
          amount: total,
          description: desc,
          lines: journalLines(ctx, ctx.pick([accs.slice(0, 4), accs.slice(4, 8), accs.slice(2, 7)]), total),
          createdBy: ctx.pick(['Dewi Lestari', 'Gita Wulandari', 'Andi Wijaya']),
          extra: { reference: ctx.pick(['ADJ-2026', 'REV-03', 'ACC-11', 'MISC-' + ctx.int(10, 99)]) },
        }),
      )
    }
    return rows as never[]
  },
}

/* ── AR Invoice ─────────────────────────────────────────────────────── */

const arInvoice: DocTypeDef = {
  key: 'ar-invoice',
  module: 'finance',
  title: { id: 'Faktur Penjualan (AR)', en: 'Sales Invoices (AR)' },
  singular: { id: 'Faktur', en: 'Invoice' },
  numberPrefix: 'AR',
  permissionBase: 'finance.ar',
  icon: 'receipt',
  routePath: 'finance/customer-invoices',
  resource: 'finance/ar-invoices',
  columns: [
    { key: 'docNumber', label: { id: 'No. Faktur', en: 'Invoice No.' }, type: 'text' },
    { key: 'docDate', label: { id: 'Tanggal', en: 'Date' }, type: 'date' },
    { key: 'counterparty.name', label: { id: 'Pelanggan', en: 'Customer' }, type: 'text' },
    { key: 'dueDate', label: { id: 'Jatuh Tempo', en: 'Due' }, type: 'date' },
    { key: 'amount', label: { id: 'Total', en: 'Total' }, type: 'money' },
    { key: 'meta.fakturStatus', label: { id: 'Faktur Pajak', en: 'Tax Invoice' }, type: 'pill', pills: {
      ISSUED: { class: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300' },
      SUBMITTED_DJP: { class: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300' },
      APPROVED_DJP: { class: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' },
    } },
    { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
  ],
  filters: [
    { key: 'customerId', label: { id: 'Pelanggan', en: 'Customer' }, type: 'select' },
    { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
  ],
  form: {
    fields: [
      { key: 'counterpartyId', label: { id: 'Pelanggan', en: 'Customer' }, type: 'searchselect', required: true, optionSource: 'customers' },
      { key: 'docDate', label: { id: 'Tanggal Faktur', en: 'Invoice Date' }, type: 'date', required: true },
      { key: 'dueDate', label: { id: 'Jatuh Tempo', en: 'Due Date' }, type: 'date', required: true },
      { key: 'description', label: { id: 'Catatan', en: 'Notes' }, type: 'textarea', colSpan: 2 },
    ],
    lines: {
      label: { id: 'Item Faktur', en: 'Invoice Lines' },
      min: 1,
      columns: [
        { key: 'itemCode', label: { id: 'Item', en: 'Item' }, type: 'searchselect', required: true, optionSource: 'items' },
        { key: 'qty', label: { id: 'Qty', en: 'Qty' }, type: 'qty', required: true },
        { key: 'price', label: { id: 'Harga', en: 'Price' }, type: 'money', required: true },
        { key: 'dpp', label: { id: 'DPP', en: 'Base' }, type: 'money' },
        { key: 'vat', label: { id: 'PPN 11%', en: 'VAT 11%' }, type: 'money' },
      ],
    },
  },
  actions: [
    {
      key: 'submit', label: { id: 'Ajukan', en: 'Submit' }, permission: 'finance.ar.create',
      fromStatuses: ['DRAFT', 'REJECTED'], toStatus: 'SUBMITTED', variant: 'primary',
      endpoint: '/finance/ar-invoices/{id}/submit',
    },
    {
      key: 'approve', label: { id: 'Setujui', en: 'Approve' }, permission: 'finance.ar.post',
      fromStatuses: ['SUBMITTED'], toStatus: 'APPROVED', variant: 'primary',
      endpoint: '/finance/ar-invoices/{id}/approve',
    },
    {
      key: 'post', label: { id: 'Posting', en: 'Post' }, permission: 'finance.ar.post',
      fromStatuses: ['APPROVED'], toStatus: 'POSTED', variant: 'primary',
      confirm: { title: { id: 'Posting Faktur', en: 'Post Invoice' }, body: { id: 'Posting ke GL: Piutang, Pendapatan, PPN Keluaran. Faktur Pajak keluaran akan disiapkan untuk Coretax.', en: 'Posts to GL: AR, Revenue, VAT Out. Outbound tax invoice will be prepared for Coretax.' } },
      endpoint: '/finance/ar-invoices/{id}/post',
    },
    {
      key: 'void', label: { id: 'Void', en: 'Void' }, permission: 'finance.ar.post',
      fromStatuses: ['POSTED'], toStatus: 'VOID', variant: 'danger',
      confirm: { title: { id: 'Void Faktur', en: 'Void Invoice' }, body: { id: 'Faktur dibatalkan dengan dokumen pembalik — wajib ada Faktur Pajak pengganti bila telah dikirim (BR-FIN-023).', en: 'Invoice voided with reversing document — replacement tax invoice required if already submitted (BR-FIN-023).' }, reason: true },
      endpoint: '/finance/ar-invoices/{id}/void',
    },
  ],
  editableStatuses: ['DRAFT', 'REJECTED'],
  seed: (ctx) => {
    const rows = []
    const custs = ctx.db.customers as { id: string; name: string; code?: string; terms: string }[]
    for (let i = 0; i < 42; i++) {
      const status = ctx.weighted([['DRAFT', 10], ['SUBMITTED', 6], ['APPROVED', 6], ['POSTED', 70], ['REJECTED', 3], ['VOID', 2], ['CANCELLED', 3]])
      const date = dateWithin(ctx, 80)
      const cust = ctx.pick(custs)
      const items = (ctx.db.items as { code: string; name: string; uom: string; price: number }[]).filter((it) => !it.code.startsWith('SV-'))
      const lines = Array.from({ length: ctx.int(1, 4) }, () => {
        const it = ctx.pick(items)
        return taxLine(it.code, it.name, ctx.int(2, 120), it.price, it.uom)
      })
      const amount = lines.reduce((s, l) => s + Number(l.total), 0)
      rows.push(
        makeDoc(ctx, {
          id: `ARI-${2000 + i}`,
          docNumber: docNumber('AR', date, i + 1),
          docDate: date,
          status,
          companyId: FINANCE_COMPANY,
          amount,
          description: ctx.pick(['Penjualan tunai', 'Penjualan kredit', 'Penagihan termin proyek', 'Penjualan PO bulanan']),
          counterparty: { id: cust.id, name: cust.name },
          dueDate: date,
          lines,
          createdBy: ctx.pick(['Dewi Lestari', 'Andi Wijaya']),
          extra: {
            customerId: cust.id,
            fakturStatus: status === 'POSTED' ? ctx.pick(['APPROVED_DJP', 'APPROVED_DJP', 'SUBMITTED_DJP']) : 'ISSUED',
            fakturPajakNo: `010.00026-${String(20 + ctx.int(1, 89))}-2600001234`,
          },
        }),
      )
    }
    return rows as never[]
  },
}

/* ── AP Bill (Tagihan Pemasok) ─────────────────────────────────────── */

const apBill: DocTypeDef = {
  key: 'ap-bill',
  module: 'finance',
  title: { id: 'Tagihan Pemasok (AP)', en: 'Vendor Bills (AP)' },
  singular: { id: 'Tagihan', en: 'Bill' },
  numberPrefix: 'AP',
  permissionBase: 'finance.ap',
  icon: 'file',
  routePath: 'finance/vendor-bills',
  resource: 'finance/ap-bills',
  columns: [
    { key: 'docNumber', label: { id: 'No. Tagihan', en: 'Bill No.' }, type: 'text' },
    { key: 'docDate', label: { id: 'Tanggal', en: 'Date' }, type: 'date' },
    { key: 'counterparty.name', label: { id: 'Pemasok', en: 'Vendor' }, type: 'text' },
    { key: 'meta.poRef', label: { id: 'Ref. PO', en: 'PO Ref' }, type: 'text' },
    { key: 'meta.matchStatus', label: { id: 'Matching', en: 'Matching' }, type: 'pill', pills: {
      MATCHED: { class: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' },
      PENDING: { class: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' },
      EXCEPTION: { class: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300' },
    } },
    { key: 'amount', label: { id: 'Total', en: 'Total' }, type: 'money' },
    { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
  ],
  filters: [
    { key: 'vendorId', label: { id: 'Pemasok', en: 'Vendor' }, type: 'select' },
    { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
  ],
  form: {
    fields: [
      { key: 'counterpartyId', label: { id: 'Pemasok', en: 'Vendor' }, type: 'searchselect', required: true, optionSource: 'vendors' },
      { key: 'docDate', label: { id: 'Tanggal Tagihan', en: 'Bill Date' }, type: 'date', required: true },
      { key: 'meta.invoiceNo', label: { id: 'No. Faktur Vendor', en: 'Vendor Invoice No.' }, type: 'text', required: true },
      { key: 'meta.poRef', label: { id: 'Ref. PO', en: 'PO Ref' }, type: 'text' },
      { key: 'description', label: { id: 'Catatan', en: 'Notes' }, type: 'textarea', colSpan: 2 },
    ],
    lines: {
      label: { id: 'Item Tagihan', en: 'Bill Lines' },
      min: 1,
      columns: [
        { key: 'itemCode', label: { id: 'Item', en: 'Item' }, type: 'searchselect', required: true, optionSource: 'items' },
        { key: 'qty', label: { id: 'Qty', en: 'Qty' }, type: 'qty', required: true },
        { key: 'price', label: { id: 'Harga', en: 'Price' }, type: 'money', required: true },
        { key: 'vat', label: { id: 'PPN Masukan', en: 'Input VAT' }, type: 'money' },
      ],
    },
  },
  actions: [
    {
      key: 'match', label: { id: 'Matching 3-Arah', en: 'Three-Way Match' }, permission: 'finance.ap.match',
      fromStatuses: ['DRAFT'], toStatus: 'SUBMITTED', variant: 'primary',
      confirm: { title: { id: 'Matching 3-Arah', en: 'Three-Way Match' }, body: { id: 'Cocokkan PO × Penerimaan × Tagihan. Selisih melebihi toleransi (2% / Rp 500.000) masuk ke pengecualian.', en: 'Match PO × Goods Receipt × Bill. Differences beyond tolerance (2% / Rp 500,000) go to exceptions.' } },
      endpoint: '/finance/ap-bills/{id}/match',
    },
    {
      key: 'approve', label: { id: 'Setujui', en: 'Approve' }, permission: 'finance.ap.post',
      fromStatuses: ['SUBMITTED'], toStatus: 'APPROVED', variant: 'primary',
      endpoint: '/finance/ap-bills/{id}/approve',
    },
    {
      key: 'post', label: { id: 'Posting', en: 'Post' }, permission: 'finance.ap.post',
      fromStatuses: ['APPROVED'], toStatus: 'POSTED', variant: 'primary',
      confirm: { title: { id: 'Posting Tagihan', en: 'Post Bill' }, body: { id: 'Posting ke GL: GR/IR clearing → Utang Usaha + PPN Masukan (pola dua tahap ADR-034).', en: 'Posts to GL: GR/IR clearing → AP + Input VAT (two-stage pattern ADR-034).' } },
      endpoint: '/finance/ap-bills/{id}/post',
    },
    {
      key: 'reject', label: { id: 'Tolak', en: 'Reject' }, permission: 'finance.ap.post',
      fromStatuses: ['SUBMITTED'], toStatus: 'REJECTED', variant: 'outline',
      confirm: { title: { id: 'Tolak Tagihan', en: 'Reject Bill' }, body: { id: 'Tagihan akan dikembalikan ke pemasok dengan alasan.', en: 'The bill is returned to the vendor with a reason.' }, reason: true },
      endpoint: '/finance/ap-bills/{id}/reject',
    },
  ],
  editableStatuses: ['DRAFT', 'REJECTED'],
  seed: (ctx) => {
    const rows = []
    const vens = ctx.db.vendors as { id: string; name: string; code?: string }[]
    const items = ctx.db.items as { code: string; name: string; uom: string; cost: number }[]
    for (let i = 0; i < 36; i++) {
      const status = ctx.weighted([['DRAFT', 14], ['SUBMITTED', 8], ['APPROVED', 6], ['POSTED', 66], ['REJECTED', 3], ['CANCELLED', 3]])
      const date = dateWithin(ctx, 70)
      const vendor = ctx.pick(vens)
      const lines = Array.from({ length: ctx.int(1, 4) }, () => {
        const it = ctx.pick(items)
        return taxLine(it.code, it.name, ctx.int(10, 300), it.cost, it.uom)
      })
      const amount = lines.reduce((s, l) => s + Number(l.total), 0)
      const matchStatus = status === 'DRAFT' ? 'PENDING' : ctx.weighted([['MATCHED', 85], ['EXCEPTION', 6], ['PENDING', 9]])
      rows.push(
        makeDoc(ctx, {
          id: `APB-${3000 + i}`,
          docNumber: docNumber('AP', date, i + 1),
          docDate: date,
          status,
          companyId: FINANCE_COMPANY,
          amount,
          description: ctx.pick(['Pembelian rutin', 'Tagihan jasa subkontraktor', 'Restock bulanan', 'Pengadaan sparepart mesin']),
          counterparty: { id: vendor.id, name: vendor.name },
          lines,
          createdBy: ctx.pick(['Andi Wijaya', 'Ratna Sari']),
          dueDate: date,
          extra: {
            vendorId: vendor.id,
            invoiceNo: `INV/${ctx.int(100, 999)}/2026`,
            poRef: `PO-202611-${String(ctx.int(10, 200)).padStart(4, '0')}`,
            matchStatus,
          },
        }),
      )
    }
    return rows as never[]
  },
}

/* ── Customer Receipt ───────────────────────────────────────────────── */

const receipt: DocTypeDef = {
  key: 'receipt',
  module: 'finance',
  title: { id: 'Penerimaan Kas', en: 'Customer Receipts' },
  singular: { id: 'Penerimaan', en: 'Receipt' },
  numberPrefix: 'RC',
  permissionBase: 'finance.receipt',
  icon: 'banknote',
  routePath: 'finance/customer-receipts',
  resource: 'finance/customer-receipts',
  columns: [
    { key: 'docNumber', label: { id: 'No. Bukti', en: 'Receipt No.' }, type: 'text' },
    { key: 'docDate', label: { id: 'Tanggal', en: 'Date' }, type: 'date' },
    { key: 'counterparty.name', label: { id: 'Pelanggan', en: 'Customer' }, type: 'text' },
    { key: 'meta.method', label: { id: 'Metode', en: 'Method' }, type: 'pill', pills: {
      TRANSFER: { class: 'bg-primary-100 text-primary-800 dark:bg-primary-950 dark:text-primary-300' },
      VA: { class: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300' },
      QRIS: { class: 'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300' },
      CASH: { class: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300' },
    } },
    { key: 'amount', label: { id: 'Nilai', en: 'Amount' }, type: 'money' },
    { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
  ],
  form: {
    fields: [
      { key: 'counterpartyId', label: { id: 'Pelanggan', en: 'Customer' }, type: 'searchselect', required: true, optionSource: 'customers' },
      { key: 'docDate', label: { id: 'Tanggal', en: 'Date' }, type: 'date', required: true },
      { key: 'meta.method', label: { id: 'Metode', en: 'Method' }, type: 'select', required: true, options: [
        { value: 'TRANSFER', label: { id: 'Transfer Bank', en: 'Bank Transfer' } },
        { value: 'VA', label: { id: 'Virtual Account', en: 'Virtual Account' } },
        { value: 'QRIS', label: { id: 'QRIS', en: 'QRIS' } },
        { value: 'CASH', label: { id: 'Kas', en: 'Cash' } },
      ] },
      { key: 'amount', label: { id: 'Nilai', en: 'Amount' }, type: 'money', required: true },
    ],
  },
  actions: [
    { key: 'submit', label: { id: 'Ajukan', en: 'Submit' }, permission: 'finance.receipt.create', fromStatuses: ['DRAFT'], toStatus: 'SUBMITTED', endpoint: '/finance/customer-receipts/{id}/submit', variant: 'primary' },
    { key: 'post', label: { id: 'Posting', en: 'Post' }, permission: 'finance.receipt.create', fromStatuses: ['SUBMITTED'], toStatus: 'POSTED', endpoint: '/finance/customer-receipts/{id}/post', variant: 'primary' },
  ],
  seed: (ctx) => {
    const rows = []
    const custs = ctx.db.customers as { id: string; name: string }[]
    for (let i = 0; i < 34; i++) {
      const status = ctx.weighted([['DRAFT', 8], ['SUBMITTED', 5], ['POSTED', 87]])
      const date = dateWithin(ctx, 60)
      const cust = ctx.pick(custs)
      const amount = ctx.intStep(1_500_000, 95_000_000, 500_000)
      const method = ctx.pick(['TRANSFER', 'VA', 'QRIS', 'CASH'])
      rows.push(
        makeDoc(ctx, {
          id: `RCP-${4000 + i}`,
          docNumber: docNumber('RC', date, i + 1),
          docDate: date,
          status,
          companyId: FINANCE_COMPANY,
          amount,
          description: `Pembayaran dari ${cust.name}`,
          counterparty: { id: cust.id, name: cust.name },
          createdBy: ctx.pick(['Dewi Lestari']),
          extra: { method, matchedInvoices: ctx.int(1, 3) },
        }),
      )
    }
    return rows as never[]
  },
}

/* ── Vendor Payment ─────────────────────────────────────────────────── */

const payment: DocTypeDef = {
  key: 'payment',
  module: 'finance',
  title: { id: 'Pembayaran Pemasok', en: 'Vendor Payments' },
  singular: { id: 'Pembayaran', en: 'Payment' },
  numberPrefix: 'PY',
  permissionBase: 'finance.payment',
  icon: 'wallet',
  routePath: 'finance/vendor-payments',
  resource: 'finance/payments',
  columns: [
    { key: 'docNumber', label: { id: 'No. Pembayaran', en: 'Payment No.' }, type: 'text' },
    { key: 'docDate', label: { id: 'Tanggal', en: 'Date' }, type: 'date' },
    { key: 'counterparty.name', label: { id: 'Pemasok', en: 'Vendor' }, type: 'text' },
    { key: 'meta.method', label: { id: 'Metode', en: 'Method' }, type: 'pill', pills: {
      TRANSFER: { class: 'bg-primary-100 text-primary-800 dark:bg-primary-950 dark:text-primary-300' },
      VA: { class: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300' },
      CHECK: { class: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300' },
    } },
    { key: 'meta.pph', label: { id: 'PPh Dipotong', en: 'WHT' }, type: 'money' },
    { key: 'amount', label: { id: 'Nilai', en: 'Amount' }, type: 'money' },
    { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
  ],
  form: {
    fields: [
      { key: 'counterpartyId', label: { id: 'Pemasok', en: 'Vendor' }, type: 'searchselect', required: true, optionSource: 'vendors' },
      { key: 'docDate', label: { id: 'Tanggal', en: 'Date' }, type: 'date', required: true },
      { key: 'meta.method', label: { id: 'Metode', en: 'Method' }, type: 'select', required: true, options: [
        { value: 'TRANSFER', label: { id: 'Transfer Bank', en: 'Bank Transfer' } },
        { value: 'VA', label: { id: 'Virtual Account', en: 'Virtual Account' } },
        { value: 'CHECK', label: { id: 'Cek/Giro', en: 'Check' } },
      ] },
      { key: 'amount', label: { id: 'Nilai', en: 'Amount' }, type: 'money', required: true },
      { key: 'meta.pph', label: { id: 'PPh Dipotong (23/22)', en: 'WHT (23/22)' }, type: 'money' },
    ],
  },
  actions: [
    { key: 'submit', label: { id: 'Ajukan', en: 'Submit' }, permission: 'finance.payment.create', fromStatuses: ['DRAFT'], toStatus: 'SUBMITTED', endpoint: '/finance/payments/{id}/submit', variant: 'primary' },
    { key: 'approve', label: { id: 'Setujui', en: 'Approve' }, permission: 'finance.payment.approve', fromStatuses: ['SUBMITTED'], toStatus: 'APPROVED', endpoint: '/finance/payments/{id}/approve', variant: 'primary' },
    { key: 'post', label: { id: 'Posting', en: 'Post' }, permission: 'finance.payment.approve', fromStatuses: ['APPROVED'], toStatus: 'POSTED', endpoint: '/finance/payments/{id}/post', variant: 'primary' },
  ],
  seed: (ctx) => {
    const rows = []
    const vens = ctx.db.vendors as { id: string; name: string }[]
    for (let i = 0; i < 28; i++) {
      const status = ctx.weighted([['DRAFT', 10], ['SUBMITTED', 8], ['APPROVED', 6], ['POSTED', 76]])
      const date = dateWithin(ctx, 60)
      const vendor = ctx.pick(vens)
      const gross = ctx.intStep(2_000_000, 120_000_000, 500_000)
      const withWht = ctx.rng() > 0.4
      const pph = withWht ? Math.round(gross * 0.02) : 0
      rows.push(
        makeDoc(ctx, {
          id: `PAY-${5000 + i}`,
          docNumber: docNumber('PY', date, i + 1),
          docDate: date,
          status,
          companyId: FINANCE_COMPANY,
          amount: gross - pph,
          description: `Pembayaran ke ${vendor.name}`,
          counterparty: { id: vendor.id, name: vendor.name },
          createdBy: ctx.pick(['Andi Wijaya']),
          extra: { method: ctx.pick(['TRANSFER', 'VA', 'CHECK']), pph, billRefs: ctx.int(1, 3) },
        }),
      )
    }
    return rows as never[]
  },
}

/* ── Fixed Asset ────────────────────────────────────────────────────── */

const fixedAsset: DocTypeDef = {
  key: 'fixed-asset',
  module: 'finance',
  title: { id: 'Aset Tetap', en: 'Fixed Assets' },
  singular: { id: 'Aset', en: 'Asset' },
  numberPrefix: 'FA',
  permissionBase: 'finance.asset',
  icon: 'building',
  routePath: 'finance/fixed-assets',
  resource: 'finance/fixed-assets',
  columns: [
    { key: 'docNumber', label: { id: 'Kode Aset', en: 'Asset Code' }, type: 'text' },
    { key: 'meta.name', label: { id: 'Nama Aset', en: 'Asset Name' }, type: 'text' },
    { key: 'meta.category', label: { id: 'Kategori', en: 'Category' }, type: 'pill', pills: {
      KENDARAAN: { class: 'bg-primary-100 text-primary-800 dark:bg-primary-950 dark:text-primary-300' },
      MESIN: { class: 'bg-gold-100 text-gold-700 dark:bg-gold-950 dark:text-gold-300' },
      BANGUNAN: { class: 'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300' },
      IT: { class: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300' },
    } },
    { key: 'docDate', label: { id: 'Tgl. Akuisisi', en: 'Acquired' }, type: 'date' },
    { key: 'amount', label: { id: 'Biaya Akuisisi', en: 'Acquisition Cost' }, type: 'money' },
    { key: 'meta.accumulated', label: { id: 'Akumulasi Depresiasi', en: 'Accum. Depreciation' }, type: 'money' },
    { key: 'meta.bookValue', label: { id: 'Nilai Buku', en: 'Book Value' }, type: 'money' },
    { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
  ],
  form: {
    fields: [
      { key: 'meta.name', label: { id: 'Nama Aset', en: 'Asset Name' }, type: 'text', required: true, colSpan: 2 },
      { key: 'docDate', label: { id: 'Tanggal Akuisisi', en: 'Acquisition Date' }, type: 'date', required: true },
      { key: 'amount', label: { id: 'Biaya Akuisisi', en: 'Acquisition Cost' }, type: 'money', required: true },
      { key: 'meta.category', label: { id: 'Kategori', en: 'Category' }, type: 'select', required: true, options: [
        { value: 'KENDARAAN', label: { id: 'Kendaraan', en: 'Vehicle' } },
        { value: 'MESIN', label: { id: 'Mesin & Peralatan', en: 'Machinery' } },
        { value: 'BANGUNAN', label: { id: 'Bangunan', en: 'Building' } },
        { value: 'IT', label: { id: 'Peralatan IT', en: 'IT Equipment' } },
      ] },
      { key: 'meta.usefulLife', label: { id: 'Umur Ekonomis (tahun)', en: 'Useful Life (years)' }, type: 'number', required: true, min: 1, max: 50 },
    ],
  },
  actions: [
    {
      key: 'depreciate', label: { id: 'Jalankan Depresiasi', en: 'Run Depreciation' }, permission: 'finance.asset.depreciate',
      fromStatuses: ['APPROVED'], toStatus: 'APPROVED', variant: 'primary',
      endpoint: '/finance/fixed-assets/{id}/depreciate',
    },
  ],
  editableStatuses: ['DRAFT'],
  seed: (ctx) => {
    const rows = []
    const assets = [
      ['Truk Hino 300', 'KENDARAAN', 420_000_000, 8],
      ['Rakit Forklift 2.5 Ton', 'KENDARAAN', 685_000_000, 10],
      ['Mesin Bending CNC 3-axis', 'MESIN', 1_250_000_000, 12],
      ['Mesin Plating Line A', 'MESIN', 940_000_000, 10],
      ['Gudang Surabaya — Bangunan', 'BANGUNAN', 3_600_000_000, 25],
      ['Server Dell R750', 'IT', 96_000_000, 4],
      ['Laptop Sales (12 unit)', 'IT', 132_000_000, 3],
      ['Generator 500 kVA', 'MESIN', 380_000_000, 15],
    ]
    for (let i = 0; i < assets.length; i++) {
      const [name, cat, cost, life] = assets[i] as [string, string, number, number]
      const acquired = new Date()
      acquired.setMonth(acquired.getMonth() - ctx.int(6, 40))
      const accumulated = Math.round(cost / (life * 12) * ctx.int(6, 40))
      rows.push(
        makeDoc(ctx, {
          id: `FAS-${6000 + i}`,
          docNumber: docNumber('FA', acquired.toISOString().slice(0, 10), i + 1),
          docDate: acquired.toISOString().slice(0, 10),
          status: 'APPROVED',
          companyId: FINANCE_COMPANY,
          amount: cost,
          description: `Aset ${name}`,
          createdBy: 'Hendra Wibowo',
          extra: { name, category: cat, usefulLife: life, accumulated, bookValue: cost - accumulated, method: 'Garis Lurus' },
        }),
      )
    }
    return rows as never[]
  },
}

/* ── Budget ─────────────────────────────────────────────────────────── */

const budget: DocTypeDef = {
  key: 'budget',
  module: 'finance',
  title: { id: 'Anggaran GL', en: 'GL Budgets' },
  singular: { id: 'Anggaran', en: 'Budget' },
  numberPrefix: 'BG',
  permissionBase: 'finance.budget',
  icon: 'piggy',
  routePath: 'finance/budgets',
  resource: 'finance/budgets',
  columns: [
    { key: 'docNumber', label: { id: 'Kode', en: 'Code' }, type: 'text' },
    { key: 'meta.period', label: { id: 'Periode', en: 'Period' }, type: 'period' },
    { key: 'meta.accountName', label: { id: 'Akun', en: 'Account' }, type: 'text' },
    { key: 'amount', label: { id: 'Anggaran', en: 'Budget' }, type: 'money' },
    { key: 'meta.actual', label: { id: 'Realisasi', en: 'Actual' }, type: 'money' },
    { key: 'meta.variance', label: { id: 'Selisih', en: 'Variance' }, type: 'percent' },
    { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
  ],
  form: {
    fields: [
      { key: 'meta.period', label: { id: 'Periode', en: 'Period' }, type: 'period', required: true },
      { key: 'meta.accountCode', label: { id: 'Akun', en: 'Account' }, type: 'searchselect', required: true, optionSource: 'accounts' },
      { key: 'amount', label: { id: 'Nilai Anggaran', en: 'Budget Amount' }, type: 'money', required: true },
    ],
  },
  actions: [
    { key: 'submit', label: { id: 'Ajukan', en: 'Submit' }, permission: 'finance.budget.create', fromStatuses: ['DRAFT'], toStatus: 'SUBMITTED', endpoint: '/finance/budgets/{id}/submit', variant: 'primary' },
    { key: 'approve', label: { id: 'Setujui', en: 'Approve' }, permission: 'finance.budget.approve', fromStatuses: ['SUBMITTED'], toStatus: 'APPROVED', endpoint: '/finance/budgets/{id}/approve', variant: 'primary' },
  ],
  seed: (ctx) => {
    const rows = []
    const expenseAccounts = (ctx.db.accounts as { code: string; name: { id: string }; type: string; isPostable: boolean }[]).filter((a) => a.type === 'Beban' && a.isPostable).map((a) => ({ code: a.code, name: a.name.id }))
    const period = new Date().toISOString().slice(0, 7)
    for (let i = 0; i < expenseAccounts.length; i++) {
      const acc = expenseAccounts[i]
      const amount = ctx.intStep(5_000_000, 85_000_000, 500_000)
      const actual = Math.round(amount * (0.4 + ctx.rng() * 0.8))
      rows.push(
        makeDoc(ctx, {
          id: `BGT-${7000 + i}`,
          docNumber: docNumber('BG', `${period}-01`, i + 1),
          docDate: `${period}-01`,
          status: ctx.weighted([['APPROVED', 80], ['SUBMITTED', 10], ['DRAFT', 10]]),
          companyId: FINANCE_COMPANY,
          amount,
          description: `Anggaran ${acc.name} ${period}`,
          createdBy: 'Hendra Wibowo',
          extra: { period, accountCode: acc.code, accountName: acc.name, actual, variance: Math.round((actual / amount) * 1000) / 10 },
        }),
      )
    }
    return rows as never[]
  },
}

/* ── Exports ─────────────────────────────────────────────────────────── */

export const financeDocs: DocTypeDef[] = [journal, arInvoice, apBill, receipt, payment, fixedAsset, budget]

export function financeDocByKey(key: string): DocTypeDef | undefined {
  return financeDocs.find((d) => d.key === key)
}
