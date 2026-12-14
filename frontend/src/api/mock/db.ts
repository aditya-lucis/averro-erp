/**
 * Mock database — seeded demo data for development mode.
 * Canon per Stage 3 Master Index §11: PT Maju Jaya Sentosa (distributor,
 * 3 warehouses), PT Karya Baja Nusantara (manufacturing, Cikarang),
 * PT Bangun Cipta Persada (contractor). Personas: Hendra Wibowo (CFO) etc.
 * All figures are DEMO data clearly labeled in the UI.
 */
import { mulberry32 } from './rng'
import type { Account, Company, DemoUser, Employee, FiscalPeriod, Item, MockDbHandle, Partner, Project, TaxCode, Warehouse } from '@/types'

const rng = mulberry32(20261213)
const pick = <T>(arr: T[]): T => arr[Math.floor(rng() * arr.length)]
const int = (min: number, max: number) => min + Math.floor(rng() * (max - min + 1))

export const companies: Company[] = [
  {
    id: 'COM-MJS', code: 'MJS', name: 'PT Maju Jaya Sentosa', legalForm: 'PT',
    npwp: '01.234.567.8-091.000', address: 'Jl. Gatot Subroto Kav. 45, Jakarta Selatan',
    city: 'Jakarta', currency: 'IDR', book: 'SAK EP', isDefault: true,
  },
  {
    id: 'COM-KBN', code: 'KBN', name: 'PT Karya Baja Nusantara', legalForm: 'PT',
    npwp: '02.345.678.9-445.000', address: 'Kawasan Industri Cikarang Blok F-12, Bekasi',
    city: 'Cikarang', currency: 'IDR', book: 'SAK EP',
  },
  {
    id: 'COM-BCP', code: 'BCP', name: 'PT Bangun Cipta Persada', legalForm: 'PT',
    npwp: '03.456.789.0-613.000', address: 'Jl. TB Simatupang No. 88, Jakarta Selatan',
    city: 'Jakarta', currency: 'IDR', book: 'SAK EP',
  },
]

export const warehouses: Warehouse[] = [
  { id: 'WH-JKT', code: 'JKT', name: 'Gudang Jakarta Pusat', companyId: 'COM-MJS', city: 'Jakarta', manager: 'Rudi Hartono', bins: 240 },
  { id: 'WH-SBY', code: 'SBY', name: 'Gudang Surabaya', companyId: 'COM-MJS', city: 'Surabaya', manager: 'Eko Nugroho', bins: 160 },
  { id: 'WH-MDN', code: 'MDN', name: 'Gudang Medan', companyId: 'COM-MJS', city: 'Medan', manager: 'Agus Prasetyo', bins: 96 },
  { id: 'WH-CKR', code: 'CKR', name: 'Pabrik Cikarang', companyId: 'COM-KBN', city: 'Cikarang', manager: 'Bambang Iriawan', bins: 320 },
  { id: 'WH-BCP', code: 'BCP', name: 'Gudang Workshop Site', companyId: 'COM-BCP', city: 'Bekasi', manager: 'Joko Susilo', bins: 48 },
]

export const users: DemoUser[] = [
  { id: 'USR-001', email: 'admin@averro.co.id', name: 'Administrator Averro', role: 'tenant.admin', roleLabel: { id: 'Administrator Tenant', en: 'Tenant Administrator' }, companyId: 'COM-MJS', title: 'IT Administrator', avatarInitials: 'AA', password: 'averro123' },
  { id: 'USR-002', email: 'hendra@majujaya.co.id', name: 'Hendra Wibowo', role: 'finance.manager', roleLabel: { id: 'Manajer Keuangan', en: 'Finance Manager' }, companyId: 'COM-MJS', title: 'Chief Financial Officer', avatarInitials: 'HW', password: 'averro123' },
  { id: 'USR-003', email: 'andi@majujaya.co.id', name: 'Andi Wijaya', role: 'accounting.staff', roleLabel: { id: 'Staf Akuntansi', en: 'Accounting Staff' }, companyId: 'COM-MJS', title: 'AP Clerk', avatarInitials: 'AW', password: 'averro123' },
  { id: 'USR-004', email: 'dewi@majujaya.co.id', name: 'Dewi Lestari', role: 'accounting.staff', roleLabel: { id: 'Staf Akuntansi', en: 'Accounting Staff' }, companyId: 'COM-MJS', title: 'AR Clerk', avatarInitials: 'DL', password: 'averro123' },
  { id: 'USR-005', email: 'ratna@majujaya.co.id', name: 'Ratna Sari', role: 'buyer', roleLabel: { id: 'Pembeli (Buyer)', en: 'Buyer' }, companyId: 'COM-MJS', title: 'Purchasing Staff', avatarInitials: 'RS', password: 'averro123' },
  { id: 'USR-006', email: 'tono@majujaya.co.id', name: 'Tono Prakoso', role: 'sales.rep', roleLabel: { id: 'Sales Representative', en: 'Sales Representative' }, companyId: 'COM-MJS', title: 'Account Executive', avatarInitials: 'TP', password: 'averro123' },
  { id: 'USR-007', email: 'rudi@majujaya.co.id', name: 'Rudi Hartono', role: 'warehouse.ops', roleLabel: { id: 'Operasional Gudang', en: 'Warehouse Operations' }, companyId: 'COM-MJS', title: 'Kepala Gudang', avatarInitials: 'RH', password: 'averro123' },
  { id: 'USR-008', email: 'siti@majujaya.co.id', name: 'Siti Rahmawati', role: 'hr.manager', roleLabel: { id: 'Manajer SDM', en: 'HR Manager' }, companyId: 'COM-MJS', title: 'HR & Payroll Manager', avatarInitials: 'SR', password: 'averro123' },
  { id: 'USR-009', email: 'budi@majujaya.co.id', name: 'Budi Santoso', role: 'employee', roleLabel: { id: 'Karyawan (ESS)', en: 'Employee (ESS)' }, companyId: 'COM-MJS', title: 'Operator Produksi', avatarInitials: 'BS', password: 'averro123' },
  { id: 'USR-010', email: 'yusuf@karyabaja.co.id', name: 'Yusuf Ramadhan', role: 'production.manager', roleLabel: { id: 'Manajer Produksi', en: 'Production Manager' }, companyId: 'COM-KBN', title: 'Plant Manager', avatarInitials: 'YR', password: 'averro123' },
  { id: 'USR-011', email: 'wahyu@banguncipta.co.id', name: 'Wahyu Nugraha', role: 'project.manager', roleLabel: { id: 'Manajer Proyek', en: 'Project Manager' }, companyId: 'COM-BCP', title: 'Site Manager', avatarInitials: 'WN', password: 'averro123' },
  { id: 'USR-012', email: 'maya@majujaya.co.id', name: 'Maya Anggraini', role: 'sales.manager', roleLabel: { id: 'Manajer Penjualan', en: 'Sales Manager' }, companyId: 'COM-MJS', title: 'Sales Manager', avatarInitials: 'MA', password: 'averro123' },
]

export const customers: Partner[] = [
  { id: 'CUS-001', code: 'CUS-001', name: 'PT Gemilang Retailindo', type: 'customer', npwp: '10.111.222.3-405.000', city: 'Jakarta', contact: 'Ibu Lina (Purchasing)', creditLimit: 850_000_000, terms: 'Net 30', rating: 4.6 },
  { id: 'CUS-002', code: 'CUS-002', name: 'CV Berkah Abadi', type: 'customer', npwp: '11.222.333.4-506.000', city: 'Bandung', contact: 'Pak Dedi', creditLimit: 320_000_000, terms: 'Net 30', rating: 4.1 },
  { id: 'CUS-003', code: 'CUS-003', name: 'Toko Ada Selalu', type: 'customer', npwp: '12.333.444.5-607.000', city: 'Surabaya', contact: 'Bu Yanti', creditLimit: 150_000_000, terms: 'Net 15', rating: 3.9 },
  { id: 'CUS-004', code: 'CUS-004', name: 'PT Andalan Niaga', type: 'customer', npwp: '13.444.555.6-708.000', city: 'Semarang', contact: 'Pak Gunawan', creditLimit: 500_000_000, terms: 'Net 30', rating: 4.3 },
  { id: 'CUS-005', code: 'CUS-005', name: 'CV Mitra Elektronik', type: 'customer', npwp: '14.555.666.7-809.000', city: 'Medan', contact: 'Bu Ratih', creditLimit: 210_000_000, terms: 'Net 30', rating: 4.0 },
  { id: 'CUS-006', code: 'CUS-006', name: 'PT Sejahtera Mart', type: 'customer', npwp: '15.666.777.8-910.000', city: 'Denpasar', contact: 'Pak Putu', creditLimit: 400_000_000, terms: 'Net 45', rating: 4.4 },
  { id: 'CUS-007', code: 'CUS-007', name: 'CV Grosir Pusat', type: 'customer', npwp: '16.777.888.9-011.000', city: 'Yogyakarta', contact: 'Bu Sri', creditLimit: 95_000_000, terms: 'Net 7', rating: 3.5 },
  { id: 'CUS-008', code: 'CUS-008', name: 'PT Digital Kreatif', type: 'customer', npwp: '17.888.999.0-112.000', city: 'Jakarta', contact: 'Pak Reza', creditLimit: 60_000_000, terms: 'Net 30', rating: 4.2 },
]

export const vendors: Partner[] = [
  { id: 'VEN-001', code: 'VEN-001', name: 'CV Sinar Tani Makmur', type: 'vendor', npwp: '20.111.222.3-405.000', city: 'Lampung', contact: 'Pak Samsul', terms: 'Net 30', rating: 4.5, category: 'Bahan baku pertanian' },
  { id: 'VEN-002', code: 'VEN-002', name: 'PT Sinar Elektro Plating', type: 'vendor', npwp: '21.222.333.4-506.000', city: 'Bekasi', contact: 'Pak Herman', terms: 'Net 30', rating: 4.2, category: 'Subkontraktor plating' },
  { id: 'VEN-003', code: 'VEN-003', name: 'PT Kimia Prima Sentosa', type: 'vendor', npwp: '22.333.444.5-607.000', city: 'Tangerang', contact: 'Bu Ida', terms: 'Net 45', rating: 3.8, category: 'Bahan kimia' },
  { id: 'VEN-004', code: 'VEN-004', name: 'CV Plastik Nusantara', type: 'vendor', npwp: '23.444.555.6-708.000', city: 'Bekasi', contact: 'Pak Yanto', terms: 'Net 30', rating: 4.0, category: 'Kemasan' },
  { id: 'VEN-005', code: 'VEN-005', name: 'PT Logistik Cepat Indonesia', type: 'vendor', npwp: '24.555.666.7-809.000', city: 'Jakarta', contact: 'Pak Dani', terms: 'Net 15', rating: 4.1, category: 'Jasa angkutan' },
  { id: 'VEN-006', code: 'VEN-006', name: 'PT Baja Utama', type: 'vendor', npwp: '25.666.777.8-910.000', city: 'Surabaya', contact: 'Pak Halim', terms: 'Net 60', rating: 4.4, category: 'Baja & logam' },
  { id: 'VEN-007', code: 'VEN-007', name: 'CV Sumber Pangan', type: 'vendor', npwp: '26.777.888.9-011.000', city: 'Karawang', contact: 'Bu Warni', terms: 'Net 30', rating: 3.6, category: 'FMCG' },
  { id: 'VEN-008', code: 'VEN-008', name: 'PT Elektronik Importir Jaya', type: 'vendor', npwp: '27.888.999.0-112.000', city: 'Jakarta', contact: 'Pak Lie', terms: 'Net 45', rating: 4.5, category: 'Elektronik impor' },
]

const itemSeed: [string, string, string, string, number, number, 'FIFO' | 'WAC', boolean, boolean][] = [
  ['FG-1001', 'Minyak Goreng Sania 1L', 'FMCG', 'PCS', 15_500, 18_500, 'WAC', false, false],
  ['FG-1002', 'Gula Pasir Gulaku 1kg', 'FMCG', 'PCS', 14_000, 17_000, 'WAC', false, false],
  ['FG-1003', 'Tepung Terigu Segitiga Biru 25kg', 'FMCG', 'SAK', 262_000, 298_000, 'WAC', true, false],
  ['FG-1004', 'Kopi Kapal Api Sachet Isi 10', 'FMCG', 'BOX', 13_200, 16_000, 'WAC', false, false],
  ['FG-1005', 'Sabun Mandi Cair Lifebuoy 750ml', 'FMCG', 'PCS', 17_800, 21_500, 'WAC', false, false],
  ['FG-1006', 'Deterjen Rinso Bubuk 800g', 'FMCG', 'PCS', 12_400, 15_500, 'WAC', false, false],
  ['FG-1007', 'Beras Rojolele Premium 5kg', 'FMCG', 'PCS', 62_000, 74_000, 'WAC', true, false],
  ['FG-1008', 'Mie Instan Indomie Karton (40 pcs)', 'FMCG', 'CTN', 118_000, 140_000, 'WAC', false, false],
  ['EL-2001', 'LED TV Polytron 32"', 'Elektronik', 'PCS', 1_850_000, 2_199_000, 'FIFO', false, true],
  ['EL-2002', 'Kulkas Sharp 2 Pintu SJ-172', 'Elektronik', 'PCS', 3_150_000, 3_799_000, 'FIFO', false, true],
  ['EL-2003', 'Rice Cooker Miyako 1.8L Digital', 'Elektronik', 'PCS', 385_000, 465_000, 'FIFO', false, true],
  ['EL-2004', 'Kipas Angin Maspion Berdiri', 'Elektronik', 'PCS', 210_000, 265_000, 'FIFO', false, false],
  ['EL-2005', 'Blender Philips Multifungsi', 'Elektronik', 'PCS', 460_000, 565_000, 'FIFO', false, true],
  ['EL-2006', 'Smartphone Samsung A16 8/128', 'Elektronik', 'PCS', 2_310_000, 2_799_000, 'FIFO', false, true],
  ['RM-3001', 'Pelat Baja SPCC 1.2mm', 'Bahan Baku', 'LBR', 88_000, 110_000, 'WAC', true, false],
  ['RM-3002', 'Baja Kanal C 100x50 x 6m', 'Bahan Baku', 'BTG', 415_000, 498_000, 'WAC', false, false],
  ['RM-3003', 'Cat Powder Coating RAL 9010', 'Bahan Baku', 'KG', 78_000, 96_000, 'WAC', true, false],
  ['RM-3004', 'Elektroda Plating Tembaga', 'Bahan Baku', 'KG', 132_000, 165_000, 'WAC', false, false],
  ['RM-3005', 'Lem Fluksi Solder', 'Bahan Baku', 'LTR', 96_000, 118_000, 'WAC', false, false],
  ['SP-4001', 'Bearing SKF 6204', 'Sparepart', 'PCS', 42_000, 58_000, 'FIFO', false, true],
  ['SP-4002', 'V Belt Mitsuboshi A-38', 'Sparepart', 'PCS', 28_000, 39_000, 'FIFO', false, false],
  ['SP-4003', 'Seal Kit Hidrolik 40mm', 'Sparepart', 'SET', 175_000, 235_000, 'FIFO', false, false],
  ['CG-5001', 'Kardus Duplex 60x40x35', 'Kemasan', 'PCS', 3_200, 4_500, 'WAC', false, false],
  ['CG-5002', 'Stretch Film 500mm x 500m', 'Kemasan', 'ROLL', 42_000, 55_000, 'WAC', false, false],
  ['CG-5003', 'Bubble Wrap 100m x 60cm', 'Kemasan', 'ROLL', 68_000, 88_000, 'WAC', false, false],
  ['SV-6001', 'Jasa Pemasangan Rak Display', 'Jasa', 'JSA', 450_000, 600_000, 'WAC', false, false],
  ['SV-6002', 'Jasa Pengangkutan Kota', 'Jasa', 'TRP', 850_000, 1_100_000, 'WAC', false, false],
  ['SV-6003', 'Jasa Service Mesin Produksi', 'Jasa', 'JSA', 1_250_000, 1_650_000, 'WAC', false, false],
]

export const items: Item[] = itemSeed.map(([code, name, category, uom, cost, price, method, trackLot, trackSerial], i) => {
  const stock: Record<string, number> = {}
  if (category === 'Bahan Baku' || category === 'Sparepart') stock['WH-CKR'] = int(40, 800)
  else if (code.startsWith('SV-')) {
    // services carry no stock
  } else {
    stock['WH-JKT'] = int(30, 1_200)
    if (rng() > 0.45) stock['WH-SBY'] = int(20, 700)
    if (rng() > 0.75) stock['WH-MDN'] = int(10, 400)
  }
  return {
    id: `ITM-${String(i + 1).padStart(4, '0')}`,
    code, name, category, uom, cost, price, method, trackLot, trackSerial,
    stock, reorderPoint: int(25, 120), min: int(10, 60),
  }
})

export const departments: { id: string; name: { id: string; en: string } }[] = [
  { id: 'DEP-DIR', name: { id: 'Direksi', en: 'Board' } },
  { id: 'DEP-FIN', name: { id: 'Keuangan & Akuntansi', en: 'Finance & Accounting' } },
  { id: 'DEP-SLS', name: { id: 'Penjualan & Pemasaran', en: 'Sales & Marketing' } },
  { id: 'DEP-PRC', name: { id: 'Pengadaan', en: 'Procurement' } },
  { id: 'DEP-INV', name: { id: 'Gudang & Logistik', en: 'Warehouse & Logistics' } },
  { id: 'DEP-PRD', name: { id: 'Produksi', en: 'Production' } },
  { id: 'DEP-HCM', name: { id: 'SDM & Umum', en: 'HR & General Affairs' } },
  { id: 'DEP-IT', name: { id: 'Teknologi Informasi', en: 'IT' } },
  { id: 'DEP-PRJ', name: { id: 'Divisi Proyek', en: 'Project Division' } },
]

const employeeSeed: [string, string, string, string, 'PKWTT' | 'PKWT', number, 'A' | 'B' | 'C'][] = [
  ['Budi Santoso', 'DEP-PRD', 'Operator Produksi', 'Yusuf Ramadhan', 'PKWTT', 5_200_000, 'A'],
  ['Siti Rahmawati', 'DEP-HCM', 'HR & Payroll Manager', 'Hendra Wibowo', 'PKWTT', 12_500_000, 'B'],
  ['Andi Wijaya', 'DEP-FIN', 'AP Clerk', 'Hendra Wibowo', 'PKWTT', 7_800_000, 'A'],
  ['Dewi Lestari', 'DEP-FIN', 'AR Clerk', 'Hendra Wibowo', 'PKWTT', 7_800_000, 'A'],
  ['Rudi Hartono', 'DEP-INV', 'Kepala Gudang', 'Hendra Wibowo', 'PKWTT', 10_400_000, 'B'],
  ['Hendra Wibowo', 'DEP-DIR', 'Chief Financial Officer', 'Direktur', 'PKWTT', 38_000_000, 'C'],
  ['Ratna Sari', 'DEP-PRC', 'Purchasing Staff', 'Hendra Wibowo', 'PKWTT', 8_600_000, 'A'],
  ['Tono Prakoso', 'DEP-SLS', 'Account Executive', 'Maya Anggraini', 'PKWTT', 9_200_000, 'A'],
  ['Eko Nugroho', 'DEP-INV', 'Staf Gudang Surabaya', 'Rudi Hartono', 'PKWTT', 6_400_000, 'A'],
  ['Agus Prasetyo', 'DEP-INV', 'Staf Gudang Medan', 'Rudi Hartono', 'PKWT', 5_900_000, 'A'],
  ['Maya Anggraini', 'DEP-SLS', 'Sales Manager', 'Hendra Wibowo', 'PKWTT', 18_700_000, 'B'],
  ['Bambang Iriawan', 'DEP-PRD', 'Supervisor Produksi', 'Yusuf Ramadhan', 'PKWTT', 11_300_000, 'B'],
  ['Citra Maharani', 'DEP-SLS', 'Marketing Executive', 'Maya Anggraini', 'PKWT', 6_800_000, 'A'],
  ['Dian Puspitasari', 'DEP-HCM', 'Admin HR', 'Siti Rahmawati', 'PKWTT', 5_600_000, 'A'],
  ['Fajar Ramadhan', 'DEP-IT', 'IT Support', 'Hendra Wibowo', 'PKWT', 7_400_000, 'A'],
  ['Gita Wulandari', 'DEP-FIN', 'Staff Akuntansi', 'Hendra Wibowo', 'PKWTT', 8_100_000, 'A'],
  ['Hasan Basri', 'DEP-INV', 'Driver Gudang', 'Rudi Hartono', 'PKWTT', 5_400_000, 'A'],
  ['Indah Permata', 'DEP-SLS', 'Telemarketing', 'Maya Anggraini', 'PKWT', 5_200_000, 'A'],
  ['Joko Susilo', 'DEP-INV', 'Staf Gudang BCP', 'Wahyu Nugraha', 'PKWTT', 6_100_000, 'A'],
  ['Kartika Sari', 'DEP-PRD', 'QA Inspector', 'Bambang Iriawan', 'PKWTT', 7_200_000, 'A'],
  ['Lukman Hakim', 'DEP-PRD', 'Operator Produksi', 'Bambang Iriawan', 'PKWT', 5_300_000, 'A'],
  ['Yusuf Ramadhan', 'DEP-PRD', 'Plant Manager', 'Hendra Wibowo', 'PKWTT', 24_500_000, 'C'],
]

export const employees: Employee[] = employeeSeed.map(([name, department, position, manager, employment, baseSalary, pph21Category], i) => {
  const first = name.split(' ')[0].toLowerCase()
  const last = name.split(' ')[1]?.toLowerCase() ?? 'averro'
  const year = 2018 + (i % 8)
  return {
    id: `EMP-${String(i + 1).padStart(4, '0')}`,
    nik: `327101${String(90 + i)}${String(1000 + i * 7).slice(-4)}`,
    name,
    email: `${first}.${last}@majujaya.co.id`,
    department,
    position,
    manager,
    joinDate: `${year}-0${1 + (i % 9)}-15`,
    employment,
    baseSalary,
    bpjs: true,
    pph21Category,
    status: i === 17 ? 'on_leave' : 'active',
  }
})

export const projects: Project[] = [
  { id: 'PRJ-001', code: 'PRJ-2026-0001', name: 'Workshop Pondasi & Struktur', customerId: 'CUS-006', pm: 'Wahyu Nugraha', contractValue: 8_400_000_000, start: '2026-07-01', end: '2027-06-30', progress: 42, margin: 14.5, status: 'IN_PROGRESS' },
  { id: 'PRJ-002', code: 'PRJ-2026-0002', name: 'Renovasi Showroom MJS', customerId: 'CUS-001', pm: 'Wahyu Nugraha', contractValue: 1_250_000_000, start: '2026-09-15', end: '2026-12-15', progress: 68, margin: 18.2, status: 'IN_PROGRESS' },
  { id: 'PRJ-003', code: 'PRJ-2026-0003', name: 'Instalasi Rak Gudang Otomatis', customerId: 'CUS-004', pm: 'Wahyu Nugraha', contractValue: 650_000_000, start: '2026-10-01', end: '2026-12-10', progress: 91, margin: 11.8, status: 'IN_PROGRESS' },
]

/** Chart of accounts — SAK EP template for a distributor/manufacturing group. */
const coaSeed: [string, string, string, string, string | null, boolean, 'debit' | 'credit'][] = [
  ['1', 'AKTIVA', 'Aset', '', null, false, 'debit'],
  ['11', 'Aktiva Lancar', 'Aset', '1', '1', false, 'debit'],
  ['111', 'Kas dan Setara Kas', 'Aset', '11', '11', false, 'debit'],
  ['1111', 'Kas Besar', 'Aset', '111', '111', true, 'debit'],
  ['1112', 'Kas Kecil', 'Aset', '111', '111', true, 'debit'],
  ['1113', 'Bank — BCA Giro Operasional', 'Aset', '111', '111', true, 'debit'],
  ['1114', 'Bank — Mandiri Payroll', 'Aset', '111', '111', true, 'debit'],
  ['112', 'Piutang Usaha', 'Aset', '11', '11', false, 'debit'],
  ['1121', 'Piutang Usaha Dagang', 'Aset', '112', '112', true, 'debit'],
  ['1122', 'Cadangan Kerugian Piutang (CKPN)', 'Aset', '112', '112', true, 'credit'],
  ['113', 'Persediaan', 'Aset', '11', '11', false, 'debit'],
  ['1131', 'Persediaan Barang Dagang', 'Aset', '113', '113', true, 'debit'],
  ['1132', 'Persediaan Bahan Baku', 'Aset', '113', '113', true, 'debit'],
  ['1133', 'Persediaan Barang Dalam Proses (WIP)', 'Aset', '113', '113', true, 'debit'],
  ['1134', 'Persediaan Barang Jadi', 'Aset', '113', '113', true, 'debit'],
  ['1135', 'Akrual Penerimaan (GR/IR)', 'Aset', '113', '113', true, 'debit'],
  ['114', 'Pajak Dibayar di Muka', 'Aset', '11', '11', false, 'debit'],
  ['1141', 'PPN Masukan', 'Aset', '114', '114', true, 'debit'],
  ['1142', 'PPh 22 Dibayar di Muka', 'Aset', '114', '114', true, 'debit'],
  ['1143', 'PPh 23 Dibayar di Muka', 'Aset', '114', '114', true, 'debit'],
  ['115', 'Uang Muka', 'Aset', '11', '11', false, 'debit'],
  ['1151', 'Uang Muka Pemasok', 'Aset', '115', '115', true, 'debit'],
  ['1152', 'Uang Muka Karyawan', 'Aset', '115', '115', true, 'debit'],
  ['12', 'Aktiva Tetap', 'Aset', '1', '1', false, 'debit'],
  ['121', 'Aset Tetap Berwujud', 'Aset', '12', '12', false, 'debit'],
  ['1211', 'Kendaraan', 'Aset', '121', '121', true, 'debit'],
  ['1212', 'Mesin dan Peralatan', 'Aset', '121', '121', true, 'debit'],
  ['1213', 'Bangunan', 'Aset', '121', '121', true, 'debit'],
  ['122', 'Akumulasi Depresiasi', 'Aset', '12', '12', false, 'credit'],
  ['1221', 'Akum. Depresiasi Kendaraan', 'Aset', '122', '122', true, 'credit'],
  ['1222', 'Akum. Depresiasi Mesin', 'Aset', '122', '122', true, 'credit'],
  ['2', 'LIABILITAS', 'Liabilitas', '', null, false, 'credit'],
  ['21', 'Liabilitas Jangka Pendek', 'Liabilitas', '2', '2', false, 'credit'],
  ['211', 'Utang Usaha', 'Liabilitas', '21', '21', false, 'credit'],
  ['2111', 'Utang Usaha Dagang', 'Liabilitas', '211', '211', true, 'credit'],
  ['2112', 'Utang Subkontraktor', 'Liabilitas', '211', '211', true, 'credit'],
  ['212', 'Utang Pajak', 'Liabilitas', '21', '21', false, 'credit'],
  ['2121', 'PPN Keluaran', 'Liabilitas', '212', '212', true, 'credit'],
  ['2122', 'Utang PPh 21', 'Liabilitas', '212', '212', true, 'credit'],
  ['2123', 'Utang PPh 23', 'Liabilitas', '212', '212', true, 'credit'],
  ['213', 'Gaji dan Tunjangan', 'Liabilitas', '21', '21', false, 'credit'],
  ['2131', 'Utang Gaji', 'Liabilitas', '213', '213', true, 'credit'],
  ['2132', 'Utang BPJS', 'Liabilitas', '213', '213', true, 'credit'],
  ['2133', 'Utang THR', 'Liabilitas', '213', '213', true, 'credit'],
  ['3', 'EKUITAS', 'Ekuitas', '', null, false, 'credit'],
  ['31', 'Modal', 'Ekuitas', '3', '3', false, 'credit'],
  ['311', 'Modal Disetor', 'Ekuitas', '31', '31', true, 'credit'],
  ['312', 'Laba Ditahan', 'Ekuitas', '31', '31', true, 'credit'],
  ['4', 'PENDAPATAN', 'Pendapatan', '', null, false, 'credit'],
  ['41', 'Pendapatan Usaha', 'Pendapatan', '4', '4', false, 'credit'],
  ['411', 'Penjualan Barang Dagang', 'Pendapatan', '41', '41', true, 'credit'],
  ['412', 'Pendapatan Jasa', 'Pendapatan', '41', '41', true, 'credit'],
  ['413', 'Pendapatan Proyek', 'Pendapatan', '41', '41', true, 'credit'],
  ['42', 'Pendapatan Lain-lain', 'Pendapatan', '4', '4', false, 'credit'],
  ['421', 'Laba Selisih Kurs', 'Pendapatan', '42', '42', true, 'credit'],
  ['5', 'BEBAN', 'Beban', '', null, false, 'debit'],
  ['51', 'Harga Pokok Penjualan', 'Beban', '5', '5', false, 'debit'],
  ['511', 'HPP Barang Dagang', 'Beban', '51', '51', true, 'debit'],
  ['512', 'Beban Bahan Baku', 'Beban', '51', '51', true, 'debit'],
  ['52', 'Beban Usaha', 'Beban', '5', '5', false, 'debit'],
  ['521', 'Beban Gaji dan Tunjangan', 'Beban', '52', '52', true, 'debit'],
  ['522', 'Beban BPJS', 'Beban', '52', '52', true, 'debit'],
  ['523', 'Beban Sewa', 'Beban', '52', '52', true, 'debit'],
  ['524', 'Beban Utilitas', 'Beban', '52', '52', true, 'debit'],
  ['525', 'Beban Transportasi dan Pengiriman', 'Beban', '52', '52', true, 'debit'],
  ['526', 'Beban Perlengkapan', 'Beban', '52', '52', true, 'debit'],
  ['527', 'Beban Depresiasi', 'Beban', '52', '52', true, 'debit'],
  ['528', 'Beban Jasa Profesional', 'Beban', '52', '52', true, 'debit'],
  ['53', 'Beban Lain-lain', 'Beban', '5', '5', false, 'debit'],
  ['531', 'Rugi Selisih Kurs', 'Beban', '53', '53', true, 'debit'],
  ['532', 'Kerugian Persediaan (Scrap)', 'Beban', '53', '53', true, 'debit'],
]

export const accounts: Account[] = coaSeed.map(([code, nameId, type, , parent, isPostable, normal], _i) => ({
  id: `ACC-${code}`,
  code,
  name: { id: nameId, en: nameId },
  type: type as Account['type'],
  parent: parent === '' ? null : parent,
  isPostable,
  normal: normal as 'debit' | 'credit',
}))

/** Tax codes — effective-dated configuration data (PMK 131/2024 etc., verified 2026-12). */
export const taxCodes: TaxCode[] = [
  { code: 'PPN-STD', name: { id: 'PPN 11% efektif (DPP Nilai Lain 11/12)', en: 'VAT 11% effective (Other-base DPP 11/12)' }, rate: 0.11, effectiveFrom: '2025-01-01', kind: 'PPN', note: { id: 'PMK 131/2024 — tarif 12% atas DPP nilai lain 11/12 untuk barang non-mewah', en: 'PMK 131/2024 — 12% rate on 11/12 other-base DPP for non-luxury goods' } },
  { code: 'PPN-MLX', name: { id: 'PPN 12% barang mewah (DPP penuh)', en: 'VAT 12% luxury goods (full DPP)' }, rate: 0.12, effectiveFrom: '2025-01-01', kind: 'PPN' },
  { code: 'PPH-23', name: { id: 'PPh Pasal 23 — Jasa 2%', en: 'Income Tax Art. 23 — Services 2%' }, rate: 0.02, effectiveFrom: '2024-01-01', kind: 'PPh' },
  { code: 'PPH-22-IMP', name: { id: 'PPh Pasal 22 — Impor Umum 2,5%', en: 'Income Tax Art. 22 — General Import 2.5%' }, rate: 0.025, effectiveFrom: '2017-04-01', kind: 'PPh' },
  { code: 'PPH-42-KON', name: { id: 'PPh Pasal 4(2) — Konstruksi Menengah/Besar 2,65%', en: 'Final Tax Art. 4(2) — Construction M/L 2.65%' }, rate: 0.0265, effectiveFrom: '2022-04-29', kind: 'PPh' },
  { code: 'PPH-42-KECIL', name: { id: 'PPh Pasal 4(2) — Konstruksi Kecil 1,75%', en: 'Final Tax Art. 4(2) — Small Construction 1.75%' }, rate: 0.0175, effectiveFrom: '2022-04-29', kind: 'PPh' },
  { code: 'BPJS-JHT-E', name: { id: 'BPJS JHT — Pemberi Kerja 3,7%', en: 'BPJS JHT — Employer 3.7%' }, rate: 0.037, effectiveFrom: '2026-03-01', kind: 'BPJS' },
  { code: 'BPJS-JHT-W', name: { id: 'BPJS JHT — Pekerja 2%', en: 'BPJS JHT — Employee 2%' }, rate: 0.02, effectiveFrom: '2026-03-01', kind: 'BPJS' },
  { code: 'BPJS-JP-E', name: { id: 'BPJS JP — Pemberi Kerja 2% (plafon Rp 11.086.300)', en: 'BPJS JP — Employer 2% (cap IDR 11,086,300)' }, rate: 0.02, effectiveFrom: '2026-03-01', kind: 'BPJS' },
  { code: 'BPJS-JP-W', name: { id: 'BPJS JP — Pekerja 1%', en: 'BPJS JP — Employee 1%' }, rate: 0.01, effectiveFrom: '2026-03-01', kind: 'BPJS' },
  { code: 'BPJS-JKK', name: { id: 'BPJS JKK — 0,24% (kelas risiko rendah)', en: 'BPJS JKK — 0.24% (low risk class)' }, rate: 0.0024, effectiveFrom: '2026-01-01', kind: 'BPJS' },
  { code: 'BPJS-JKM', name: { id: 'BPJS JKM — 0,30%', en: 'BPJS JKM — 0.30%' }, rate: 0.003, effectiveFrom: '2026-01-01', kind: 'BPJS' },
  { code: 'BPJS-JKN-E', name: { id: 'BPJS Kesehatan — Pemberi Kerja 4% (plafon Rp 12.000.000)', en: 'BPJS Health — Employer 4% (cap IDR 12,000,000)' }, rate: 0.04, effectiveFrom: '2026-01-01', kind: 'BPJS' },
  { code: 'BPJS-JKN-W', name: { id: 'BPJS Kesehatan — Pekerja 1%', en: 'BPJS Health — Employee 1%' }, rate: 0.01, effectiveFrom: '2026-01-01', kind: 'BPJS' },
  { code: 'BPJS-JKP', name: { id: 'BPJS JKP — Pemberi Kerja 0,24% (total 0,46%)', en: 'BPJS JKP — Employer 0.24% (total 0.46%)' }, rate: 0.0024, effectiveFrom: '2026-01-01', kind: 'BPJS' },
]

/** Fiscal periods — generated relative to the current month (5 statuses, ADR-005). */
export function buildPeriods(): FiscalPeriod[] {
  const now = new Date()
  const out: FiscalPeriod[] = []
  for (let k = -14; k <= 2; k++) {
    const d = new Date(now.getFullYear(), now.getMonth() + k, 1)
    const period = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    let status: FiscalPeriod['status']
    if (k > 0) status = 'FUTURE'
    else if (k === 0 || k === -1) status = 'OPEN'
    else if (k === -2) status = 'OPEN'
    else if (k === -3) status = 'SOFT_CLOSED'
    else if (d.getFullYear() < now.getFullYear() && d.getMonth() === 11) status = 'YEAR_CLOSED'
    else status = 'HARD_CLOSED'
    out.push({ period, year: d.getFullYear(), month: d.getMonth() + 1, status })
  }
  return out
}

export const periods = buildPeriods()

/** Aggregate handle for seeds. */
export const db: MockDbHandle = {
  companies, warehouses, users, customers, vendors, items, accounts, employees, projects, periods, taxCodes, departments,
  projectsList: projects.map((p) => p.name),
}

export function pickPartner(type: 'customer' | 'vendor', id?: string): Partner | undefined {
  const list = type === 'customer' ? customers : vendors
  return list.find((p) => p.id === id) ?? pick(list)
}

export default db
