import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid
} from 'recharts'

const SEVERITY_COLORS: Record<string, string> = {
  critical: '#ff4455',
  high:     '#ff8c42',
  medium:   '#ffaa00',
  low:      '#00d4ff',
  info:     '#64748b',
}

const RADIAN = Math.PI / 180
const renderCustomLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }: any) => {
  if (percent < 0.05) return null
  const r  = innerRadius + (outerRadius - innerRadius) * 0.6
  const x  = cx + r * Math.cos(-midAngle * RADIAN)
  const y  = cy + r * Math.sin(-midAngle * RADIAN)
  return (
    <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central"
      style={{ fontSize: 11, fontFamily: 'IBM Plex Mono', fontWeight: 600 }}>
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  )
}

// ── Severity Donut ────────────────────────────────────────────────
interface SeverityData { severity: string; count: number }

export function SeverityDonut({ data }: { data: SeverityData[] }) {
  const formatted = data.map(d => ({ name: d.severity, value: d.count }))
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie
          data={formatted} cx="50%" cy="50%"
          innerRadius="55%" outerRadius="80%"
          dataKey="value"
          labelLine={false}
          label={renderCustomLabel}
        >
          {formatted.map((entry) => (
            <Cell key={entry.name} fill={SEVERITY_COLORS[entry.name] || '#64748b'} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{ background: '#141926', border: '1px solid #263345', borderRadius: 6, fontFamily: 'IBM Plex Mono', fontSize: 11 }}
          labelStyle={{ color: '#e2e8f0' }}
        />
        <Legend
          wrapperStyle={{ fontSize: 11, fontFamily: 'IBM Plex Mono', color: '#64748b', paddingTop: 8 }}
          formatter={(value) => <span style={{ textTransform: 'capitalize', color: SEVERITY_COLORS[value] || '#64748b' }}>{value}</span>}
        />
      </PieChart>
    </ResponsiveContainer>
  )
}

// ── Threat Type Bar ───────────────────────────────────────────────
interface TypeData { threat_type: string; count: number }
const TYPE_LABELS: Record<string, string> = {
  sql_injection: 'SQLi',
  xss: 'XSS',
  ddos: 'DDoS',
  brute_force: 'BruteF',
  path_traversal: 'PathT',
  cmd_injection: 'CMDi',
  anomaly: 'Anomaly',
  port_scan: 'PortScan',
  bot_traffic: 'Bot',
  data_exfil: 'Exfil',
}

export function ThreatTypeBar({ data }: { data: TypeData[] }) {
  const formatted = data.map(d => ({
    name: TYPE_LABELS[d.threat_type] || d.threat_type,
    count: d.count,
  }))
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={formatted} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e2a3a" vertical={false} />
        <XAxis
          dataKey="name"
          tick={{ fill: '#64748b', fontSize: 9, fontFamily: 'IBM Plex Mono' }}
          axisLine={{ stroke: '#1e2a3a' }}
          tickLine={false}
        />
        <YAxis
          tick={{ fill: '#64748b', fontSize: 9, fontFamily: 'IBM Plex Mono' }}
          axisLine={false} tickLine={false}
        />
        <Tooltip
          contentStyle={{ background: '#141926', border: '1px solid #263345', borderRadius: 6, fontFamily: 'IBM Plex Mono', fontSize: 11 }}
          cursor={{ fill: 'rgba(0,212,255,0.05)' }}
        />
        <Bar dataKey="count" name="Threats" radius={[3, 3, 0, 0]}>
          {formatted.map((_, i) => (
            <Cell key={i} fill={`hsl(${200 + i * 20}, 70%, 55%)`} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

// ── Threat Timeline line ──────────────────────────────────────────
import { LineChart, Line } from 'recharts'
import { format } from 'date-fns'

interface TimelinePoint { hour: string; count: number }
export function ThreatTimeline({ data }: { data: TimelinePoint[] }) {
  const fmt = data.map(d => ({ ...d, time: format(new Date(d.hour), 'HH:mm') }))
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={fmt} margin={{ top: 4, right: 0, left: -20, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e2a3a" />
        <XAxis dataKey="time" tick={{ fill: '#64748b', fontSize: 10, fontFamily: 'IBM Plex Mono' }} axisLine={{ stroke: '#1e2a3a' }} tickLine={false} interval="preserveStartEnd" />
        <YAxis tick={{ fill: '#64748b', fontSize: 10, fontFamily: 'IBM Plex Mono' }} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={{ background: '#141926', border: '1px solid #263345', borderRadius: 6, fontFamily: 'IBM Plex Mono', fontSize: 11 }} />
        <Line type="monotone" dataKey="count" name="Threats" stroke="#ff4455" strokeWidth={2} dot={false} activeDot={{ r: 4, fill: '#ff4455' }} />
      </LineChart>
    </ResponsiveContainer>
  )
}
