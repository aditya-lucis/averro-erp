/** Shared domain types for the Averro frontend. */

export interface L {
  id: string
  en: string
}

export type Locale = 'id' | 'en'

export function resolveL(l: L | undefined, locale: Locale): string {
  if (!l) return ''
  return locale === 'id' ? l.id : l.en
}

/* ── Table / form configuration ─────────────────────────────────── */

export type ColumnType =
  | 'text' | 'money' | 'qty' | 'number' | 'percent' | 'date' | 'datetime'
  | 'status' | 'pill' | 'bool' | 'period'

export interface ColumnDef {
  key: string
  label: L
  type?: ColumnType
  align?: 'left' | 'right' | 'center'
  width?: string
  sortable?: boolean
  hidden?: boolean
  /** For 'pill' columns: value → presentation */
  pills?: Record<string, { label?: L; class: string }>
}

export interface FilterDef {
  key: string
  label: L
  type: 'text' | 'select' | 'dateRange' | 'status'
  options?: { value: string; label: L }[]
}

export type FieldType =
  | 'text' | 'textarea' | 'number' | 'money' | 'qty' | 'date'
  | 'select' | 'searchselect' | 'checkbox' | 'percent' | 'period'

export interface FieldSchema {
  key: string
  label: L
  type: FieldType
  required?: boolean
  options?: { value: string; label: L }[]
  optionSource?: string
  min?: number
  max?: number
  step?: number
  help?: L
  placeholder?: string
  defaultValue?: unknown
  colSpan?: 1 | 2 | 3
  /** Field disabled for posted documents (default for all when posted). */
}

export interface LineItemSchema {
  label: L
  columns: FieldSchema[]
  min?: number
}

export interface DocActionDef {
  key: string
  label: L
  permission: string
  fromStatuses: string[]
  toStatus: string
  variant?: 'primary' | 'danger' | 'warning' | 'outline' | 'ghost'
  confirm?: { title: L; body: L; reason?: boolean }
  endpoint: string
  icon?: string
}

export interface StatDef {
  label: L
  value: string
  hint?: L
  tone?: 'default' | 'positive' | 'negative' | 'warning'
  icon?: string
}

export interface DetailSection {
  title: L
  type: 'fields' | 'lines' | 'totals' | 'custom'
  fields?: { key: string; label: L; type?: ColumnType }[]
}

export interface ApprovalStep {
  step: number
  roleName: L
  approver: string
  status: 'pending' | 'approved' | 'rejected' | 'current'
  at?: string
  comment?: string
}

export interface AuditEvent {
  at: string
  actor: string
  action: string
  detail?: string
}

/** Base envelope shared by every transactional document. */
export interface BaseDoc {
  id: string
  docNumber: string
  docDate: string
  status: string
  companyId: string
  amount: number
  currency: 'IDR'
  description?: string
  counterparty?: { id?: string; code?: string; name: string }
  lines?: Record<string, unknown>[]
  dims?: Record<string, string>
  warehouseId?: string
  dueDate?: string
  createdBy: string
  createdAt: string
  updatedAt: string
  approvalTrail?: ApprovalStep[]
  auditTrail?: AuditEvent[]
  journalRef?: string
  meta?: Record<string, unknown>
  [key: string]: unknown
}

/** Full document-type configuration consumed by generic list/detail/form pages. */
export interface DocTypeDef {
  key: string
  module: string
  title: L
  singular: L
  numberPrefix: string
  permissionBase: string
  icon: string
  routePath: string
  /** API resource segment, e.g. 'finance/journals' — mirrors backend path. */
  resource: string
  columns: ColumnDef[]
  filters?: FilterDef[]
  form?: { fields: FieldSchema[]; lines?: LineItemSchema }
  actions?: DocActionDef[]
  editableStatuses?: string[]
  detailSections?: DetailSection[]
  seed: (ctx: SeedContext) => BaseDoc[]
  stats?: (rows: BaseDoc[]) => StatDef[]
  listBadges?: (row: BaseDoc) => string[]
}

export interface SeedContext {
  rng: () => number
  pick: <T>(arr: T[]) => T
  int: (min: number, max: number) => number
  intStep: (min: number, max: number, step: number) => number
  /** Deterministic pick weighted by rng */
  weighted: <T>(arr: [T, number][]) => T
  db: MockDbHandle
}

/** Handle exposed to seeds (read-only view of master data). */
export interface MockDbHandle {
  companies: Company[]
  warehouses: Warehouse[]
  users: DemoUser[]
  customers: Partner[]
  vendors: Partner[]
  items: Item[]
  accounts: Account[]
  employees: Employee[]
  projects: Project[]
  periods: FiscalPeriod[]
  taxCodes: TaxCode[]
  departments: { id: string; name: L }[]
  projectsList: string[]
  [key: string]: unknown
}

export interface Company {
  id: string
  code: string
  name: string
  legalForm: 'PT' | 'CV'
  npwp: string
  address: string
  city: string
  currency: 'IDR'
  book: string
  isDefault?: boolean
}

export interface Warehouse {
  id: string
  code: string
  name: string
  companyId: string
  city: string
  manager: string
  bins: number
}

export interface DemoUser {
  id: string
  email: string
  name: string
  role: string
  roleLabel: L
  companyId: string
  title: string
  avatarInitials: string
  password: string
}

export interface Partner {
  id: string
  code: string
  name: string
  type: 'customer' | 'vendor'
  npwp?: string
  city: string
  contact: string
  creditLimit?: number
  terms: string
  rating?: number
  category?: string
  isBlacklisted?: boolean
}

export interface Item {
  id: string
  code: string
  name: string
  category: string
  uom: string
  cost: number
  price: number
  method: 'FIFO' | 'WAC'
  trackLot: boolean
  trackSerial: boolean
  stock: Record<string, number>
  reorderPoint: number
  min: number
}

export interface Account {
  id: string
  code: string
  name: L
  type: 'Aset' | 'Liabilitas' | 'Ekuitas' | 'Pendapatan' | 'Beban'
  parent: string | null
  isPostable: boolean
  normal: 'debit' | 'credit'
}

export interface Employee {
  id: string
  nik: string
  name: string
  email: string
  department: string
  position: string
  manager: string
  joinDate: string
  employment: 'PKWTT' | 'PKWT'
  baseSalary: number
  bpjs: boolean
  pph21Category: 'A' | 'B' | 'C'
  status: 'active' | 'on_leave' | 'resigned'
}

export interface Project {
  id: string
  code: string
  name: string
  customerId: string
  pm: string
  contractValue: number
  start: string
  end: string
  progress: number
  margin: number
  status: string
}

export interface FiscalPeriod {
  period: string
  year: number
  month: number
  status: 'FUTURE' | 'OPEN' | 'SOFT_CLOSED' | 'HARD_CLOSED' | 'YEAR_CLOSED'
}

export interface TaxCode {
  code: string
  name: L
  rate: number
  effectiveFrom: string
  effectiveTo?: string
  kind: 'PPN' | 'PPh' | 'BPJS' | 'LAIN'
  note?: L
}

export interface NotificationItem {
  id: string
  kind: 'approval' | 'info' | 'warning' | 'ai'
  title: L
  body: L
  at: string
  read: boolean
  link?: { to: string }
}
