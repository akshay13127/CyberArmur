import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search, FileText, Filter } from 'lucide-react'
import { logsApi, nodesApi, toArray } from '../services/api'
import { format } from 'date-fns'

interface RawLog {
  _id: string
  remote_addr: string
  method: string
  request_uri: string
  status_code: number
  response_time_ms: number | null
  bytes_sent: number | null
  user_agent: string
  timestamp: string
}

interface NodeOption { id: number; name: string; ip_address: string }

function statusColor(code: number) {
  if (code >= 500) return '#ff4455'
  if (code >= 400) return '#ffaa00'
  if (code >= 300) return '#fbbf24'
  return '#00ff88'
}

const METHOD_STYLE: Record<string, { bg: string; color: string }> = {
  GET:    { bg: 'rgba(0,212,255,.12)',   color: '#00d4ff' },
  POST:   { bg: 'rgba(0,255,136,.1)',    color: '#00ff88' },
  PUT:    { bg: 'rgba(255,170,0,.1)',    color: '#ffaa00' },
  PATCH:  { bg: 'rgba(255,170,0,.1)',    color: '#ffaa00' },
  DELETE: { bg: 'rgba(255,68,85,.1)',    color: '#ff4455' },
}
const DEFAULT_METHOD = { bg: 'rgba(100,116,139,.12)', color: '#64748b' }

export default function LogsPage() {
  const [nodeId, setNodeId]   = useState('')
  const [sourceIp, setSourceIp] = useState('')
  const [limit, setLimit]     = useState(100)
  const [expanded, setExpanded] = useState<string | null>(null)

  const { data: nodes = [] } = useQuery<NodeOption[]>({
    queryKey: ['nodes-dropdown'],
    queryFn:  () => nodesApi.list().then(r => toArray<NodeOption>(r.data)),
    staleTime: 60_000,
  })

  const params: Record<string, unknown> = { limit }
  if (nodeId)   params.node_id   = nodeId
  if (sourceIp) params.source_ip = sourceIp

  const { data: logs = [], isLoading, isFetching, refetch } = useQuery<RawLog[]>({
    queryKey: ['logs', params],
    queryFn:  () =>
      logsApi.query(params).then(r => {
        // Backend returns { logs: [...], count: N } or a plain array
        const d = r.data as unknown
        if (Array.isArray(d)) return d as RawLog[]
        if (d && typeof d === 'object') {
          const obj = d as Record<string, unknown>
          if (Array.isArray(obj.logs)) return obj.logs as RawLog[]
          if (Array.isArray(obj.results)) return obj.results as RawLog[]
        }
        return [] as RawLog[]
      }),
    staleTime: 10_000,
  })

  const inputStyle: React.CSSProperties = {
    background: '#141926', border: '1px solid #1e2a3a', color: '#e2e8f0',
    borderRadius: 8, padding: '5px 10px', fontSize: 12, outline: 'none',
  }

  return (
    <div className="space-y-4">
      {/* Filter bar */}
      <div style={{ background: '#0f1420', border: '1px solid #1e2a3a', borderRadius: 10, padding: '10px 14px', display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Filter style={{ width: 13, height: 13, color: '#64748b' }} />
          <span style={{ color: '#64748b', fontSize: 12 }}>Filters</span>
        </div>

        <select style={inputStyle} value={nodeId} onChange={e => setNodeId(e.target.value)}>
          <option value="">All Nodes</option>
          {nodes.map(n => (
            <option key={n.id} value={String(n.id)}>{n.name} ({n.ip_address})</option>
          ))}
        </select>

        <div style={{ position: 'relative' }}>
          <Search style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', width: 12, height: 12, color: '#64748b' }} />
          <input style={{ ...inputStyle, paddingLeft: 26, width: 140 }}
            placeholder="Source IP…"
            value={sourceIp}
            onChange={e => setSourceIp(e.target.value)} />
        </div>

        <select style={{ ...inputStyle, width: 110 }} value={limit} onChange={e => setLimit(Number(e.target.value))}>
          <option value={50}>50 rows</option>
          <option value={100}>100 rows</option>
          <option value={500}>500 rows</option>
        </select>

        <button onClick={() => refetch()} disabled={isFetching}
          style={{ ...inputStyle, marginLeft: 'auto', cursor: 'pointer', opacity: isFetching ? 0.5 : 1 }}>
          {isFetching ? 'Loading…' : 'Refresh'}
        </button>
      </div>

      {/* Count */}
      <p style={{ color: '#64748b', fontSize: 11, fontFamily: 'monospace' }}>
        {logs.length} entries{isFetching ? ' · loading…' : ''}
      </p>

      {/* Table */}
      <div style={{ background: '#0f1420', border: '1px solid #1e2a3a', borderRadius: 12, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, fontFamily: 'monospace' }}>
            <thead>
              <tr style={{ background: '#141926', borderBottom: '1px solid #1e2a3a' }}>
                {['', 'Timestamp', 'Source IP', 'Method', 'Request URI', 'Status', 'RT ms'].map(h => (
                  <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: '#64748b', fontSize: 10, fontWeight: 500, letterSpacing: 1, textTransform: 'uppercase' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr><td colSpan={7} style={{ padding: '60px', textAlign: 'center' }}>
                  <div style={{ width: 32, height: 32, borderRadius: '50%', border: '2px solid rgba(0,212,255,.3)', borderTopColor: '#00d4ff', animation: 'spin .8s linear infinite', margin: '0 auto' }} />
                </td></tr>
              )}

              {!isLoading && logs.map(log => {
                const isExp = expanded === log._id
                const mc = METHOD_STYLE[log.method] ?? DEFAULT_METHOD
                const rt = log.response_time_ms

                return (
                  <tbody key={log._id}>
                    <tr style={{ borderBottom: '1px solid rgba(30,42,58,.6)', cursor: 'pointer' }}
                      onClick={() => setExpanded(isExp ? null : log._id)}
                      onMouseEnter={e => (e.currentTarget as HTMLTableRowElement).style.background = '#141926'}
                      onMouseLeave={e => (e.currentTarget as HTMLTableRowElement).style.background = 'transparent'}>
                      <td style={{ padding: '8px 12px', color: '#64748b', width: 24 }}>
                        <span style={{ fontSize: 10 }}>{isExp ? '▼' : '▶'}</span>
                      </td>
                      <td style={{ padding: '8px 12px', color: '#64748b', whiteSpace: 'nowrap' }}>
                        {log.timestamp ? format(new Date(log.timestamp), 'MM-dd HH:mm:ss') : '—'}
                      </td>
                      <td style={{ padding: '8px 12px', color: '#00d4ff' }}>{log.remote_addr || '—'}</td>
                      <td style={{ padding: '8px 12px' }}>
                        <span style={{ ...mc, borderRadius: 4, padding: '2px 6px', fontSize: 10, fontWeight: 600 }}>{log.method || 'GET'}</span>
                      </td>
                      <td style={{ padding: '8px 12px', color: '#cbd5e1', maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={log.request_uri}>
                        {log.request_uri || '/'}
                      </td>
                      <td style={{ padding: '8px 12px', fontWeight: 600, color: statusColor(log.status_code || 200) }}>
                        {log.status_code || '—'}
                      </td>
                      <td style={{ padding: '8px 12px', textAlign: 'right', color: rt != null ? (rt > 1000 ? '#ff4455' : rt > 500 ? '#ffaa00' : '#64748b') : '#64748b' }}>
                        {rt != null ? rt.toFixed(1) : '—'}
                      </td>
                    </tr>

                    {isExp && (
                      <tr style={{ background: 'rgba(20,25,38,.7)', borderBottom: '1px solid rgba(30,42,58,.6)' }}>
                        <td colSpan={7} style={{ padding: '10px 20px' }}>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: 11 }}>
                            <div style={{ lineHeight: 1.8 }}>
                              <span style={{ color: '#64748b' }}>Full URI: </span>
                              <span style={{ color: '#cbd5e1', wordBreak: 'break-all' }}>{log.request_uri || '—'}</span><br />
                              <span style={{ color: '#64748b' }}>User Agent: </span>
                              <span style={{ color: '#94a3b8' }}>{log.user_agent || '—'}</span>
                            </div>
                            <div style={{ lineHeight: 1.8 }}>
                              <span style={{ color: '#64748b' }}>Log ID: </span>
                              <span style={{ color: '#94a3b8' }}>{log._id}</span><br />
                              <span style={{ color: '#64748b' }}>Bytes: </span>
                              <span style={{ color: '#cbd5e1' }}>{log.bytes_sent ?? '—'}</span>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                )
              })}

              {!isLoading && logs.length === 0 && (
                <tr><td colSpan={7} style={{ padding: '60px 0', textAlign: 'center' }}>
                  <FileText style={{ width: 36, height: 36, margin: '0 auto 10px', color: 'rgba(100,116,139,.4)' }} />
                  <p style={{ color: '#64748b', fontSize: 13 }}>No logs found. Install the agent to start collecting logs.</p>
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}