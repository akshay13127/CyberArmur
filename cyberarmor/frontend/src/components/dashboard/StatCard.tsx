import { clsx } from 'clsx'
import CountUp from 'react-countup'
import { LucideIcon, TrendingUp, TrendingDown, Minus } from 'lucide-react'

// ── StatCard ──────────────────────────────────────────────────────
interface StatCardProps {
  title: string
  value: number | string
  icon: LucideIcon
  color?: 'accent' | 'red' | 'green' | 'orange' | 'purple'
  change?: number   // percentage change
  suffix?: string
  animate?: boolean
}

const colorMap = {
  accent: { border: 'border-accent/20', bg: 'bg-accent/10', text: 'text-accent', glow: 'shadow-accent/10' },
  red:    { border: 'border-red-500/20', bg: 'bg-red-500/10', text: 'text-red-400', glow: 'shadow-red-500/10' },
  green:  { border: 'border-green-500/20', bg: 'bg-green-500/10', text: 'text-green-400', glow: 'shadow-green-500/10' },
  orange: { border: 'border-orange-500/20', bg: 'bg-orange-500/10', text: 'text-orange-400', glow: 'shadow-orange-500/10' },
  purple: { border: 'border-purple-500/20', bg: 'bg-purple-500/10', text: 'text-purple-400', glow: 'shadow-purple-500/10' },
}

export function StatCard({ title, value, icon: Icon, color = 'accent', change, suffix, animate = true }: StatCardProps) {
  const c = colorMap[color]
  return (
    <div className={clsx('card hover:border-opacity-60 transition-all duration-200 shadow-lg', c.glow)}>
      <div className="flex items-start justify-between mb-4">
        <div className={clsx('w-10 h-10 rounded-lg border flex items-center justify-center', c.border, c.bg)}>
          <Icon className={clsx('w-5 h-5', c.text)} />
        </div>
        {change !== undefined && (
          <div className={clsx(
            'flex items-center gap-1 text-xs font-mono px-2 py-1 rounded-full',
            change > 0 ? 'bg-red-500/10 text-red-400' : change < 0 ? 'bg-green-500/10 text-green-400' : 'bg-slate-500/10 text-slate-400'
          )}>
            {change > 0 ? <TrendingUp className="w-3 h-3" /> : change < 0 ? <TrendingDown className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
            {Math.abs(change)}%
          </div>
        )}
      </div>
      <div className={clsx('text-3xl font-bold font-mono mb-1', c.text)}>
        {animate && typeof value === 'number'
          ? <CountUp end={value} duration={1.2} separator="," suffix={suffix || ''} />
          : `${value}${suffix || ''}`
        }
      </div>
      <div className="text-xs text-muted uppercase tracking-widest">{title}</div>
    </div>
  )
}

// ── SeverityBadge ─────────────────────────────────────────────────
export function SeverityBadge({ severity }: { severity: string }) {
  return (
    <span className={clsx('px-2 py-0.5 rounded text-[10px] font-mono font-semibold uppercase', `badge-${severity}`)}>
      {severity}
    </span>
  )
}

// ── StatusDot ─────────────────────────────────────────────────────
export function StatusDot({ status }: { status: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={clsx('w-2 h-2 rounded-full inline-block', `dot-${status}`)} />
      <span className="text-xs text-muted capitalize">{status}</span>
    </span>
  )
}

// ── ThreatTypeBadge ───────────────────────────────────────────────
const TYPE_COLORS: Record<string, string> = {
  sql_injection:   'bg-red-500/20 text-red-400 border-red-500/30',
  xss:             'bg-orange-500/20 text-orange-400 border-orange-500/30',
  ddos:            'bg-purple-500/20 text-purple-400 border-purple-500/30',
  brute_force:     'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  path_traversal:  'bg-pink-500/20 text-pink-400 border-pink-500/30',
  cmd_injection:   'bg-red-600/20 text-red-300 border-red-600/30',
  anomaly:         'bg-cyan-500/20 text-cyan-400 border-cyan-500/30',
  port_scan:       'bg-blue-500/20 text-blue-400 border-blue-500/30',
  bot_traffic:     'bg-slate-500/20 text-slate-300 border-slate-500/30',
}

export function ThreatTypeBadge({ type, label }: { type: string; label: string }) {
  const cls = TYPE_COLORS[type] || 'bg-slate-500/20 text-slate-400 border-slate-500/30'
  return (
    <span className={clsx('px-2 py-0.5 rounded border text-[10px] font-mono', cls)}>
      {label}
    </span>
  )
}

// ── EmptyState ────────────────────────────────────────────────────
export function EmptyState({ icon: Icon, message }: { icon: LucideIcon; message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <Icon className="w-10 h-10 text-muted/40 mb-3" />
      <p className="text-sm text-muted">{message}</p>
    </div>
  )
}

// ── Spinner ───────────────────────────────────────────────────────
export function Spinner({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const s = { sm: 'w-4 h-4', md: 'w-6 h-6', lg: 'w-10 h-10' }[size]
  return (
    <div className={clsx('border-2 border-accent/30 border-t-accent rounded-full animate-spin', s)} />
  )
}
