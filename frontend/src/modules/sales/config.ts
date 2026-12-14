/**
 * Averro Sales & CRM — document configuration (Stage 3 SLS).
 * O2C flow: Quotation → Sales Order → Delivery Order → AR Invoice (finance)
 * → receipt. Returns, CPQ pricing tiers on quotations.
 */
import type { DocTypeDef } from '@/types'
import { dateWithin, docNumber, makeDoc, taxLine } from '../shared-seeds'

const COMPANY = 'COM-MJS'

const quotation: DocTypeDef = {
  key: 'quotation',
  module: 'sales',
  title: { id: 'Penawaran Harga', en: 'Quotations' },
  singular: { id: 'Penawaran', en: 'Quotation' },
  numberPrefix: 'SQ',
  permissionBase: 'sales.quote',
  icon: 'file',
  routePath: 'sales/quotations',
  resource: 'sales/quotations',
  columns: [
    { key: 'docNumber', label: { id: 'Nomor', en: 'No.' }, type: 'text' },
    { key: 'docDate', label: { id: 'Tanggal', en: 'Date' }, type: 'date' },
    { key: 'counterparty.name', label: { id: 'Prospek/Pelanggan', en: 'Prospect/Customer' }, type: 'text' },
    { key: 'meta.validUntil', label: { id: 'Berlaku s.d.', en: 'Valid Until' }, type: 'date' },
    { key: 'amount', label: { id: 'Nilai', en: 'Value' }, type: 'money' },
    { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
  ],
  form: {
    fields: [
      { key: 'counterpartyId', label: { id: 'Pelanggan', en: 'Customer' }, type: 'searchselect', required: true, optionSource: 'customers' },
      { key: 'docDate', label: { id: 'Tanggal', en: 'Date' }, type: 'date', required: true },
      { key: 'meta.validUntil', label: { id: 'Berlaku s.d.', en: 'Valid Until' }, type: 'date', required: true },
      { key: 'description', label: { id: 'Catatan Komersial', en: 'Commercial Notes' }, type: 'textarea', colSpan: 2 },
    ],
    lines: {
      label: { id: 'Item Ditawarkan', en: 'Quoted Items' },
      min: 1,
      columns: [
        { key: 'itemCode', label: { id: 'Item', en: 'Item' }, type: 'searchselect', required: true, optionSource: 'items' },
        { key: 'qty', label: { id: 'Qty', en: 'Qty' }, type: 'qty', required: true },
        { key: 'price', label: { id: 'Harga', en: 'Price' }, type: 'money', required: true },
        { key: 'vat', label: { id: 'PPN', en: 'VAT' }, type: 'money' },
      ],
    },
  },
  actions: [
    { key: 'submit', label: { id: 'Kirim', en: 'Send' }, permission: 'sales.quote.create', fromStatuses: ['DRAFT'], toStatus: 'PENDING_APPROVAL', variant: 'primary', endpoint: '/sales/quotations/{id}/submit' },
    { key: 'approve', label: { id: 'Setujui', en: 'Approve' }, permission: 'sales.quote.approve', fromStatuses: ['PENDING_APPROVAL'], toStatus: 'APPROVED', variant: 'primary', endpoint: '/sales/quotations/{id}/approve' },
    { key: 'reject', label: { id: 'Tolak', en: 'Decline' }, permission: 'sales.quote.approve', fromStatuses: ['PENDING_APPROVAL', 'APPROVED'], toStatus: 'REJECTED', variant: 'outline', confirm: { title: { id: 'Tolak Penawaran', en: 'Decline' }, body: { id: 'Pelanggan tidak melanjutkan; penawaran ditutup.', en: 'Customer walks away; quote closed.' }, reason: true }, endpoint: '/sales/quotations/{id}/reject' },
    { key: 'cancel', label: { id: 'Batalkan', en: 'Cancel' }, permission: 'sales.quote.create', fromStatuses: ['DRAFT', 'PENDING_APPROVAL'], toStatus: 'CANCELLED', variant: 'ghost', endpoint: '/sales/quotations/{id}/cancel' },
  ],
  seed: (ctx) => {
    const rows = []
    const custs = ctx.db.customers as { id: string; name: string }[]
    const items = ctx.db.items as { code: string; name: string; uom: string; price: number }[]
    for (let i = 0; i < 24; i++) {
      const status = ctx.weighted([['DRAFT', 12], ['PENDING_APPROVAL', 10], ['APPROVED', 24], ['REJECTED', 8], ['COMPLETED', 34], ['CANCELLED', 12]])
      const date = dateWithin(ctx, 80)
      const cust = ctx.pick(custs)
      const lines = Array.from({ length: ctx.int(1, 5) }, () => {
        const it = ctx.pick(items)
        return taxLine(it.code, it.name, ctx.int(4, 180), Math.round(it.price * (0.92 + ctx.rng() * 0.2)), it.uom)
      })
      rows.push(
        makeDoc(ctx, {
          id: `QTE-${1200 + i}`,
          docNumber: docNumber('SQ', date, i + 1),
          docDate: date,
          status,
          companyId: COMPANY,
          amount: lines.reduce((s, l) => s + Number(l.total), 0),
          description: 'Penawaran harga reguler',
          counterparty: { id: cust.id, name: cust.name },
          lines,
          createdBy: 'Tono Prakoso',
          extra: { customerId: cust.id, validUntil: date, margin: ctx.int(9, 28) },
        }),
      )
    }
    return rows as never[]
  },
}

const salesOrder: DocTypeDef = {
  key: 'sales-order',
  module: 'sales',
  title: { id: 'Sales Order', en: 'Sales Orders' },
  singular: { id: 'SO', en: 'SO' },
  numberPrefix: 'SO',
  permissionBase: 'sales.order',
  icon: 'package',
  routePath: 'sales/sales-orders',
  resource: 'sales/sales-orders',
  columns: [
    { key: 'docNumber', label: { id: 'Nomor SO', en: 'SO No.' }, type: 'text' },
    { key: 'docDate', label: { id: 'Tanggal', en: 'Date' }, type: 'date' },
    { key: 'counterparty.name', label: { id: 'Pelanggan', en: 'Customer' }, type: 'text' },
    { key: 'meta.creditCheck', label: { id: 'Cek Kredit', en: 'Credit Check' }, type: 'pill', pills: {
      PASS: { class: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' },
      BLOCKED: { class: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300' },
    } },
    { key: 'amount', label: { id: 'Nilai', en: 'Value' }, type: 'money' },
    { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
  ],
  filters: [
    { key: 'counterpartyId', label: { id: 'Pelanggan', en: 'Customer' }, type: 'select' },
    { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
  ],
  form: {
    fields: [
      { key: 'counterpartyId', label: { id: 'Pelanggan', en: 'Customer' }, type: 'searchselect', required: true, optionSource: 'customers' },
      { key: 'docDate', label: { id: 'Tanggal SO', en: 'SO Date' }, type: 'date', required: true },
      { key: 'meta.quoteRef', label: { id: 'Ref. Penawaran', en: 'Quote Ref' }, type: 'text' },
      { key: 'description', label: { id: 'Catatan', en: 'Notes' }, type: 'textarea', colSpan: 2 },
    ],
    lines: {
      label: { id: 'Item Pesanan', en: 'Ordered Items' },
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
    { key: 'submit', label: { id: 'Ajukan SO', en: 'Submit SO' }, permission: 'sales.order.create', fromStatuses: ['DRAFT', 'REJECTED'], toStatus: 'PENDING_APPROVAL', variant: 'primary', endpoint: '/sales/sales-orders/{id}/submit' },
    { key: 'approve', label: { id: 'Setujui SO', en: 'Approve SO' }, permission: 'sales.order.approve', fromStatuses: ['PENDING_APPROVAL'], toStatus: 'APPROVED', variant: 'primary', confirm: { title: { id: 'Persetujuan SO', en: 'SO Approval' }, body: { id: 'Persetujuan SO memicu reservasi stok dan konfirmasi kepada pelanggan.', en: 'SO approval reserves stock and confirms to the customer.' } }, endpoint: '/sales/sales-orders/{id}/approve' },
    { key: 'cancel', label: { id: 'Batalkan SO', en: 'Cancel SO' }, permission: 'sales.order.cancel', fromStatuses: ['APPROVED', 'IN_PROGRESS', 'DRAFT'], toStatus: 'CANCELLED', variant: 'danger', confirm: { title: { id: 'Batalkan SO', en: 'Cancel SO' }, body: { id: 'SO dibatalkan; pesanan turunan (surat jalan, faktur) tidak dibuat.', en: 'SO cancelled; no downstream delivery or invoice.' }, reason: true }, endpoint: '/sales/sales-orders/{id}/cancel' },
  ],
  seed: (ctx) => {
    const rows = []
    const custs = ctx.db.customers as { id: string; name: string }[]
    const items = ctx.db.items as { code: string; name: string; uom: string; price: number }[]
    for (let i = 0; i < 40; i++) {
      const status = ctx.weighted([['DRAFT', 10], ['PENDING_APPROVAL', 7], ['APPROVED', 18], ['IN_PROGRESS', 22], ['COMPLETED', 38], ['CANCELLED', 5]])
      const date = dateWithin(ctx, 85)
      const cust = ctx.pick(custs)
      const lines = Array.from({ length: ctx.int(1, 6) }, () => {
        const it = ctx.pick(items)
        return taxLine(it.code, it.name, ctx.int(3, 220), Math.round(it.price * (0.95 + ctx.rng() * 0.15)), it.uom)
      })
      rows.push(
        makeDoc(ctx, {
          id: `SO-${1300 + i}`,
          docNumber: docNumber('SO', date, i + 1),
          docDate: date,
          status,
          companyId: COMPANY,
          amount: lines.reduce((s, l) => s + Number(l.total), 0),
          description: 'Order penjualan reguler',
          counterparty: { id: cust.id, name: cust.name },
          lines,
          createdBy: 'Tono Prakoso',
          extra: { customerId: cust.id, quoteRef: `SQ-202612-${String(ctx.int(10, 24)).padStart(4, '0')}`, creditCheck: ctx.weighted([['PASS', 92], ['BLOCKED', 8]]) },
        }),
      )
    }
    return rows as never[]
  },
}

const deliveryOrder: DocTypeDef = {
  key: 'delivery-order',
  module: 'sales',
  title: { id: 'Surat Jalan (DO)', en: 'Delivery Orders' },
  singular: { id: 'Surat Jalan', en: 'Delivery Order' },
  numberPrefix: 'DO',
  permissionBase: 'sales.do',
  icon: 'truck',
  routePath: 'sales/delivery-orders',
  resource: 'sales/delivery-orders',
  columns: [
    { key: 'docNumber', label: { id: 'Nomor SJ', en: 'DO No.' }, type: 'text' },
    { key: 'docDate', label: { id: 'Tanggal Kirim', en: 'Ship Date' }, type: 'date' },
    { key: 'counterparty.name', label: { id: 'Pelanggan', en: 'Customer' }, type: 'text' },
    { key: 'warehouseId', label: { id: 'Gudang Asal', en: 'Source Warehouse' }, type: 'text' },
    { key: 'amount', label: { id: 'Nilai', en: 'Value' }, type: 'money' },
    { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
  ],
  filters: [{ key: 'warehouseId', label: { id: 'Gudang', en: 'Warehouse' }, type: 'select' }],
  form: {
    fields: [
      { key: 'meta.soRef', label: { id: 'Ref. SO', en: 'SO Ref' }, type: 'text', required: true },
      { key: 'counterpartyId', label: { id: 'Pelanggan', en: 'Customer' }, type: 'searchselect', required: true, optionSource: 'customers' },
      { key: 'warehouseId', label: { id: 'Gudang Asal', en: 'Source Warehouse' }, type: 'searchselect', required: true, optionSource: 'warehouses' },
      { key: 'docDate', label: { id: 'Tanggal Kirim', en: 'Ship Date' }, type: 'date', required: true },
    ],
    lines: {
      label: { id: 'Item Dikirim', en: 'Items Shipped' },
      min: 1,
      columns: [
        { key: 'itemCode', label: { id: 'Item', en: 'Item' }, type: 'searchselect', required: true, optionSource: 'items' },
        { key: 'qty', label: { id: 'Qty', en: 'Qty' }, type: 'qty', required: true },
        { key: 'qtyOrdered', label: { id: 'Qty Pesanan', en: 'Qty Ordered' }, type: 'qty' },
      ],
    },
  },
  actions: [
    { key: 'submit', label: { id: 'Ajukan', en: 'Submit' }, permission: 'sales.do.create', fromStatuses: ['DRAFT'], toStatus: 'PENDING_APPROVAL', variant: 'primary', endpoint: '/sales/delivery-orders/{id}/submit' },
    { key: 'approve', label: { id: 'Kirim Barang', en: 'Confirm Shipment' }, permission: 'sales.do.create', fromStatuses: ['PENDING_APPROVAL'], toStatus: 'POSTED', variant: 'primary', confirm: { title: { id: 'Posting Pengiriman', en: 'Post Shipment' }, body: { id: 'Stok keluar (HPP 511) dan piutang belum dicatat — faktur penjualan menyusul.', en: 'Stock leaves (COGS 511); the sales invoice follows.' } }, endpoint: '/sales/delivery-orders/{id}/approve' },
    { key: 'cancel', label: { id: 'Batalkan', en: 'Cancel' }, permission: 'sales.do.create', fromStatuses: ['DRAFT', 'PENDING_APPROVAL'], toStatus: 'CANCELLED', variant: 'ghost', endpoint: '/sales/delivery-orders/{id}/cancel' },
  ],
  seed: (ctx) => {
    const rows = []
    const custs = ctx.db.customers as { id: string; name: string }[]
    const whs = ctx.db.warehouses as { id: string; name: string }[]
    const items = ctx.db.items as { code: string; name: string; uom: string; cost: number }[]
    for (let i = 0; i < 30; i++) {
      const status = ctx.weighted([['DRAFT', 8], ['PENDING_APPROVAL', 6], ['POSTED', 78], ['CANCELLED', 8]])
      const date = dateWithin(ctx, 75)
      const cust = ctx.pick(custs)
      const lines = Array.from({ length: ctx.int(1, 5) }, () => {
        const it = ctx.pick(items)
        const ordered = ctx.int(5, 200)
        return { itemCode: it.code, itemName: it.name, qty: Math.min(ordered, ordered + ctx.weighted([[0, 80], [1, 20]])), qtyOrdered: ordered, uom: it.uom, price: it.cost }
      })
      rows.push(
        makeDoc(ctx, {
          id: `DO-${1400 + i}`,
          docNumber: docNumber('DO', date, i + 1),
          docDate: date,
          status,
          companyId: COMPANY,
          amount: lines.reduce((s, l) => s + l.qty * l.price, 0),
          description: 'Pengiriman barang sesuai SO',
          counterparty: { id: cust.id, name: cust.name },
          lines,
          warehouseId: ctx.pick(whs).id,
          createdBy: 'Rudi Hartono',
          extra: { soRef: `SO-202612-${String(ctx.int(10, 40)).padStart(4, '0')}` },
        }),
      )
    }
    return rows as never[]
  },
}

const salesReturn: DocTypeDef = {
  key: 'sales-return',
  module: 'sales',
  title: { id: 'Retur Penjualan', en: 'Sales Returns' },
  singular: { id: 'Retur', en: 'Return' },
  numberPrefix: 'SR',
  permissionBase: 'sales.return',
  icon: 'undo',
  routePath: 'sales/returns',
  resource: 'sales/returns',
  columns: [
    { key: 'docNumber', label: { id: 'Nomor', en: 'No.' }, type: 'text' },
    { key: 'docDate', label: { id: 'Tanggal', en: 'Date' }, type: 'date' },
    { key: 'counterparty.name', label: { id: 'Pelanggan', en: 'Customer' }, type: 'text' },
    { key: 'meta.reason', label: { id: 'Alasan', en: 'Reason' }, type: 'text' },
    { key: 'amount', label: { id: 'Nilai Retur', en: 'Value' }, type: 'money' },
    { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
  ],
  form: {
    fields: [
      { key: 'counterpartyId', label: { id: 'Pelanggan', en: 'Customer' }, type: 'searchselect', required: true, optionSource: 'customers' },
      { key: 'docDate', label: { id: 'Tanggal Retur', en: 'Return Date' }, type: 'date', required: true },
      { key: 'meta.reason', label: { id: 'Alasan', en: 'Reason' }, type: 'select', required: true, options: [
        { value: 'RUSAK', label: { id: 'Barang rusak', en: 'Damaged' } },
        { value: 'SALAH_KIRIM', label: { id: 'Salah kirim', en: 'Wrong item' } },
        { value: 'KELEBIHAN', label: { id: 'Kelebihan kirim', en: 'Over-delivery' } },
        { value: 'TOLAK_PELANGGAN', label: { id: 'Ditolak pelanggan', en: 'Customer refused' } },
      ] },
    ],
    lines: {
      label: { id: 'Item Diretur', en: 'Returned Items' },
      min: 1,
      columns: [
        { key: 'itemCode', label: { id: 'Item', en: 'Item' }, type: 'searchselect', required: true, optionSource: 'items' },
        { key: 'qty', label: { id: 'Qty', en: 'Qty' }, type: 'qty', required: true },
        { key: 'price', label: { id: 'Nilai/Unit', en: 'Value/Unit' }, type: 'money' },
      ],
    },
  },
  actions: [
    { key: 'submit', label: { id: 'Ajukan', en: 'Submit' }, permission: 'sales.return.read', fromStatuses: ['DRAFT'], toStatus: 'PENDING_APPROVAL', variant: 'primary', endpoint: '/sales/returns/{id}/submit' },
    { key: 'approve', label: { id: 'Setujui', en: 'Approve' }, permission: 'sales.return.approve', fromStatuses: ['PENDING_APPROVAL'], toStatus: 'POSTED', variant: 'primary', confirm: { title: { id: 'Posting Retur', en: 'Post Return' }, body: { id: 'Barang masuk gudang; nota kredit diterbitkan dan PPN keluaran dikoreksi.', en: 'Goods re-enter stock; credit note issued and output VAT corrected.' } }, endpoint: '/sales/returns/{id}/approve' },
  ],
  editableStatuses: ['DRAFT'],
  seed: (ctx) => {
    const rows = []
    const custs = ctx.db.customers as { id: string; name: string }[]
    const items = ctx.db.items as { code: string; name: string; uom: string; price: number }[]
    for (let i = 0; i < 9; i++) {
      const status = ctx.weighted([['DRAFT', 20], ['PENDING_APPROVAL', 15], ['POSTED', 60], ['CANCELLED', 5]])
      const date = dateWithin(ctx, 55)
      const cust = ctx.pick(custs)
      const lines = Array.from({ length: ctx.int(1, 3) }, () => {
        const it = ctx.pick(items)
        return { itemCode: it.code, itemName: it.name, qty: ctx.int(1, 18), uom: it.uom, price: it.price }
      })
      rows.push(
        makeDoc(ctx, {
          id: `SRT-${1500 + i}`,
          docNumber: docNumber('SR', date, i + 1),
          docDate: date,
          status,
          companyId: COMPANY,
          amount: lines.reduce((s, l) => s + l.qty * l.price, 0),
          description: 'Retur penjualan',
          counterparty: { id: cust.id, name: cust.name },
          lines,
          createdBy: 'Dewi Lestari',
          extra: { reason: ctx.pick(['RUSAK', 'SALAH_KIRIM', 'KELEBIHAN', 'TOLAK_PELANGGAN']) },
        }),
      )
    }
    return rows as never[]
  },
}

export const salesDocs: DocTypeDef[] = [quotation, salesOrder, deliveryOrder, salesReturn]
