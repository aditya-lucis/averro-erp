<script setup lang="ts">
import { computed, type Component } from 'vue'
import {
  Landmark, ShoppingCart, Boxes, Briefcase, Factory, Users, KanbanSquare, BarChart3, Sparkles, Settings2,
  FileText, BookOpen, Receipt, Banknote, Building2, CreditCard, Percent, CalendarClock, PiggyBank,
  ClipboardList, Truck, PackageSearch, Package, ArrowLeftRight, Scale, Barcode, Layers, Warehouse,
  Flame, TrendingUp, TrendingDown, Trophy, Target, ClipboardCheck, Wrench, Gauge, Boxes as Boxes2, FileSpreadsheet,
  Search, Bell, User, LogOut, Moon, Sun, Languages, Command, ChevronRight, ChevronDown, ChevronUp,
  ChevronsUpDown, Plus, Filter, Download, Printer, X, Check, AlertTriangle, Info, CheckCircle2,
  XCircle, MoreHorizontal, Eye, Pencil, Trash2, Send, Undo2, ShieldCheck, Lock, Key, History, Cpu,
  Bot, MessageSquareText, ScanLine, Lightbulb, LineChart, PieChart, Table2, Save, RefreshCw,
  Globe, Plug, Webhook, FlaskConical, HeartPulse, Activity, LayoutDashboard, ListChecks, GitBranch,
  Timer, Coins, Wallet, ArrowUpRight, ArrowDownRight, CircleDot, Flag, Star, MapPin, Mail, Phone,
} from 'lucide-vue-next'

/** Central icon registry — config-driven UIs reference icons by name. */
const registry: Record<string, Component> = {
  finance: Landmark, procurement: ShoppingCart, inventory: Boxes, sales: Briefcase,
  production: Factory, hcm: Users, project: KanbanSquare, bi: BarChart3, ai: Sparkles,
  wisdom: Sparkles, admin: Settings2, file: FileText, journal: BookOpen, receipt: Receipt,
  banknote: Banknote, building: Building2, card: CreditCard, percent: Percent, calendar: CalendarClock,
  piggy: PiggyBank, clipboard: ClipboardList, truck: Truck, packageSearch: PackageSearch, package: Package,
  transfer: ArrowLeftRight, scale: Scale, barcode: Barcode, layers: Layers, warehouse: Warehouse,
  flame: Flame, trendUp: TrendingUp, target: Target, clipboardCheck: ClipboardCheck, wrench: Wrench,
  gauge: Gauge, boxes: Boxes2, spreadsheet: FileSpreadsheet, search: Search, bell: Bell, user: User,
  logout: LogOut, moon: Moon, sun: Sun, languages: Languages, command: Command,
  chevronRight: ChevronRight, chevronDown: ChevronDown, chevronUp: ChevronUp, chevronsUpDown: ChevronsUpDown,
  plus: Plus, filter: Filter, download: Download, print: Printer, x: X, check: Check,
  warning: AlertTriangle, info: Info, checkCircle: CheckCircle2, xCircle: XCircle, more: MoreHorizontal,
  eye: Eye, pencil: Pencil, trash: Trash2, send: Send, undo: Undo2, shield: ShieldCheck, lock: Lock,
  key: Key, history: History, cpu: Cpu, bot: Bot, chat: MessageSquareText, scan: ScanLine,
  bulb: Lightbulb, lineChart: LineChart, pieChart: PieChart, table: Table2, save: Save,
  refresh: RefreshCw, globe: Globe, plug: Plug, webhook: Webhook, flask: FlaskConical,
  heartbeat: HeartPulse, activity: Activity, dashboard: LayoutDashboard, listChecks: ListChecks,
  gitBranch: GitBranch, timer: Timer, coins: Coins, wallet: Wallet, arrowUpRight: ArrowUpRight,
  arrowDownRight: ArrowDownRight, dot: CircleDot, flag: Flag, star: Star, mapPin: MapPin,
  mail: Mail, phone: Phone,
  /* Tambahan hasil audit bug: kunci dipakai di nav/halaman tapi belum terdaftar —
     sebelumnya memuat ikon fallback yang salah (FileText). */
  chart: BarChart3, trophy: Trophy, alert: AlertTriangle, book: BookOpen,
  factory: Factory, users: Users, trendDown: TrendingDown,
}

const props = defineProps<{ name: string; size?: number | string }>()
const comp = computed(() => registry[props.name] ?? FileText)
</script>

<template>
  <component :is="comp" :size="size ?? 16" aria-hidden="true" />
</template>
