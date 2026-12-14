/**
 * Averro Production — document configuration (Stage 3 PRD).
 * Work orders consume BOM/routing; WIP and scrap post to GL via events.
 */
import type { DocTypeDef } from '@/types'
import { dateWithin, docNumber, makeDoc } from '../shared-seeds'

const COMPANY = 'COM-KBN'

const workOrder: DocTypeDef = {
  key: 'work-order',
  module: 'production',
  title: { id: 'Work Order (MO)', en: 'Work Orders' },
  singular: { id: 'Work Order', en: 'Work Order' },
  numberPrefix: 'MO',
  permissionBase: 'production.wo',
  icon: 'factory',
  routePath: 'production/work-orders',
  resource: 'production/work-orders',
  columns: [
    { key: 'docNumber', label: { id: 'Nomor MO', en: 'MO No.' }, type: 'text' },
    { key: 'docDate', label: { id: 'Tanggal', en: 'Date' }, type: 'date' },
    { key: 'meta.product', label: { id: 'Produk', en: 'Product' }, type: 'text' },
    { key: 'meta.bomRef', label: { id: 'BOM', en: 'BOM' }, type: 'text' },
    { key: 'meta.plannedQty', label: { id: 'Qty Rencana', en: 'Planned Qty' }, type: 'qty' },
    { key: 'meta.progress', label: { id: 'Progres', en: 'Progress' }, type: 'percent' },
    { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
  ],
  filters: [{ key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' }],
  form: {
    fields: [
      { key: 'meta.bomRef', label: { id: 'BOM', en: 'BOM' }, type: 'select', required: true, options: [
        { value: 'BOM-FG-1001', label: { id: 'BOM Minyak Goreng 1L (v3)', en: 'Cooking Oil 1L BOM (v3)' } },
        { value: 'BOM-FG-1003', label: { id: 'BOM Tepung 25kg (v2)', en: 'Flour 25kg BOM (v2)' } },
        { value: 'BOM-RM-3001', label: { id: 'BOM Pelat Baja — Cutting', en: 'Steel Plate — Cutting BOM' } },
      ], help: { id: 'BOM versi aktif mengunci saat MO dirilis.', en: 'The active BOM version is frozen when the MO is released.' } },
      { key: 'docDate', label: { id: 'Tanggal Mulai', en: 'Start Date' }, type: 'date', required: true },
      { key: 'meta.plannedQty', label: { id: 'Qty Rencana', en: 'Planned Qty' }, type: 'qty', required: true },
      { key: 'description', label: { id: 'Catatan Produksi', en: 'Production Notes' }, type: 'textarea', colSpan: 2 },
    ],
    lines: {
      label: { id: 'Material & Operasi', en: 'Materials & Operations' },
      min: 1,
      columns: [
        { key: 'itemCode', label: { id: 'Komponen', en: 'Component' }, type: 'searchselect', required: true, optionSource: 'items' },
        { key: 'qty', label: { id: 'Qty per Batch', en: 'Qty per Batch' }, type: 'qty', required: true },
      ],
    },
  },
  actions: [
    { key: 'submit', label: { id: 'Ajukan', en: 'Submit' }, permission: 'production.wo.create', fromStatuses: ['DRAFT'], toStatus: 'PENDING_APPROVAL', variant: 'primary', endpoint: '/production/work-orders/{id}/submit' },
    { key: 'approve', label: { id: 'Rilis MO', en: 'Release MO' }, permission: 'production.wo.release', fromStatuses: ['PENDING_APPROVAL'], toStatus: 'APPROVED', variant: 'primary', confirm: { title: { id: 'Rilis Work Order', en: 'Release Work Order' }, body: { id: 'BOM versi aktif dikunci; reservasi material dijalankan; operasi masuk antrean work center.', en: 'Active BOM version frozen; material reservation issued; operations queued to work centers.' } }, endpoint: '/production/work-orders/{id}/approve' },
    { key: 'start', label: { id: 'Mulai Produksi', en: 'Start' }, permission: 'production.wo.create', fromStatuses: ['APPROVED'], toStatus: 'IN_PROGRESS', variant: 'outline', endpoint: '/production/work-orders/{id}/start' },
    { key: 'complete', label: { id: 'Selesaikan', en: 'Complete' }, permission: 'production.wo.complete', fromStatuses: ['IN_PROGRESS'], toStatus: 'COMPLETED', variant: 'primary', confirm: { title: { id: 'Selesaikan MO', en: 'Complete MO' }, body: { id: 'Barang jadi masuk stok (1134); WIP dikosongkan; scrap dicatat bila ada.', en: 'Finished goods to stock (1134); WIP cleared; scrap recorded.' } }, endpoint: '/production/work-orders/{id}/complete' },
    { key: 'cancel', label: { id: 'Batalkan', en: 'Cancel' }, permission: 'production.wo.create', fromStatuses: ['DRAFT', 'PENDING_APPROVAL', 'APPROVED'], toStatus: 'CANCELLED', variant: 'ghost', endpoint: '/production/work-orders/{id}/cancel' },
  ],
  seed: (ctx) => {
    const rows = []
    const products = [
      { code: 'FG-1001', name: 'Minyak Goreng Sania 1L' },
      { code: 'FG-1003', name: 'Tepung Terigu 25kg' },
      { code: 'RM-3001', name: 'Pelat Baja SPCC — Cut' },
    ]
    const materials = ctx.db.items as { code: string; name: string; uom: string; cost: number }[]
    for (let i = 0; i < 22; i++) {
      const status = ctx.weighted([['DRAFT', 10], ['PENDING_APPROVAL', 9], ['APPROVED', 14], ['IN_PROGRESS', 22], ['COMPLETED', 41], ['CANCELLED', 4]])
      const date = dateWithin(ctx, 60)
      const prod = ctx.pick(products)
      const planned = ctx.int(200, 2400)
      const lines = Array.from({ length: ctx.int(1, 4) }, () => {
        const m = ctx.pick(materials)
        return { itemCode: m.code, itemName: m.name, qty: ctx.int(20, 300), uom: m.uom, price: m.cost }
      })
      const progress = status === 'COMPLETED' ? 100 : status === 'IN_PROGRESS' ? ctx.int(15, 85) : 0
      rows.push(
        makeDoc(ctx, {
          id: `MO-${1600 + i}`,
          docNumber: docNumber('MO', date, i + 1),
          docDate: date,
          status,
          companyId: COMPANY,
          amount: lines.reduce((s, l) => s + l.qty * l.price, 0),
          description: `Produksi ${prod.name}`,
          lines,
          createdBy: 'Yusuf Ramadhan',
          extra: { product: prod.name, bomRef: `BOM-${prod.code}`, plannedQty: planned, progress, scrap: ctx.weighted([[0, 70], [ctx.int(1, 18), 30]]) },
        }),
      )
    }
    return rows as never[]
  },
}

const qcInspection: DocTypeDef = {
  key: 'qc-inspection',
  module: 'production',
  title: { id: 'Inspeksi QC', en: 'QC Inspections' },
  singular: { id: 'Inspeksi', en: 'Inspection' },
  numberPrefix: 'QC',
  permissionBase: 'production.qc',
  icon: 'shield',
  routePath: 'production/qc-inspections',
  resource: 'production/qc-inspections',
  columns: [
    { key: 'docNumber', label: { id: 'Nomor', en: 'No.' }, type: 'text' },
    { key: 'docDate', label: { id: 'Tanggal', en: 'Date' }, type: 'date' },
    { key: 'meta.product', label: { id: 'Objek Inspeksi', en: 'Inspected' }, type: 'text' },
    { key: 'meta.result', label: { id: 'Hasil', en: 'Result' }, type: 'pill', pills: {
      PASS: { class: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' },
      REWORK: { class: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' },
      REJECT: { class: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300' },
    } },
    { key: 'meta.sampleQty', label: { id: 'Sampel', en: 'Sample' }, type: 'qty' },
    { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
  ],
  form: {
    fields: [
      { key: 'meta.moRef', label: { id: 'Ref. MO', en: 'MO Ref' }, type: 'text', required: true, placeholder: 'MO-202612-0001' },
      { key: 'meta.product', label: { id: 'Objek Inspeksi', en: 'Inspected' }, type: 'text', required: true },
      { key: 'docDate', label: { id: 'Tanggal Inspeksi', en: 'Inspection Date' }, type: 'date', required: true },
      { key: 'meta.sampleQty', label: { id: 'Qty Sampel', en: 'Sample Qty' }, type: 'qty', required: true },
      { key: 'meta.result', label: { id: 'Hasil', en: 'Result' }, type: 'select', required: true, options: [
        { value: 'PASS', label: { id: 'Lolos', en: 'Pass' } },
        { value: 'REWORK', label: { id: 'Rework', en: 'Rework' } },
        { value: 'REJECT', label: { id: 'Ditolak', en: 'Reject' } },
      ] },
      { key: 'description', label: { id: 'Temuan', en: 'Findings' }, type: 'textarea', colSpan: 2 },
    ],
  },
  actions: [
    { key: 'submit', label: { id: 'Ajukan', en: 'Submit' }, permission: 'production.qc.create', fromStatuses: ['DRAFT'], toStatus: 'PENDING_APPROVAL', variant: 'primary', endpoint: '/production/qc-inspections/{id}/submit' },
    { key: 'approve', label: { id: 'Sahkan Hasil', en: 'Certify Result' }, permission: 'production.qc.create', fromStatuses: ['PENDING_APPROVAL'], toStatus: 'APPROVED', variant: 'primary', endpoint: '/production/qc-inspections/{id}/approve' },
  ],
  editableStatuses: ['DRAFT'],
  seed: (ctx) => {
    const rows = []
    const products = ['Minyak Goreng Sania 1L', 'Tepung Terigu 25kg', 'Pelat Baja SPCC — Cut', 'Kardus Duplex 60x40x35']
    for (let i = 0; i < 16; i++) {
      const status = ctx.weighted([['DRAFT', 15], ['PENDING_APPROVAL', 10], ['APPROVED', 75]])
      const date = dateWithin(ctx, 45)
      rows.push(
        makeDoc(ctx, {
          id: `QC-${1700 + i}`,
          docNumber: docNumber('QC', date, i + 1),
          docDate: date,
          status,
          companyId: COMPANY,
          amount: 0,
          description: 'Inspeksi kualitas batch produksi',
          lines: [],
          createdBy: 'Kartika Sari',
          extra: { moRef: `MO-202612-${String(ctx.int(10, 22)).padStart(4, '0')}`, product: ctx.pick(products), result: ctx.weighted([['PASS', 82], ['REWORK', 12], ['REJECT', 6]]), sampleQty: ctx.int(20, 200) },
        }),
      )
    }
    return rows as never[]
  },
}

export const productionDocs: DocTypeDef[] = [workOrder, qcInspection]
