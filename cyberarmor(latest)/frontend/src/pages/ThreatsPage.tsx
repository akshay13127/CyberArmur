import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Search, Filter, ChevronDown, ExternalLink, AlertTriangle } from 'lucide-react'
import { threatsApi } from '../services/api'
import { SeverityBadge, ThreatTypeBadge, EmptyState, Spinner } from '../components/dashboard/StatCard'
import { formatDistanceToNow, format } from 'date-fns'
import toast from 'react-hot-toast'

const SEVERITIES = ['', 'critical', 'high', 'medium', 'low', 'info']
const STATUSES   = ['', 'open', 'investigating', 'mitigated', 'false_positive', 'closed']
const TYPES = [
  '', 'sql_injection', 'xss', 'ddos', 'brute_force',
  'path_traversal', 'cmd_injection', 'anomaly', 'port_scan', 'bot_traffic',
]

export default function ThreatsPage() {
  const qc = useQueryClient()
  const [filters, setFilters] = useState({ severity: '', status: '', threat_type: '', search: '' })
  const [selected, setSelected] = useState<any>(null)

  const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ''))
  const { data, isLoading } = useQuery({
    queryKey: ['threats', params],
    queryFn: () => threatsApi.list({ ...params, page_size: 50 }).then(r => r.data),
    refetchInterval: 20_000,
  })

  const updateMut = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Record<string, unknown> }) =>
      threatsApi.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['threats'] })
      toast.success('Threat updated')
    },
  })

  const setF = (key: string, val: string) => setFilters(f => ({ ...f, [key]: val }))

  return (
    <div className="flex gap-4 h-[calc(100vh-112px)] animate-fade-in">
      {/* Main table */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Filters */}
        <div className="card-sm mb-4 flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted" />
            <input
              className="input pl-9 py-1.5 text-xs"
              placeholder="Search IP, URL, description..."
              value={filters.search}
              onChange={e => setF('search', e.target.value)}
            />
          </div>
          {[
            { key: 'severity',    opts: SEVERITIES, label: 'Severity' },
            { key: 'status',      opts: STATUSES,   label: 'Status' },
            { key: 'threat_type', opts: TYPES,      label: 'Type' },
          ].map(({ key, opts, label }) => (
            <select key={key}
              value={(filters as any)[key]}
              onChange={e => setF(key, e.target.value)}
              className="input py-1.5 text-xs max-w-[130px] cursor-pointer"
            >
              <option value="">All {label}s</option>
              {opts.filter(Boolean).map(o => (
                <option key={o} value={o}>{o.replace('_', ' ')}</option>
              ))}
            </select>
          ))}
        </div>

        {/* Table */}
        <div className="card flex-1 overflow-hidden flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-muted font-mono">
              {data?.count ?? 0} threats found
            </span>
          </div>
          {isLoading ? (
            <div className="flex-1 flex items-center justify-center">
              <Spinner size="lg" />
            </div>
          ) : (
            <div className="overflow-y-auto flex-1">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-bg2 z-10">
                  <tr className="border-b border-border text-muted uppercase tracking-widest">
                    <th className="text-left py-2 pr-3 font-medium">Severity</th>
                    <th className="text-left py-2 pr-3 font-medium">Type</th>
                    <th className="text-left py-2 pr-3 font-medium">Source IP</th>
                    <th className="text-left py-2 pr-3 font-medium hidden md:table-cell">Target</th>
                    <th className="text-left py-2 pr-3 font-medium">Status</th>
                    <th className="text-left py-2 font-medium">Detected</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.results || []).map((t: any) => (
                    <tr
                      key={t.id}
                      onClick={() => setSelected(t)}
                      className={`border-b border-border/40 hover:bg-bg4/60 cursor-pointer transition-colors ${selected?.id === t.id ? 'bg-accent/5' : ''}`}
                    >
                      <td className="py-2.5 pr-3"><SeverityBadge severity={t.severity} /></td>
                      <td className="py-2.5 pr-3">
                        <ThreatTypeBadge type={t.threat_type} label={t.threat_type_display} />
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-slate-300">{t.source_ip || '—'}</td>
                      <td className="py-2.5 pr-3 text-muted max-w-[160px] truncate hidden md:table-cell">
                        {t.target_url ? new URL(t.target_url).pathname : '—'}
                      </td>
                      <td className="py-2.5 pr-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase ${
                          t.status === 'open' ? 'bg-red-500/15 text-red-400' :
                          t.status === 'investigating' ? 'bg-yellow-500/15 text-yellow-400' :
                          'bg-green-500/15 text-green-400'
                        }`}>{t.status}</span>
                      </td>
                      <td className="py-2.5 text-muted whitespace-nowrap">
                        {formatDistanceToNow(new Date(t.detected_at), { addSuffix: true })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!data?.results?.length && (
                <EmptyState icon={AlertTriangle} message="No threats match your filters" />
              )}
            </div>
          )}
        </div>
      </div>

      {/* Detail panel */}
      {selected && (
        <div className="w-80 flex-shrink-0 card overflow-y-auto animate-slide-up">
          <div className="flex items-start justify-between mb-4">
            <div>
              <ThreatTypeBadge type={selected.threat_type} label={selected.threat_type_display} />
              <h3 className="text-sm font-semibold text-white mt-2">Threat #{selected.id}</h3>
            </div>
            <button onClick={() => setSelected(null)} className="text-muted hover:text-slate-300 text-lg leading-none">×</button>
          </div>

          <div className="space-y-3 text-xs">
            {[
              { label: 'Severity',    value: <SeverityBadge severity={selected.severity} /> },
              { label: 'Status',      value: selected.status },
              { label: 'Source IP',   value: <span className="font-mono text-accent">{selected.source_ip}</span> },
              { label: 'Country',     value: selected.source_country || '—' },
              { label: 'Method',      value: selected.request_method || '—' },
              { label: 'Confidence',  value: `${(selected.confidence_score * 100).toFixed(0)}%` },
              { label: 'MITRE ATT&CK', value: selected.mitre_attack_technique || '—' },
              { label: 'Node',        value: selected.node_name || '—' },
              { label: 'Detected',    value: format(new Date(selected.detected_at), 'PPpp') },
            ].map(({ label, value }) => (
              <div key={label} className="flex items-start justify-between gap-2">
                <span className="text-muted uppercase tracking-wide shrink-0">{label}</span>
                <span className="text-right text-slate-300">{value}</span>
              </div>
            ))}

            {selected.target_url && (
              <div>
                <span className="text-muted uppercase tracking-wide">Target URL</span>
                <p className="text-slate-300 font-mono break-all mt-0.5">{selected.target_url}</p>
              </div>
            )}

            {selected.description && (
              <div>
                <span className="text-muted uppercase tracking-wide">Description</span>
                <p className="text-slate-300 mt-0.5 leading-relaxed">{selected.description}</p>
              </div>
            )}

            {selected.recommended_action && (
              <div className="bg-accent/5 border border-accent/20 rounded-lg p-3">
                <span className="text-accent text-[10px] uppercase tracking-wide font-semibold">Recommended Action</span>
                <p className="text-slate-300 mt-1 leading-relaxed">{selected.recommended_action}</p>
              </div>
            )}
          </div>

          {/* Status update */}
          <div className="mt-4 pt-4 border-t border-border">
            <label className="text-[10px] text-muted uppercase tracking-wide mb-1 block">Update Status</label>
            <select
              defaultValue={selected.status}
              onChange={e => updateMut.mutate({ id: selected.id, data: { status: e.target.value } })}
              className="input text-xs py-1.5"
            >
              {STATUSES.filter(Boolean).map(s => (
                <option key={s} value={s}>{s.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
        </div>
      )}
    </div>
  )
}
