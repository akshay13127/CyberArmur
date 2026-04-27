import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import { format } from 'date-fns'

interface TrafficPoint {
  minute: string
  requests: number
  errors: number
  avg_ms: number
}

interface Props {
  data: TrafficPoint[]
  loading?: boolean
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-bg3 border border-border2 rounded-lg p-3 text-xs font-mono shadow-xl">
      <p className="text-muted mb-2">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color }} className="mb-0.5">
          {p.name}: <span className="font-semibold">{p.value?.toLocaleString()}</span>
        </p>
      ))}
    </div>
  )
}

export default function TrafficChart({ data, loading }: Props) {
  const formatted = data.map(d => ({
    ...d,
    time: format(new Date(d.minute), 'HH:mm'),
  }))

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-muted text-xs font-mono animate-pulse">Loading traffic data...</div>
      </div>
    )
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={formatted} margin={{ top: 4, right: 0, left: -20, bottom: 0 }}>
        <defs>
          <linearGradient id="gradRequests" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"  stopColor="#00d4ff" stopOpacity={0.3} />
            <stop offset="95%" stopColor="#00d4ff" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="gradErrors" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"  stopColor="#ff4455" stopOpacity={0.3} />
            <stop offset="95%" stopColor="#ff4455" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e2a3a" />
        <XAxis
          dataKey="time"
          tick={{ fill: '#64748b', fontSize: 10, fontFamily: 'IBM Plex Mono' }}
          axisLine={{ stroke: '#1e2a3a' }}
          tickLine={false}
          interval="preserveStartEnd"
        />
        <YAxis
          tick={{ fill: '#64748b', fontSize: 10, fontFamily: 'IBM Plex Mono' }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip content={<CustomTooltip />} />
        <Legend
          wrapperStyle={{ fontSize: 11, fontFamily: 'IBM Plex Mono', color: '#64748b' }}
        />
        <Area
          type="monotone" dataKey="requests" name="Requests"
          stroke="#00d4ff" strokeWidth={2}
          fill="url(#gradRequests)"
          dot={false} activeDot={{ r: 4, fill: '#00d4ff' }}
        />
        <Area
          type="monotone" dataKey="errors" name="Errors"
          stroke="#ff4455" strokeWidth={2}
          fill="url(#gradErrors)"
          dot={false} activeDot={{ r: 4, fill: '#ff4455' }}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}
