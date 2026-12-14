/**
 * Averro Inventory — document configuration (Stage 3 INV).
 * Warehouse operations: transfer, adjustment, goods issue, stock opname,
 * landed cost. Valuation FIFO/WAC, lot/serial flags carried on items.
 */
import type { DocTypeDef } from '@/types'
import { dateWithin, docNumber, makeDoc } from '../shared-seeds'

const COMPANY = 'COM-MJS'

const transfer: DocTypeDef = {
  key: 'stock-transfer',
  module: 'inventory',
  title: { id: 'Transfer Gudang', en: 'Stock Transfers' },
  singular: { id: 'Transfer', en: 'Transfer' },
  numberPrefix: 'IT',
  permissionBase: 'inventory.transfer',
  icon: 'gitBranch',
  routePath: 'inventory/transfers',
  resource: 'inventory/transfers',
  columns: [
    { key: 'docNumber', label: { id: 'Nomor', en: 'No.' }, type: 'text' },
    { key: 'docDate', label: { id: 'Tanggal', en: 'Date' }, type: 'date' },
    { key: 'warehouseId', label: { id: 'Dari Gudang', en: 'From Warehouse' }, type: 'text' },
    { key: 'meta.toWarehouse', label: { id: 'Ke Gudang', en: 'To Warehouse' }, type: 'text' },
    { key: 'meta.lines', label: { id: 'Item', en: 'Items' }, type: 'number' },
    { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
  ],
  filters: [
    { key: 'warehouseId', label: { id: 'Gudang Asal', en: 'From Warehouse' }, type: 'select' },
    { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
  ],
  form: {
    fields: [
      { key: 'warehouseId', label: { id: 'Gudang Asal', en: 'From Warehouse' }, type: 'searchselect', required: true, optionSource: 'warehouses' },
      { key: 'meta.toWarehouse', label: { id: 'Gudang Tujuan', en: 'To Warehouse' }, type: 'searchselect', required: true, optionSource: 'warehouses' },
      { key: 'docDate', label: { id: 'Tanggal Transfer', en: 'Transfer Date' }, type: 'date', required: true },
      { key: 'description', label: { id: 'Catatan', en: 'Notes' }, type: 'textarea', colSpan: 2 },
    ],
    lines: {
      label: { id: 'Item Dipindahkan', en: 'Items Moved' },
      min: 1,
      columns: [
        { key: 'itemCode', label: { id: 'Item', en: 'Item' }, type: 'searchselect', required: true, optionSource: 'items' },
        { key: 'qty', label: { id: 'Qty', en: 'Qty' }, type: 'qty', required: true },
      ],
    },
  },
  actions: [
    { key: 'submit', label: { id: 'Ajukan', en: 'Submit' }, permission: 'inventory.transfer.create', fromStatuses: ['DRAFT'], toStatus: 'PENDING_APPROVAL', variant: 'primary', endpoint: '/inventory/transfers/{id}/submit' },
    { key: 'approve', label: { id: 'Kirim Barang', en: 'Approve & Dispatch' }, permission: 'inventory.transfer.approve', fromStatuses: ['PENDING_APPROVAL'], toStatus: 'POSTED', variant: 'primary', confirm: { title: { id: 'Posting Transfer', en: 'Post Transfer' }, body: { id: 'Stok keluar dari gudang asal dan masuk gudang tujuan pada tanggal efektif.', en: 'Stock leaves the source and lands at the destination on the effective date.' } }, endpoint: '/inventory/transfers/{id}/approve' },
    { key: 'cancel', label: { id: 'Batalkan', en: 'Cancel' }, permission: 'inventory.transfer.create', fromStatuses: ['DRAFT', 'PENDING_APPROVAL'], toStatus: 'CANCELLED', variant: 'ghost', endpoint: '/inventory/transfers/{id}/cancel' },
  ],
  seed: (ctx) => {
    const rows = []
    const whs = ctx.db.warehouses as { id: string; name: string }[]
    const items = ctx.db.items as { code: string; name: string; uom: string; cost: number }[]
    for (let i = 0; i < 18; i++) {
      const status = ctx.weighted([['DRAFT', 12], ['PENDING_APPROVAL', 8], ['POSTED', 66], ['CANCELLED', 14]])
      const date = dateWithin(ctx, 70)
      const from = ctx.pick(whs)
      let to = ctx.pick(whs)
      while (to.id === from.id) to = ctx.pick(whs)
      const lines = Array.from({ length: ctx.int(1, 3) }, () => {
        const it = ctx.pick(items)
        return { itemCode: it.code, itemName: it.name, qty: ctx.int(5, 120), uom: it.uom }
      })
      rows.push(
        makeDoc(ctx, {
          id: `TRF-${700 + i}`,
          docNumber: docNumber('IT', date, i + 1),
          docDate: date,
          status,
          companyId: COMPANY,
          amount: 0,
          description: 'Mutasi antar gudang',
          lines,
          warehouseId: from.id,
          createdBy: 'Rudi Hartono',
          extra: { toWarehouse: to.id, lines: lines.length },
        }),
      )
    }
    return rows as never[]
  },
}

const adjustment: DocTypeDef = {
  key: 'stock-adjustment',
  module: 'inventory',
  title: { id: 'Penyesuaian Stok', en: 'Stock Adjustments' },
  singular: { id: 'Penyesuaian', en: 'Adjustment' },
  numberPrefix: 'AD',
  permissionBase: 'inventory.adjustment',
  icon: 'gitBranch',
  routePath: 'inventory/adjustments',
  resource: 'inventory/adjustments',
  columns: [
    { key: 'docNumber', label: { id: 'Nomor', en: 'No.' }, type: 'text' },
    { key: 'docDate', label: { id: 'Tanggal', en: 'Date' }, type: 'date' },
    { key: 'warehouseId', label: { id: 'Gudang', en: 'Warehouse' }, type: 'text' },
    { key: 'meta.reason', label: { id: 'Alasan', en: 'Reason' }, type: 'text' },
    { key: 'amount', label: { id: 'Nilai Koreksi', en: 'Correction Value' }, type: 'money' },
    { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
  ],
  form: {
    fields: [
      { key: 'warehouseId', label: { id: 'Gudang', en: 'Warehouse' }, type: 'searchselect', required: true, optionSource: 'warehouses' },
      { key: 'docDate', label: { id: 'Tanggal', en: 'Date' }, type: 'date', required: true },
      { key: 'meta.reason', label: { id: 'Alasan', en: 'Reason' }, type: 'select', required: true, options: [
        { value: 'RUSAK', label: { id: 'Barang rusak', en: 'Damaged' } },
        { value: 'HILANG', label: { id: 'Kehilangan', en: 'Lost' } },
        { value: 'KEDALUWARSA', label: { id: 'Kedaluwarsa', en: 'Expired' } },
        { value: 'SELISIH_HITUNG', label: { id: 'Selisih hitung', en: 'Count variance' } },
      ] },
      { key: 'description', label: { id: 'Catatan', en: 'Notes' }, type: 'textarea', colSpan: 2 },
    ],
    lines: {
      label: { id: 'Item Disesuaikan', en: 'Adjusted Items' },
      min: 1,
      columns: [
        { key: 'itemCode', label: { id: 'Item', en: 'Item' }, type: 'searchselect', required: true, optionSource: 'items' },
        { key: 'qty', label: { id: 'Qty', en: 'Qty' }, type: 'number', required: true, help: { id: 'Negatif = pengurangan', en: 'Negative = write-down' } },
        { key: 'price', label: { id: 'Nilai/Unit', en: 'Value/Unit' }, type: 'money' },
      ],
    },
  },
  actions: [
    { key: 'submit', label: { id: 'Ajukan', en: 'Submit' }, permission: 'inventory.adjustment.create', fromStatuses: ['DRAFT'], toStatus: 'PENDING_APPROVAL', variant: 'primary', endpoint: '/inventory/adjustments/{id}/submit' },
    { key: 'approve', label: { id: 'Posting', en: 'Post' }, permission: 'inventory.adjustment.approve', fromStatuses: ['PENDING_APPROVAL'], toStatus: 'POSTED', variant: 'primary', confirm: { title: { id: 'Posting Penyesuaian', en: 'Post Adjustment' }, body: { id: 'Jurnal: Dr/Rc Persediaan sesuai arah koreksi — scrap dicatat ke beban (532).', en: 'Journal: Dr/Cr Inventory by direction — scrap charged to expense (532).' } }, endpoint: '/inventory/adjustments/{id}/approve' },
    { key: 'cancel', label: { id: 'Batalkan', en: 'Cancel' }, permission: 'inventory.adjustment.create', fromStatuses: ['DRAFT', 'PENDING_APPROVAL'], toStatus: 'CANCELLED', variant: 'ghost', endpoint: '/inventory/adjustments/{id}/cancel' },
  ],
  seed: (ctx) => {
    const rows = []
    const whs = ctx.db.warehouses as { id: string; name: string }[]
    const items = ctx.db.items as { code: string; name: string; uom: string; cost: number }[]
    for (let i = 0; i < 12; i++) {
      const status = ctx.weighted([['DRAFT', 12], ['PENDING_APPROVAL', 8], ['POSTED', 68], ['CANCELLED', 12]])
      const date = dateWithin(ctx, 75)
      const lines = Array.from({ length: ctx.int(1, 3) }, () => {
        const it = ctx.pick(items)
        const sign = ctx.weighted([[1, 45], [-1, 55]])
        return { itemCode: it.code, itemName: it.name, qty: sign * ctx.int(1, 24), uom: it.uom, price: it.cost }
      })
      rows.push(
        makeDoc(ctx, {
          id: `ADJ-${800 + i}`,
          docNumber: docNumber('AD', date, i + 1),
          docDate: date,
          status,
          companyId: COMPANY,
          amount: Math.abs(lines.reduce((s, l) => s + l.qty * l.price, 0)),
          description: 'Koreksi stok gudang',
          lines,
          warehouseId: ctx.pick(whs).id,
          createdBy: 'Eko Nugroho',
          extra: { reason: ctx.pick(['RUSAK', 'HILANG', 'KEDALUWARSA', 'SELISIH_HITUNG']) },
        }),
      )
    }
    return rows as never[]
  },
}

const goodsIssue: DocTypeDef = {
  key: 'goods-issue',
  module: 'inventory',
  title: { id: 'Pengeluaran Barang', en: 'Goods Issues' },
  singular: { id: 'Pengeluaran', en: 'Goods Issue' },
  numberPrefix: 'GI',
  permissionBase: 'inventory.issue',
  icon: 'package',
  routePath: 'inventory/goods-issues',
  resource: 'inventory/goods-issues',
  columns: [
    { key: 'docNumber', label: { id: 'Nomor', en: 'No.' }, type: 'text' },
    { key: 'docDate', label: { id: 'Tanggal', en: 'Date' }, type: 'date' },
    { key: 'warehouseId', label: { id: 'Gudang', en: 'Warehouse' }, type: 'text' },
    { key: 'meta.purpose', label: { id: 'Tujuan', en: 'Purpose' }, type: 'text' },
    { key: 'amount', label: { id: 'Nilai', en: 'Value' }, type: 'money' },
    { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
  ],
  form: {
    fields: [
      { key: 'warehouseId', label: { id: 'Gudang', en: 'Warehouse' }, type: 'searchselect', required: true, optionSource: 'warehouses' },
      { key: 'docDate', label: { id: 'Tanggal', en: 'Date' }, type: 'date', required: true },
      { key: 'meta.purpose', label: { id: 'Tujuan', en: 'Purpose' }, type: 'select', required: true, options: [
        { value: 'PRODUKSI', label: { id: 'Pemakaian produksi', en: 'Production use' } },
        { value: 'PEMELIHARAAN', label: { id: 'Pemeliharaan mesin', en: 'Machine maintenance' } },
        { value: 'SAMPLE', label: { id: 'Sampel gratis', en: 'Free sample' } },
        { value: 'KANTOR', label: { id: 'Perlengkapan kantor', en: 'Office supplies' } },
      ] },
      { key: 'description', label: { id: 'Catatan', en: 'Notes' }, type: 'textarea', colSpan: 2 },
    ],
    lines: {
      label: { id: 'Item Dikeluarkan', en: 'Items Issued' },
      min: 1,
      columns: [
        { key: 'itemCode', label: { id: 'Item', en: 'Item' }, type: 'searchselect', required: true, optionSource: 'items' },
        { key: 'qty', label: { id: 'Qty', en: 'Qty' }, type: 'qty', required: true },
        { key: 'price', label: { id: 'Nilai/Unit', en: 'Value/Unit' }, type: 'money' },
      ],
    },
  },
  actions: [
    { key: 'submit', label: { id: 'Ajukan', en: 'Submit' }, permission: 'inventory.issue.create', fromStatuses: ['DRAFT'], toStatus: 'PENDING_APPROVAL', variant: 'primary', endpoint: '/inventory/goods-issues/{id}/submit' },
    { key: 'approve', label: { id: 'Posting', en: 'Post' }, permission: 'inventory.issue.approve', fromStatuses: ['PENDING_APPROVAL'], toStatus: 'POSTED', variant: 'primary', confirm: { title: { id: 'Posting Pengeluaran', en: 'Post Issue' }, body: { id: 'Stok berkurang; pemakaian produksi menambah WIP (1133).', en: 'Stock decreases; production use adds WIP (1133).' } }, endpoint: '/inventory/goods-issues/{id}/approve' },
    { key: 'cancel', label: { id: 'Batalkan', en: 'Cancel' }, permission: 'inventory.issue.create', fromStatuses: ['DRAFT', 'PENDING_APPROVAL'], toStatus: 'CANCELLED', variant: 'ghost', endpoint: '/inventory/goods-issues/{id}/cancel' },
  ],
  seed: (ctx) => {
    const rows = []
    const whs = ctx.db.warehouses as { id: string; name: string }[]
    const items = ctx.db.items as { code: string; name: string; uom: string; cost: number }[]
    for (let i = 0; i < 20; i++) {
      const status = ctx.weighted([['DRAFT', 10], ['PENDING_APPROVAL', 6], ['POSTED', 76], ['CANCELLED', 8]])
      const date = dateWithin(ctx, 65)
      const lines = Array.from({ length: ctx.int(1, 4) }, () => {
        const it = ctx.pick(items)
        return { itemCode: it.code, itemName: it.name, qty: ctx.int(1, 40), uom: it.uom, price: it.cost }
      })
      rows.push(
        makeDoc(ctx, {
          id: `GIS-${900 + i}`,
          docNumber: docNumber('GI', date, i + 1),
          docDate: date,
          status,
          companyId: COMPANY,
          amount: lines.reduce((s, l) => s + l.qty * l.price, 0),
          description: 'Pengeluaran barang gudang',
          lines,
          warehouseId: ctx.pick(whs).id,
          createdBy: 'Agus Prasetyo',
          extra: { purpose: ctx.pick(['PRODUKSI', 'PEMELIHARAAN', 'SAMPLE', 'KANTOR']) },
        }),
      )
    }
    return rows as never[]
  },
}

const opname: DocTypeDef = {
  key: 'stock-opname',
  module: 'inventory',
  title: { id: 'Stock Opname', en: 'Stock Counts' },
  singular: { id: 'Opname', en: 'Stock Count' },
  numberPrefix: 'CN',
  permissionBase: 'inventory.opname',
  icon: 'clipboardCheck',
  routePath: 'inventory/stock-opnames',
  resource: 'inventory/stock-opnames',
  columns: [
    { key: 'docNumber', label: { id: 'Nomor', en: 'No.' }, type: 'text' },
    { key: 'docDate', label: { id: 'Tanggal', en: 'Date' }, type: 'date' },
    { key: 'warehouseId', label: { id: 'Gudang', en: 'Warehouse' }, type: 'text' },
    { key: 'meta.items', label: { id: 'Item Dihitung', en: 'Items Counted' }, type: 'number' },
    { key: 'meta.variance', label: { id: 'Selisih', en: 'Variance' }, type: 'number' },
    { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
  ],
  form: {
    fields: [
      { key: 'warehouseId', label: { id: 'Gudang', en: 'Warehouse' }, type: 'searchselect', required: true, optionSource: 'warehouses' },
      { key: 'docDate', label: { id: 'Tanggal Hitung', en: 'Count Date' }, type: 'date', required: true },
      { key: 'description', label: { id: 'Catatan', en: 'Notes' }, type: 'textarea', colSpan: 2 },
    ],
    lines: {
      label: { id: 'Hasil Hitung', en: 'Counted Items' },
      min: 1,
      columns: [
        { key: 'itemCode', label: { id: 'Item', en: 'Item' }, type: 'searchselect', required: true, optionSource: 'items' },
        { key: 'qty', label: { id: 'Qty Sistem', en: 'System Qty' }, type: 'qty', required: true },
        { key: 'qtyOrdered', label: { id: 'Qty Hitung', en: 'Counted Qty' }, type: 'qty' },
      ],
    },
  },
  actions: [
    { key: 'submit', label: { id: 'Ajukan Hasil', en: 'Submit Count' }, permission: 'inventory.opname.create', fromStatuses: ['DRAFT'], toStatus: 'PENDING_APPROVAL', variant: 'primary', endpoint: '/inventory/stock-opnames/{id}/submit' },
    { key: 'approve', label: { id: 'Rekonsiliasi', en: 'Reconcile' }, permission: 'inventory.opname.approve', fromStatuses: ['PENDING_APPROVAL'], toStatus: 'POSTED', variant: 'primary', confirm: { title: { id: 'Rekonsiliasi Opname', en: 'Reconcile Count' }, body: { id: 'Selisih dibuatkan penyesuaian otomatis; jurnal koreksi dijalankan di modul Keuangan.', en: 'Variances auto-generate an adjustment; correction journal runs in Finance.' } }, endpoint: '/inventory/stock-opnames/{id}/approve' },
    { key: 'cancel', label: { id: 'Batalkan', en: 'Cancel' }, permission: 'inventory.opname.create', fromStatuses: ['DRAFT', 'PENDING_APPROVAL'], toStatus: 'CANCELLED', variant: 'ghost', endpoint: '/inventory/stock-opnames/{id}/cancel' },
  ],
  seed: (ctx) => {
    const rows = []
    const whs = ctx.db.warehouses as { id: string; name: string }[]
    const items = ctx.db.items as { code: string; name: string; uom: string }[]
    for (let i = 0; i < 8; i++) {
      const status = ctx.weighted([['DRAFT', 20], ['PENDING_APPROVAL', 20], ['POSTED', 60]])
      const date = dateWithin(ctx, 55)
      const lines = Array.from({ length: ctx.int(4, 12) }, () => {
        const it = ctx.pick(items)
        const system = ctx.int(20, 400)
        const diff = ctx.weighted([[0, 70], [1, 18], [-2, 12]])
        return { itemCode: it.code, itemName: it.name, qty: system, qtyOrdered: system + diff, uom: it.uom }
      })
      rows.push(
        makeDoc(ctx, {
          id: `SO-${1000 + i}`,
          docNumber: docNumber('CN', date, i + 1),
          docDate: date,
          status,
          companyId: COMPANY,
          amount: 0,
          description: 'Stock opname berkala',
          lines,
          warehouseId: ctx.pick(whs).id,
          createdBy: 'Rudi Hartono',
          extra: { items: lines.length, variance: lines.reduce((s, l) => s + (l.qtyOrdered - l.qty), 0) },
        }),
      )
    }
    return rows as never[]
  },
}

const landedCost: DocTypeDef = {
  key: 'landed-cost',
  module: 'inventory',
  title: { id: 'Landed Cost', en: 'Landed Costs' },
  singular: { id: 'Landed Cost', en: 'Landed Cost' },
  numberPrefix: 'LC',
  permissionBase: 'inventory.landed_cost',
  icon: 'wallet',
  routePath: 'inventory/landed-costs',
  resource: 'inventory/landed-costs',
  columns: [
    { key: 'docNumber', label: { id: 'Nomor', en: 'No.' }, type: 'text' },
    { key: 'docDate', label: { id: 'Tanggal', en: 'Date' }, type: 'date' },
    { key: 'meta.grnRef', label: { id: 'Ref. GRN', en: 'GRN Ref' }, type: 'text' },
    { key: 'meta.components', label: { id: 'Komponen', en: 'Components' }, type: 'number' },
    { key: 'amount', label: { id: 'Nilai', en: 'Value' }, type: 'money' },
    { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
  ],
  form: {
    fields: [
      { key: 'meta.grnRef', label: { id: 'Ref. GRN', en: 'GRN Ref' }, type: 'text', required: true, placeholder: 'GR-202612-0001' },
      { key: 'docDate', label: { id: 'Tanggal', en: 'Date' }, type: 'date', required: true },
      { key: 'description', label: { id: 'Catatan', en: 'Notes' }, type: 'textarea', colSpan: 2 },
    ],
    lines: {
      label: { id: 'Komponen Biaya', en: 'Cost Components' },
      min: 1,
      columns: [
        { key: 'itemCode', label: { id: 'Komponen', en: 'Component' }, type: 'select', required: true, options: [
          { value: 'FREIGHT', label: { id: 'Angkutan', en: 'Freight' } },
          { value: 'BEA_MASUK', label: { id: 'Bea masuk', en: 'Import duty' } },
          { value: 'ASURANSI', label: { id: 'Asuransi', en: 'Insurance' } },
          { value: 'HANDLING', label: { id: 'Biaya bongkar muat', en: 'Handling' } },
        ] },
        { key: 'price', label: { id: 'Nilai', en: 'Amount' }, type: 'money', required: true },
        { key: 'qty', label: { id: 'Alokasi (%)', en: 'Allocation %' }, type: 'number', defaultValue: 100 },
      ],
    },
  },
  actions: [
    { key: 'submit', label: { id: 'Ajukan', en: 'Submit' }, permission: 'inventory.landed_cost.read', fromStatuses: ['DRAFT'], toStatus: 'PENDING_APPROVAL', variant: 'primary', endpoint: '/inventory/landed-costs/{id}/submit' },
    { key: 'approve', label: { id: 'Alokasikan', en: 'Allocate' }, permission: 'inventory.landed_cost.allocate', fromStatuses: ['PENDING_APPROVAL'], toStatus: 'POSTED', variant: 'primary', confirm: { title: { id: 'Alokasi Landed Cost', en: 'Allocate Landed Cost' }, body: { id: 'Biaya dialokasikan proporsional nilai item pada GRN — biaya masuk harga pokok, bukan beban.', en: 'Costs allocate pro-rata by item value on the GRN — into inventory cost, not expense.' } }, endpoint: '/inventory/landed-costs/{id}/approve' },
  ],
  editableStatuses: ['DRAFT'],
  seed: (ctx) => {
    const rows = []
    for (let i = 0; i < 6; i++) {
      const status = ctx.weighted([['DRAFT', 25], ['PENDING_APPROVAL', 15], ['POSTED', 60]])
      const date = dateWithin(ctx, 60)
      const lines = Array.from({ length: ctx.int(1, 3) }, (_, k) => ({
        itemCode: ['FREIGHT', 'BEA_MASUK', 'ASURANSI', 'HANDLING'][k % 4],
        itemName: 'Komponen biaya',
        qty: 100,
        price: ctx.intStep(2_000_000, 28_000_000, 500_000),
        uom: 'IDR',
      }))
      rows.push(
        makeDoc(ctx, {
          id: `LC-${1100 + i}`,
          docNumber: docNumber('LC', date, i + 1),
          docDate: date,
          status,
          companyId: COMPANY,
          amount: lines.reduce((s, l) => s + l.price, 0),
          description: 'Landed cost impor/pembelian',
          lines,
          createdBy: 'Ratna Sari',
          extra: { grnRef: `GR-202612-${String(ctx.int(10, 32)).padStart(4, '0')}`, components: lines.length },
        }),
      )
    }
    return rows as never[]
  },
}

export const inventoryDocs: DocTypeDef[] = [transfer, adjustment, goodsIssue, opname, landedCost]
