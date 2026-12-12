<script setup lang="ts">
import { computed, type Component } from 'vue'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart2,
  Calendar,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Download,
  Edit,
  Eye,
  FileText,
  Filter,
  GitBranch,
  History,
  Info,
  Layers,
  List,
  MapPin,
  MoreVertical,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Settings,
  Shield,
  Sparkles,
  Star,
  Target,
  Trash2,
  Trophy,
  Upload,
  User,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  X,
  XCircle,
} from 'lucide-vue-next'

const props = defineProps<{
  icon?: string
}>()

const iconMap: Record<string, Component> = {
  plus: Plus,
  search: Search,
  magnifer: Search,
  cup: Trophy,
  trophy: Trophy,
  ranking: Award,
  medal: Award,
  calendar: Calendar,
  'calendar-add': CalendarPlus,
  clock: Clock,
  shield: Shield,
  users: Users,
  user: User,
  'user-check': UserCheck,
  'user-plus': UserPlus,
  layers: Layers,
  diagram: GitBranch,
  'map-pin': MapPin,
  whistle: Award,
  notes: FileText,
  document: FileText,
  wallet: Wallet,
  card: CreditCard,
  'menu-dots': MoreVertical,
  pen: Edit,
  edit: Edit,
  trash: Trash2,
  eye: Eye,
  football: Target,
  target: Target,
  chart: BarChart2,
  check: CheckCircle2,
  close: XCircle,
  x: X,
  'arrow-left': ArrowLeft,
  'arrow-right': ArrowRight,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  info: Info,
  warning: AlertTriangle,
  danger: AlertTriangle,
  printer: Printer,
  download: Download,
  upload: Upload,
  refresh: RefreshCw,
  settings: Settings,
  star: Star,
  history: History,
  filter: Filter,
  list: List,
  sparkles: Sparkles,
}

const resolvedIcon = computed<Component>(() => {
  const raw = String(props.icon || '').toLowerCase()
  for (const [key, comp] of Object.entries(iconMap)) {
    if (raw.includes(key)) return comp
  }
  return Trophy
})
</script>

<template>
  <component :is="resolvedIcon" class="inline-block h-4 w-4 shrink-0" />
</template>
