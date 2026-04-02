import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search, FileText, ChevronDown, ChevronRight, Filter } from 'lucide-react'
import { logsApi, nodesApi } from '../services/api'
import { Spinner, EmptyState } from '../components/dashboard/StatCard'
import { format } from 'date-fns'

const STATUS_COLOR: Record<number, string> = {
  200: 'text-green-400', 201: 'text-green-400', 204: 'text-green-400',
  301: 'text-yellow-400', 302: 'text-yellow-400',
  400: 'text-orange-400', 401: 'text-orange-400', 403: 'text-orange-400',
  404: 'text-orange-400', 429: 'text-red-400',
  500: 'text-red-400', 502: 'text-red-400', 503: 'text-red-400',
}

function statusColor(code: number) {
  return STATUS_COLOR[code] || (code >= 500 ? 'text-red-400' : code >= 400 ? 'text-orange-400' : code >= 300 ? 'text-yellow-400' : 'text-green-400')
}

export default function LogsPage() {
  const [nodeId, setNodeId] = useState('')
  const [sourceIp, setSourceIp] = useState('')
  const [expanded, setExpanded] = useState<string | null>(null)
  const [limit, setLimit] = useState(100)

  const { data: nodes } = useQuery({
    queryKey: ['nodes'],
    queryFn: () => nodesApi.list().then(r => r.data),
  })

  const params = {
    ...(nodeId   ? { node_id: nodeId }   : {}),
    ...(sourceIp ? { source_ip: sourceIp } : {}),
    limit,
  }

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['logs', params],
    queryFn: () => logsApi.query(params).then(r => r.data),
    staleTime: 10_000,
  })

  const logs: any[] = data?.logs || []

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Filters bar */}
      <div className="card-sm flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-2 shrink-0">
          <Filter className="w-3.5 h-3.5 text-muted" />
          <span className="text-xs text-muted font-medium">Filters</span>
        </div>

        {/* Node selector */}
        <select
          className="input py-1.5 text-xs max-w-[200px]"
          value={nodeId}
          onChange={e => setNodeId(e.target.value)}
        >
          <option value="">All Nodes</option>
          {(nodes || []).map((n: any) => (
            <option key={n.id} value={n.id}>{n.name} ({n.ip_address})</option>
          ))}
        </select>

        {/* IP filter */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3 h-3 text-muted" />
          <input
            className="input pl-8 py-1.5 text-xs w-40"
            placeholder="Source IP..."
            value={sourceIp}
            onChange={e => setSourceIp(e.target.value)}
          />
        </div>

        {/* Limit */}
        <select className="input py-1.5 text-xs w-28"
          value={limit} onChange={e => setLimit(+e.target.value)}>
          <option value={50}>50 rows</option>
          <option value={100}>100 rows</option>
          <option value={500}>500 rows</option>
        </select>

        <button onClick={() => refetch()} disabled={isFetching}
          className="btn-ghost text-xs py-1.5 disabled:opacity-50 ml-auto">
          {isFetching ? 'Loading...' : 'Refresh'}
        </button>
      </div>

      {/* Log count */}
      <div className="flex items-center gap-2">
        <span className="text-xs text-muted font-mono">
          {logs.length} entries
          {data?.count > logs.length && ` (showing ${logs.length} of ${data.count})`}
        </span>
        {isFetching && <Spinner size="sm" />}
      </div>

      {/* Log table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs font-mono">
            <thead>
              <tr className="border-b border-border text-muted uppercase tracking-widest text-[10px]">
                <th className="text-left py-2 pr-2 font-medium w-6" />
                <th className="text-left py-2 pr-4 font-medium">Timestamp</th>
                <th className="text-left py-2 pr-4 font-medium">Source IP</th>
                <th className="text-left py-2 pr-2 font-medium">Method</th>
                <th className="text-left py-2 pr-4 font-medium flex-1">Request URI</th>
                <th className="text-left py-2 pr-4 font-medium">Status</th>
                <th className="text-right py-2 font-medium">RT (ms)</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr><td colSpan={7} className="py-16">
                  <div className="flex justify-center"><Spinner size="lg" /></div>
                </td></tr>
              )}
              {!isLoading && logs.map((log: any) => (
                <>
                  <tr
                    key={log._id}
                    onClick={() => setExpanded(expanded === log._id ? null : log._id)}
                    className="border-b border-border/30 hover:bg-bg3/60 cursor-pointer transition-colors"
                  >
                    <td className="py-2 pr-2 text-muted">
                      {expanded === log._id
                        ? <ChevronDown className="w-3 h-3" />
                        : <ChevronRight className="w-3 h-3" />}
                    </td>
                    <td className="py-2 pr-4 text-muted whitespace-nowrap">
                      {log.timestamp
                        ? format(new Date(log.timestamp), 'MM-dd HH:mm:ss')
                        : '—'}
                    </td>
                    <td className="py-2 pr-4 text-accent">{log.remote_addr || '—'}</td>
                    <td className="py-2 pr-2">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                        log.method === 'GET'  ? 'bg-blue-500/10 text-blue-400' :
                        log.method === 'POST' ? 'bg-green-500/10 text-green-400' :
                        log.method === 'PUT' || log.method === 'PATCH' ? 'bg-yellow-500/10 text-yellow-400' :
                        log.method === 'DELETE' ? 'bg-red-500/10 text-red-400' :
                        'bg-slate-500/10 text-slate-400'
                      }`}>{log.method || 'GET'}</span>
                    </td>
                    <td className="py-2 pr-4 text-slate-300 max-w-[300px] truncate">
                      {log.request_uri || '/'}
                    </td>
                    <td className={`py-2 pr-4 font-semibold ${statusColor(log.status_code)}`}>
                      {log.status_code}
                    </td>
                    <td className="py-2 text-right text-muted">
                      {log.response_time_ms != null
                        ? <span className={log.response_time_ms > 1000 ? 'text-red-400' : log.response_time_ms > 500 ? 'text-orange-400' : 'text-muted'}>
                            {log.response_time_ms.toFixed(1)}
                          </span>
                        : '—'}
                    </td>
                  </tr>
                  {/* Expanded row */}
                  {expanded === log._id && (
                    <tr key={`${log._id}-exp`} className="bg-bg3/40 border-b border-border/30">
                      <td colSpan={7} className="px-6 py-3">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[11px]">
                          <div className="space-y-1">
                            <p><span className="text-muted">Full URI: </span><span className="text-slate-300 break-all">{log.request_uri}</span></p>
                            <p><span className="text-muted">User Agent: </span><span className="text-slate-400">{log.user_agent || '—'}</span></p>
                            <p><span className="text-muted">Bytes Sent: </span><span className="text-slate-300">{log.bytes_sent ?? '—'}</span></p>
                          </div>
                          <div className="space-y-1">
                            <p><span className="text-muted">Log ID: </span><span className="text-slate-400">{log._id}</span></p>
                            <p><span className="text-muted">Full Timestamp: </span>
                              <span className="text-slate-300">{log.timestamp ? format(new Date(log.timestamp), 'PPpp') : '—'}</span>
                            </p>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              ))}
              {!isLoading && logs.length === 0 && (
                <tr><td colSpan={7}>
                  <EmptyState icon={FileText} message="No logs found. Configure a node and install the agent to start collecting logs." />
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
