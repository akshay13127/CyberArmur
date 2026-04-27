import { useState, useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Shield, AlertTriangle, Server, Activity, Zap, Globe } from 'lucide-react'
import { dashboardApi, threatsApi } from '../services/api'
import { useWebSocket } from '../hooks/useWebSocket'
import { StatCard, SeverityBadge, ThreatTypeBadge, Spinner } from '../components/dashboard/StatCard'
import TrafficChart from '../components/charts/TrafficChart'
import { SeverityDonut, ThreatTypeBar, ThreatTimeline } from '../components/charts/ThreatCharts'
import { formatDistanceToNow } from 'date-fns'

export default function DashboardPage() {
  const [liveThreats, setLiveThreats] = useState<any[]>([])

  // REST queries (auto-refresh every 30s)
  const { data: summary } = useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: () => dashboardApi.summary().then(r => r.data),
    refetchInterval: 30_000,
  })
  const { data: traffic, isLoading: trafficLoading } = useQuery({
    queryKey: ['dashboard-traffic'],
    queryFn: () => dashboardApi.traffic(6).then(r => r.data),
    refetchInterval: 60_000,
  })
  const { data: threatSummary } = useQuery({
    queryKey: ['threat-summary'],
    queryFn: () => threatsApi.summary().then(r => r.data),
    refetchInterval: 30_000,
  })
  const { data: timeline } = useQuery({
    queryKey: ['threat-timeline'],
    queryFn: () => threatsApi.timeline().then(r => r.data),
    refetchInterval: 60_000,
  })
  const { data: recentThreats } = useQuery({
    queryKey: ['threats-recent'],
    queryFn: () => threatsApi.list({ page_size: 8, ordering: '-detected_at' }).then(r => r.data.results),
    refetchInterval: 15_000,
  })
  const { data: nodes } = useQuery({
    queryKey: ['dashboard-nodes'],
    queryFn: () => dashboardApi.nodes().then(r => r.data),
    refetchInterval: 60_000,
  })

  // WebSocket live threat feed
  const handleWsMsg = useCallback((msg: any) => {
    if (msg.type === 'threat') {
      setLiveThreats(prev => [msg.data, ...prev].slice(0, 20))
    }
  }, [])
  const { connected } = useWebSocket('/ws/threats/', { onMessage: handleWsMsg })

  const s = summary
  const ts = threatSummary

  return (
    <div className="space-y-6 animate-fade-in">

      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Threats (24h)"
          value={ts?.threats_24h ?? 0}
          icon={AlertTriangle}
          color="red"
          change={12}
        />
        <StatCard
          title="Open Threats"
          value={ts?.open_threats ?? 0}
          icon={Shield}
          color="orange"
        />
        <StatCard
          title="Nodes Online"
          value={s ? `${s.nodes.online}/${s.nodes.total}` : '—'}
          icon={Server}
          color="green"
          animate={false}
        />
        <StatCard
          title="Requests (1h)"
          value={s?.traffic.requests_1h ?? 0}
          icon={Activity}
          color="accent"
        />
      </div>

      {/* Traffic chart + Severity donut */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-200">Traffic — Last 6 Hours</h2>
            <div className="flex items-center gap-1.5">
              <span className={`w-1.5 h-1.5 rounded-full ${connected ? 'dot-online' : 'bg-red-500'}`} />
              <span className="text-[10px] font-mono text-muted">{connected ? 'LIVE' : 'PAUSED'}</span>
            </div>
          </div>
          <div className="h-48">
            <TrafficChart data={traffic || []} loading={trafficLoading} />
          </div>
        </div>

        <div className="card">
          <h2 className="text-sm font-semibold text-slate-200 mb-4">Threat Severity</h2>
          <div className="h-48">
            <SeverityDonut data={ts?.by_severity || []} />
          </div>
        </div>
      </div>

      {/* Threat timeline + Type breakdown */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="card">
          <h2 className="text-sm font-semibold text-slate-200 mb-4">Threat Timeline (24h)</h2>
          <div className="h-40">
            <ThreatTimeline data={timeline || []} />
          </div>
        </div>
        <div className="card">
          <h2 className="text-sm font-semibold text-slate-200 mb-4">Top Attack Types (7d)</h2>
          <div className="h-40">
            <ThreatTypeBar data={ts?.by_type || []} />
          </div>
        </div>
      </div>

      {/* Recent threats + Node status */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Recent threats table */}
        <div className="xl:col-span-2 card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-200">Recent Threats</h2>
            <a href="/threats" className="text-xs text-accent hover:underline">View all →</a>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-muted uppercase tracking-widest">
                  <th className="text-left pb-2 pr-3 font-medium">Type</th>
                  <th className="text-left pb-2 pr-3 font-medium">Severity</th>
                  <th className="text-left pb-2 pr-3 font-medium">Source IP</th>
                  <th className="text-left pb-2 pr-3 font-medium">Node</th>
                  <th className="text-left pb-2 font-medium">When</th>
                </tr>
              </thead>
              <tbody>
                {(recentThreats || []).map((t: any) => (
                  <tr key={t.id} className="border-b border-border/50 hover:bg-bg4/50 transition-colors">
                    <td className="py-2 pr-3">
                      <ThreatTypeBadge type={t.threat_type} label={t.threat_type_display || t.threat_type} />
                    </td>
                    <td className="py-2 pr-3">
                      <SeverityBadge severity={t.severity} />
                    </td>
                    <td className="py-2 pr-3 font-mono text-slate-300">{t.source_ip || '—'}</td>
                    <td className="py-2 pr-3 text-muted truncate max-w-[100px]">{t.node_name || '—'}</td>
                    <td className="py-2 text-muted whitespace-nowrap">
                      {formatDistanceToNow(new Date(t.detected_at), { addSuffix: true })}
                    </td>
                  </tr>
                ))}
                {(!recentThreats || recentThreats.length === 0) && (
                  <tr><td colSpan={5} className="py-8 text-center text-muted">No threats detected</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Node status panel */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-200">Node Status</h2>
            <a href="/nodes" className="text-xs text-accent hover:underline">Manage →</a>
          </div>
          <div className="space-y-2">
            {(nodes || []).slice(0, 6).map((node: any) => (
              <div key={node.id} className="flex items-center gap-3 p-2.5 rounded-lg bg-bg3 border border-border/50">
                <span className={`w-2 h-2 rounded-full flex-shrink-0 dot-${node.status}`} />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-medium text-slate-200 truncate">{node.name}</div>
                  <div className="text-[10px] font-mono text-muted">{node.ip_address}</div>
                </div>
                {node.cpu_usage != null && (
                  <div className="text-[10px] font-mono text-muted shrink-0">
                    CPU {node.cpu_usage.toFixed(0)}%
                  </div>
                )}
              </div>
            ))}
            {(!nodes || nodes.length === 0) && (
              <div className="py-6 text-center text-xs text-muted">No nodes configured</div>
            )}
          </div>
        </div>
      </div>

      {/* Live WebSocket threat feed */}
      {liveThreats.length > 0 && (
        <div className="card border-accent/20">
          <div className="flex items-center gap-2 mb-3">
            <Zap className="w-4 h-4 text-accent" />
            <h2 className="text-sm font-semibold text-accent">Live Threat Feed</h2>
            <span className="w-1.5 h-1.5 rounded-full dot-online animate-pulse" />
          </div>
          <div className="space-y-1.5 max-h-40 overflow-y-auto">
            {liveThreats.map((t, i) => (
              <div key={i} className="flex items-center gap-3 text-xs font-mono bg-bg3 px-3 py-2 rounded border border-border/50 animate-slide-up">
                <SeverityBadge severity={t.severity} />
                <span className="text-muted">{t.threat_type_display}</span>
                <span className="text-slate-300">{t.source_ip}</span>
                <span className="text-muted ml-auto">{t.node_name}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
