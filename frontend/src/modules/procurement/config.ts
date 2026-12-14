/**
 * Averro Procurement — document configuration (Stage 3 PRC).
 * P2P flow: Requisition → RFQ → PO → Goods Receipt → AP Bill (finance) → Payment.
 */
import type { DocTypeDef } from '@/types'
import { dateWithin, docNumber, makeDoc, taxLine } from '../shared-seeds'

const COMPANY = 'COM-MJS'

const STATUS_WEIGHTS: [string, number][] = [
  ['DRAFT', 14], ['PENDING_APPROVAL', 6], ['APPROVED', 8], ['IN_PROGRESS', 26], ['COMPLETED', 34], ['REJECTED', 4], ['CANCELLED', 6],
]

const requisition: DocTypeDef = {
  key: 'requisition',
  module: 'procurement',
  title: { id: 'Permintaan Pembelian', en: 'Purchase Requisitions' },
  singular: { id: 'Permintaan', en: 'Requisition' },
  numberPrefix: 'PR',
  permissionBase: 'procurement.requisition',
  icon: 'clipboard',
  routePath: 'procurement/requisitions',
  resource: 'procurement/requisitions',
  columns: [
    { key: 'docNumber', label: { id: 'Nomor PR', en: 'PR No.' }, type: 'text' },
    { key: 'docDate', label: { id: 'Tanggal', en: 'Date' }, type: 'date' },
    { key: 'meta.requester', label: { id: 'Pemohon', en: 'Requester' }, type: 'text' },
    { key: 'meta.department', label: { id: 'Departemen', en: 'Department' }, type: 'text' },
    { key: 'meta.budgetCheck', label: { id: 'Cek Anggaran', en: 'Budget Check' }, type: 'pill', pills: {
      PASS: { class: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' },
      WARNING: { class: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' },
    } },
    { key: 'amount', label: { id: 'Estimasi', en: 'Estimate' }, type: 'money' },
    { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
  ],
  filters: [{ key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' }],
  form: {
    fields: [
      { key: 'meta.department', label: { id: 'Departemen', en: 'Department' }, type: 'select', required: true, options: [
        { value: 'DEP-PRD', label: { id: 'Produksi', en: 'Production' } },
        { value: 'DEP-INV', label: { id: 'Gudang & Logistik', en: 'Warehouse' } },
        { value: 'DEP-PRC', label: { id: 'Pengadaan', en: 'Procurement' } },
        { value: 'DEP-SLS', label: { id: 'Penjualan', en: 'Sales' } },
        { value: 'DEP-IT', label: { id: 'IT', en: 'IT' } },
      ] },
      { key: 'docDate', label: { id: 'Tanggal Kebutuhan', en: 'Need Date' }, type: 'date', required: true },
      { key: 'description', label: { id: 'Justifikasi', en: 'Justification' }, type: 'textarea', required: true, colSpan: 2 },
    ],
    lines: {
      label: { id: 'Item Diminta', en: 'Requested Items' },
      min: 1,
      columns: [
        { key: 'itemCode', label: { id: 'Item', en: 'Item' }, type: 'searchselect', required: true, optionSource: 'items' },
        { key: 'qty', label: { id: 'Qty', en: 'Qty' }, type: 'qty', required: true },
        { key: 'price', label: { id: 'Estimasi Harga', en: 'Est. Price' }, type: 'money', required: true },
      ],
    },
  },
  actions: [
    { key: 'submit', label: { id: 'Ajukan', en: 'Submit' }, permission: 'procurement.requisition.create', fromStatuses: ['DRAFT', 'REJECTED'], toStatus: 'PENDING_APPROVAL', variant: 'primary', endpoint: '/procurement/requisitions/{id}/submit' },
    { key: 'approve', label: { id: 'Setujui', en: 'Approve' }, permission: 'procurement.requisition.approve', fromStatuses: ['PENDING_APPROVAL'], toStatus: 'APPROVED', variant: 'primary', endpoint: '/procurement/requisitions/{id}/approve' },
    { key: 'reject', label: { id: 'Tolak', en: 'Reject' }, permission: 'procurement.requisition.approve', fromStatuses: ['PENDING_APPROVAL'], toStatus: 'REJECTED', variant: 'outline', confirm: { title: { id: 'Tolak Permintaan', en: 'Reject Requisition' }, body: { id: 'Kembalikan ke pemohon dengan alasan.', en: 'Return to requester with a reason.' }, reason: true }, endpoint: '/procurement/requisitions/{id}/reject' },
    { key: 'cancel', label: { id: 'Batalkan', en: 'Cancel' }, permission: 'procurement.requisition.create', fromStatuses: ['DRAFT', 'APPROVED'], toStatus: 'CANCELLED', variant: 'ghost', confirm: { title: { id: 'Batalkan', en: 'Cancel' }, body: { id: 'PR dibatalkan; PO turunan tidak dibuat.', en: 'PR cancelled; no downstream PO.' } }, endpoint: '/procurement/requisitions/{id}/cancel' },
  ],
  seed: (ctx) => {
    const rows = []
    const names = ['Ratna Sari', 'Rudi Hartono', 'Bambang Iriawan', 'Maya Anggraini', 'Fajar Ramadhan']
    const items = ctx.db.items as { code: string; name: string; uom: string; cost: number }[]
    for (let i = 0; i < 26; i++) {
      const status = ctx.weighted(STATUS_WEIGHTS)
      const date = dateWithin(ctx, 65)
      const lines = Array.from({ length: ctx.int(1, 4) }, () => {
        const it = ctx.pick(items)
        return { itemCode: it.code, itemName: it.name, qty: ctx.int(2, 60), uom: it.uom, price: it.cost, dpp: 0, vat: 0, total: 0 }
      })
      lines.forEach((l) => {
        l.dpp = l.qty * l.price
        l.total = l.dpp
      })
      const amount = lines.reduce((s, l) => s + l.total, 0)
      rows.push(
        makeDoc(ctx, {
          id: `REQ-${100 + i}`,
          docNumber: docNumber('PR', date, i + 1),
          docDate: date,
          status,
          companyId: COMPANY,
          amount,
          description: ctx.pick(['Restock bulanan', 'Kebutuhan produksi mingguan', 'Penggantian sparepart', 'Perlengkapan kantor', 'Bahan kemasan tambahan']),
          lines,
          createdBy: ctx.pick(names),
          extra: { requester: ctx.pick(names), department: ctx.pick(['DEP-PRD', 'DEP-INV', 'DEP-PRC', 'DEP-SLS', 'DEP-IT']), budgetCheck: ctx.weighted([['PASS', 85], ['WARNING', 15]]) },
        }),
      )
    }
    return rows as never[]
  },
}

const rfq: DocTypeDef = {
  key: 'rfq',
  module: 'procurement',
  title: { id: 'Permintaan Penawaran (RFQ)', en: 'Requests for Quotation' },
  singular: { id: 'RFQ', en: 'RFQ' },
  numberPrefix: 'RQ',
  permissionBase: 'procurement.rfq',
  icon: 'file',
  routePath: 'procurement/rfqs',
  resource: 'procurement/rfqs',
  columns: [
    { key: 'docNumber', label: { id: 'Nomor RFQ', en: 'RFQ No.' }, type: 'text' },
    { key: 'docDate', label: { id: 'Tanggal', en: 'Date' }, type: 'date' },
    { key: 'meta.dueDate', label: { id: 'Batas Penawaran', en: 'Bid Due' }, type: 'date' },
    { key: 'meta.responses', label: { id: 'Penawaran', en: 'Bids' }, type: 'number' },
    { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
  ],
  form: {
    fields: [
      { key: 'docDate', label: { id: 'Tanggal RFQ', en: 'RFQ Date' }, type: 'date', required: true },
      { key: 'meta.dueDate', label: { id: 'Batas Penawaran', en: 'Bid Due' }, type: 'date', required: true },
      { key: 'description', label: { id: 'Instruksi ke Vendor', en: 'Instructions to Vendors' }, type: 'textarea', colSpan: 2 },
    ],
    lines: {
      label: { id: 'Item Ditenderkan', en: 'Items Tendered' },
      min: 1,
      columns: [
        { key: 'itemCode', label: { id: 'Item', en: 'Item' }, type: 'searchselect', required: true, optionSource: 'items' },
        { key: 'qty', label: { id: 'Qty', en: 'Qty' }, type: 'qty', required: true },
      ],
    },
  },
  actions: [
    { key: 'submit', label: { id: 'Kirim ke Vendor', en: 'Send to Vendors' }, permission: 'procurement.rfq.create', fromStatuses: ['DRAFT'], toStatus: 'PENDING_APPROVAL', variant: 'primary', endpoint: '/procurement/rfqs/{id}/submit' },
    { key: 'approve', label: { id: 'Tetapkan Pemenang', en: 'Award' }, permission: 'procurement.rfq.create', fromStatuses: ['PENDING_APPROVAL'], toStatus: 'COMPLETED', variant: 'primary', confirm: { title: { id: 'Tetapkan pemenang', en: 'Award winner' }, body: { id: 'Penawaran terpilih menjadi PO turunan.', en: 'The winning bid becomes a downstream PO.' } }, endpoint: '/procurement/rfqs/{id}/approve' },
    { key: 'cancel', label: { id: 'Batal', en: 'Cancel' }, permission: 'procurement.rfq.create', fromStatuses: ['DRAFT', 'PENDING_APPROVAL'], toStatus: 'CANCELLED', variant: 'ghost', endpoint: '/procurement/rfqs/{id}/cancel' },
  ],
  seed: (ctx) => {
    const rows = []
    for (let i = 0; i < 14; i++) {
      const status = ctx.weighted([['DRAFT', 20], ['PENDING_APPROVAL', 25], ['COMPLETED', 45], ['CANCELLED', 10]])
      const date = dateWithin(ctx, 60)
      rows.push(
        makeDoc(ctx, {
          id: `RFQ-${200 + i}`,
          docNumber: docNumber('RQ', date, i + 1),
          docDate: date,
          status,
          companyId: COMPANY,
          amount: ctx.intStep(4_000_000, 96_000_000, 500_000),
          description: 'Tender pengadaan rutin',
          lines: [],
          createdBy: 'Ratna Sari',
          extra: { dueDate: date, responses: ctx.int(1, 5), lowestBid: 0, vendors: ctx.int(2, 5) },
        }),
      )
    }
    return rows as never[]
  },
}

const po: DocTypeDef = {
  key: 'po',
  module: 'procurement',
  title: { id: 'Purchase Order', en: 'Purchase Orders' },
  singular: { id: 'PO', en: 'PO' },
  numberPrefix: 'PO',
  permissionBase: 'procurement.po',
  icon: 'package',
  routePath: 'procurement/purchase-orders',
  resource: 'procurement/purchase-orders',
  columns: [
    { key: 'docNumber', label: { id: 'Nomor PO', en: 'PO No.' }, type: 'text' },
    { key: 'docDate', label: { id: 'Tanggal', en: 'Date' }, type: 'date' },
    { key: 'counterparty.name', label: { id: 'Pemasok', en: 'Vendor' }, type: 'text' },
    { key: 'meta.received', label: { id: 'Diterima', en: 'Received' }, type: 'percent' },
    { key: 'amount', label: { id: 'Nilai', en: 'Value' }, type: 'money' },
    { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
  ],
  filters: [
    { key: 'vendorId', label: { id: 'Pemasok', en: 'Vendor' }, type: 'select' },
    { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
  ],
  form: {
    fields: [
      { key: 'counterpartyId', label: { id: 'Pemasok', en: 'Vendor' }, type: 'searchselect', required: true, optionSource: 'vendors' },
      { key: 'docDate', label: { id: 'Tanggal PO', en: 'PO Date' }, type: 'date', required: true },
      { key: 'meta.prRef', label: { id: 'Ref. PR', en: 'PR Ref' }, type: 'text' },
      { key: 'description', label: { id: 'Syarat & Catatan', en: 'Terms & Notes' }, type: 'textarea', colSpan: 2 },
    ],
    lines: {
      label: { id: 'Item PO', en: 'PO Lines' },
      min: 1,
      columns: [
        { key: 'itemCode', label: { id: 'Item', en: 'Item' }, type: 'searchselect', required: true, optionSource: 'items' },
        { key: 'qty', label: { id: 'Qty', en: 'Qty' }, type: 'qty', required: true },
        { key: 'price', label: { id: 'Harga', en: 'Price' }, type: 'money', required: true },
        { key: 'dpp', label: { id: 'DPP', en: 'Base' }, type: 'money' },
        { key: 'vat', label: { id: 'PPN', en: 'VAT' }, type: 'money' },
      ],
    },
  },
  actions: [
    { key: 'submit', label: { id: 'Ajukan PO', en: 'Submit PO' }, permission: 'procurement.po.create', fromStatuses: ['DRAFT', 'REJECTED'], toStatus: 'PENDING_APPROVAL', variant: 'primary', endpoint: '/procurement/purchase-orders/{id}/submit' },
    { key: 'approve', label: { id: 'Setujui PO', en: 'Approve PO' }, permission: 'procurement.po.approve', fromStatuses: ['PENDING_APPROVAL'], toStatus: 'APPROVED', variant: 'primary', endpoint: '/procurement/purchase-orders/{id}/approve' },
    { key: 'complete', label: { id: 'Tutup PO', en: 'Close PO' }, permission: 'procurement.po.approve', fromStatuses: ['IN_PROGRESS'], toStatus: 'COMPLETED', variant: 'outline', endpoint: '/procurement/purchase-orders/{id}/complete' },
    { key: 'void', label: { id: 'Batalkan PO', en: 'Void PO' }, permission: 'procurement.po.void', fromStatuses: ['APPROVED', 'DRAFT', 'IN_PROGRESS'], toStatus: 'CANCELLED', variant: 'danger', confirm: { title: { id: 'Batalkan PO', en: 'Void PO' }, body: { id: 'PO dibatalkan dengan cascade terkontrol; jurnal komitmen (bila ada) dibalik.', en: 'PO cancelled with controlled cascade; commitment journal (if any) reversed.' }, reason: true }, endpoint: '/procurement/purchase-orders/{id}/void' },
  ],
  seed: (ctx) => {
    const rows = []
    const vens = ctx.db.vendors as { id: string; name: string }[]
    const items = ctx.db.items as { code: string; name: string; uom: string; cost: number }[]
    for (let i = 0; i < 38; i++) {
      const status = ctx.weighted(STATUS_WEIGHTS)
      const date = dateWithin(ctx, 70)
      const vendor = ctx.pick(vens)
      const lines = Array.from({ length: ctx.int(1, 5) }, () => {
        const it = ctx.pick(items)
        return taxLine(it.code, it.name, ctx.int(5, 240), Math.round(it.cost * (0.94 + ctx.rng() * 0.14)), it.uom)
      })
      rows.push(
        makeDoc(ctx, {
          id: `PO-${300 + i}`,
          docNumber: docNumber('PO', date, i + 1),
          docDate: date,
          status,
          companyId: COMPANY,
          amount: lines.reduce((s, l) => s + Number(l.total), 0),
          description: 'Pembelian rutin per PO',
          counterparty: { id: vendor.id, name: vendor.name },
          lines,
          createdBy: 'Ratna Sari',
          extra: { vendorId: vendor.id, prRef: `PR-202612-${String(ctx.int(10, 26)).padStart(4, '0')}`, received: ctx.weighted([[0, 30], [35, 15], [60, 10], [100, 45]]) },
        }),
      )
    }
    return rows as never[]
  },
}

const grn: DocTypeDef = {
  key: 'grn',
  module: 'procurement',
  title: { id: 'Penerimaan Barang (GRN)', en: 'Goods Receipts' },
  singular: { id: 'Penerimaan', en: 'Goods Receipt' },
  numberPrefix: 'GR',
  permissionBase: 'procurement.grn',
  icon: 'packageSearch',
  routePath: 'procurement/goods-receipts',
  resource: 'procurement/goods-receipts',
  columns: [
    { key: 'docNumber', label: { id: 'Nomor GRN', en: 'GRN No.' }, type: 'text' },
    { key: 'docDate', label: { id: 'Tanggal Terima', en: 'Receipt Date' }, type: 'date' },
    { key: 'counterparty.name', label: { id: 'Pemasok', en: 'Vendor' }, type: 'text' },
    { key: 'warehouseId', label: { id: 'Gudang', en: 'Warehouse' }, type: 'text' },
    { key: 'meta.qc', label: { id: 'QC', en: 'QC' }, type: 'pill', pills: {
      RELEASED: { class: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' },
      PENDING: { class: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' },
      REJECTED: { class: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300' },
    } },
    { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
  ],
  form: {
    fields: [
      { key: 'meta.poRef', label: { id: 'Nomor PO', en: 'PO No.' }, type: 'text', required: true },
      { key: 'counterpartyId', label: { id: 'Pemasok', en: 'Vendor' }, type: 'searchselect', required: true, optionSource: 'vendors' },
      { key: 'warehouseId', label: { id: 'Gudang Tujuan', en: 'Destination Warehouse' }, type: 'searchselect', required: true, optionSource: 'warehouses' },
      { key: 'docDate', label: { id: 'Tanggal Terima', en: 'Receipt Date' }, type: 'date', required: true },
    ],
    lines: {
      label: { id: 'Item Diterima', en: 'Items Received' },
      min: 1,
      columns: [
        { key: 'itemCode', label: { id: 'Item', en: 'Item' }, type: 'searchselect', required: true, optionSource: 'items' },
        { key: 'qty', label: { id: 'Qty Diterima', en: 'Qty Received' }, type: 'qty', required: true },
        { key: 'qtyOrdered', label: { id: 'Qty Dipesan', en: 'Qty Ordered' }, type: 'qty' },
        { key: 'qcResult', label: { id: 'QC', en: 'QC' }, type: 'select', options: [
          { value: 'RELEASED', label: { id: 'Lolos', en: 'Released' } },
          { value: 'PENDING', label: { id: 'Menunggu Inspeksi', en: 'Pending' } },
          { value: 'REJECTED', label: { id: 'Ditolak', en: 'Rejected' } },
        ] },
      ],
    },
  },
  actions: [
    { key: 'submit', label: { id: 'Ajukan', en: 'Submit' }, permission: 'procurement.grn.create', fromStatuses: ['DRAFT'], toStatus: 'PENDING_APPROVAL', variant: 'primary', endpoint: '/procurement/goods-receipts/{id}/submit' },
    { key: 'approve', label: { id: 'Konfirmasi Terima', en: 'Confirm Receipt' }, permission: 'procurement.grn.inspect', fromStatuses: ['PENDING_APPROVAL'], toStatus: 'POSTED', variant: 'primary', confirm: { title: { id: 'Posting Penerimaan', en: 'Post Receipt' }, body: { id: 'Peristiwa #5: Dr Persediaan / Cr GR-IR (akrual penerimaan) — pola dua tahap ADR-034.', en: 'Event #5: Dr Inventory / Cr GR/IR — two-stage pattern ADR-034.' } }, endpoint: '/procurement/goods-receipts/{id}/approve' },
  ],
  seed: (ctx) => {
    const rows = []
    const vens = ctx.db.vendors as { id: string; name: string }[]
    const whs = ctx.db.warehouses as { id: string; name: string }[]
    const items = ctx.db.items as { code: string; name: string; uom: string }[]
    for (let i = 0; i < 32; i++) {
      const status = ctx.weighted([['DRAFT', 10], ['PENDING_APPROVAL', 8], ['POSTED', 70], ['CANCELLED', 6], ['IN_PROGRESS', 6]])
      const date = dateWithin(ctx, 60)
      const vendor = ctx.pick(vens)
      const wh = ctx.pick(whs)
      const lines = Array.from({ length: ctx.int(1, 4) }, () => {
        const it = ctx.pick(items)
        const ordered = ctx.int(10, 200)
        const received = ordered + ctx.weighted([[0, 80], [Math.round(ordered * 0.05), 15], [-Math.round(ordered * 0.1), 5]])
        return { itemCode: it.code, itemName: it.name, qty: received, qtyOrdered: ordered, uom: it.uom, qcResult: ctx.weighted([['RELEASED', 86], ['PENDING', 9], ['REJECTED', 5]]) }
      })
      rows.push(
        makeDoc(ctx, {
          id: `GRN-${400 + i}`,
          docNumber: docNumber('GR', date, i + 1),
          docDate: date,
          status,
          companyId: COMPANY,
          amount: lines.reduce((s, l) => s + l.qty * 100_000, 0),
          description: 'Penerimaan barang sesuai PO',
          counterparty: { id: vendor.id, name: vendor.name },
          lines,
          warehouseId: wh.id,
          createdBy: ctx.pick(['Rudi Hartono', 'Eko Nugroho', 'Agus Prasetyo']),
          extra: { poRef: `PO-202612-${String(ctx.int(10, 40)).padStart(4, '0')}`, qc: lines.every((l) => l.qcResult === 'RELEASED') ? 'RELEASED' : 'PENDING' },
        }),
      )
    }
    return rows as never[]
  },
}

const vendorEval: DocTypeDef = {
  key: 'vendor-evaluation',
  module: 'procurement',
  title: { id: 'Evaluasi Pemasok', en: 'Vendor Evaluations' },
  singular: { id: 'Evaluasi', en: 'Evaluation' },
  numberPrefix: 'VE',
  permissionBase: 'procurement.vendor',
  icon: 'star',
  routePath: 'procurement/vendor-evaluations',
  resource: 'procurement/vendor-evaluations',
  columns: [
    { key: 'docNumber', label: { id: 'Nomor', en: 'No.' }, type: 'text' },
    { key: 'docDate', label: { id: 'Periode', en: 'Period' }, type: 'period' },
    { key: 'counterparty.name', label: { id: 'Pemasok', en: 'Vendor' }, type: 'text' },
    { key: 'meta.score', label: { id: 'Skor', en: 'Score' }, type: 'percent' },
    { key: 'meta.grade', label: { id: 'Grade', en: 'Grade' }, type: 'pill', pills: {
      A: { class: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' },
      B: { class: 'bg-primary-100 text-primary-800 dark:bg-primary-950 dark:text-primary-300' },
      C: { class: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' },
      D: { class: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300' },
    } },
    { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
  ],
  form: {
    fields: [
      { key: 'counterpartyId', label: { id: 'Pemasok', en: 'Vendor' }, type: 'searchselect', required: true, optionSource: 'vendors' },
      { key: 'meta.period', label: { id: 'Periode Evaluasi', en: 'Evaluation Period' }, type: 'period', required: true },
    ],
  },
  actions: [
    { key: 'submit', label: { id: 'Ajukan', en: 'Submit' }, permission: 'procurement.vendor.evaluate', fromStatuses: ['DRAFT'], toStatus: 'APPROVED', variant: 'primary', endpoint: '/procurement/vendor-evaluations/{id}/submit' },
  ],
  editableStatuses: ['DRAFT'],
  seed: (ctx) => {
    const rows = []
    const vens = ctx.db.vendors as { id: string; name: string }[]
    const period = new Date()
    period.setMonth(period.getMonth() - 1)
    for (let i = 0; i < 8; i++) {
      const vendor = vens[i % vens.length]
      const score = ctx.int(62, 96)
      rows.push(
        makeDoc(ctx, {
          id: `VEV-${500 + i}`,
          docNumber: docNumber('VE', `${period.getFullYear()}-${String(period.getMonth() + 1).padStart(2, '0')}-01`, i + 1),
          docDate: `${period.getFullYear()}-${String(period.getMonth() + 1).padStart(2, '0')}-01`,
          status: ctx.weighted([['APPROVED', 80], ['DRAFT', 20]]),
          companyId: COMPANY,
          amount: 0,
          description: `Evaluasi kuartalan ${vendor.name}`,
          counterparty: { id: vendor.id, name: vendor.name },
          lines: [],
          createdBy: 'Ratna Sari',
          extra: { period: `${period.getFullYear()}-${String(period.getMonth() + 1).padStart(2, '0')}`, score, grade: score >= 90 ? 'A' : score >= 80 ? 'B' : score >= 70 ? 'C' : 'D', onTime: ctx.int(75, 100), quality: ctx.int(80, 100), price: ctx.int(70, 98) },
        }),
      )
    }
    return rows as never[]
  },
}

const rtn: DocTypeDef = {
  key: 'purchase-return',
  module: 'procurement',
  title: { id: 'Retur Pembelian (RTV)', en: 'Purchase Returns' },
  singular: { id: 'Retur', en: 'Return' },
  numberPrefix: 'RT',
  permissionBase: 'procurement.return',
  icon: 'undo',
  routePath: 'procurement/returns',
  resource: 'procurement/returns',
  columns: [
    { key: 'docNumber', label: { id: 'Nomor RTV', en: 'RTV No.' }, type: 'text' },
    { key: 'docDate', label: { id: 'Tanggal', en: 'Date' }, type: 'date' },
    { key: 'counterparty.name', label: { id: 'Pemasok', en: 'Vendor' }, type: 'text' },
    { key: 'meta.reason', label: { id: 'Alasan', en: 'Reason' }, type: 'text' },
    { key: 'amount', label: { id: 'Nilai Retur', en: 'Value' }, type: 'money' },
    { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
  ],
  form: {
    fields: [
      { key: 'counterpartyId', label: { id: 'Pemasok', en: 'Vendor' }, type: 'searchselect', required: true, optionSource: 'vendors' },
      { key: 'docDate', label: { id: 'Tanggal Retur', en: 'Return Date' }, type: 'date', required: true },
      { key: 'meta.reason', label: { id: 'Alasan Retur', en: 'Return Reason' }, type: 'select', required: true, options: [
        { value: 'RUSAK', label: { id: 'Barang rusak', en: 'Damaged goods' } },
        { value: 'SALAH_KIRIM', label: { id: 'Salah kirim', en: 'Wrong delivery' } },
        { value: 'KELEBIHAN', label: { id: 'Kelebihan kirim', en: 'Over-delivery' } },
        { value: 'KEDALUWARSA', label: { id: 'Kedaluwarsa', en: 'Expired' } },
      ] },
    ],
    lines: {
      label: { id: 'Item Diretur', en: 'Returned Items' },
      min: 1,
      columns: [
        { key: 'itemCode', label: { id: 'Item', en: 'Item' }, type: 'searchselect', required: true, optionSource: 'items' },
        { key: 'qty', label: { id: 'Qty', en: 'Qty' }, type: 'qty', required: true },
        { key: 'price', label: { id: 'Nilai/Unit', en: 'Value/Unit' }, type: 'money', required: true },
      ],
    },
  },
  actions: [
    { key: 'submit', label: { id: 'Ajukan', en: 'Submit' }, permission: 'procurement.return.create', fromStatuses: ['DRAFT'], toStatus: 'PENDING_APPROVAL', variant: 'primary', endpoint: '/procurement/returns/{id}/submit' },
    { key: 'approve', label: { id: 'Setujui', en: 'Approve' }, permission: 'procurement.return.create', fromStatuses: ['PENDING_APPROVAL'], toStatus: 'APPROVED', variant: 'primary', endpoint: '/procurement/returns/{id}/approve' },
    { key: 'post', label: { id: 'Posting', en: 'Post' }, permission: 'procurement.return.create', fromStatuses: ['APPROVED'], toStatus: 'POSTED', variant: 'outline', confirm: { title: { id: 'Posting Retur', en: 'Post Return' }, body: { id: 'Peristiwa #10: Nota Debit Pemasok — koreksi utang & PPN masukan.', en: 'Event #10: Vendor Debit Note — corrects AP & input VAT.' } }, endpoint: '/procurement/returns/{id}/post' },
  ],
  seed: (ctx) => {
    const rows = []
    const vens = ctx.db.vendors as { id: string; name: string }[]
    const items = ctx.db.items as { code: string; name: string; cost: number }[]
    for (let i = 0; i < 10; i++) {
      const status = ctx.weighted([['DRAFT', 20], ['PENDING_APPROVAL', 15], ['APPROVED', 15], ['POSTED', 45], ['CANCELLED', 5]])
      const date = dateWithin(ctx, 50)
      const vendor = ctx.pick(vens)
      const lines = Array.from({ length: ctx.int(1, 3) }, () => {
        const it = ctx.pick(items)
        return { itemCode: it.code, itemName: it.name, qty: ctx.int(1, 25), price: it.cost }
      })
      rows.push(
        makeDoc(ctx, {
          id: `RTV-${600 + i}`,
          docNumber: docNumber('RT', date, i + 1),
          docDate: date,
          status,
          companyId: COMPANY,
          amount: lines.reduce((s, l) => s + l.qty * l.price, 0),
          description: 'Retur pembelian',
          counterparty: { id: vendor.id, name: vendor.name },
          lines,
          createdBy: 'Rudi Hartono',
          extra: { reason: ctx.pick(['RUSAK', 'SALAH_KIRIM', 'KELEBIHAN', 'KEDALUWARSA']) },
        }),
      )
    }
    return rows as never[]
  },
}

export const procurementDocs: DocTypeDef[] = [requisition, rfq, po, grn, vendorEval, rtn]
