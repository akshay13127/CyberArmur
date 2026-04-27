import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Server, Copy, Trash2, Clock } from 'lucide-react'
import { nodesApi, toArray } from '../services/api'
import toast from 'react-hot-toast'
import { formatDistanceToNow } from 'date-fns'

interface Node {
  id: number
  name: string
  ip_address: string
  hostname: string
  node_type: string
  status: string
  api_key: string
  location: string
  cpu_usage: number | null
  memory_usage: number | null
  disk_usage: number | null
  last_seen: string | null
  threat_count: number
}

const NODE_TYPES = ['web_server','database','api_gateway','firewall','load_balancer','microservice','other']

const STATUS_BG: Record<string, string> = {
  online: '#00ff88', offline: '#ff4455', warning: '#ffaa00', critical: '#ff4455', unknown: '#64748b',
}

function MiniBar({ pct, warn }: { pct: number | null; warn: boolean }) {
  const v = pct ?? 0
  const color = v > 90 ? '#ff4455' : v > 70 ? '#ffaa00' : warn ? '#ffaa00' : '#00d4ff'
  return (
    <div style={{ background: '#1a2030', borderRadius: 4, height: 5, flex: 1 }}>
      <div style={{ width: `${Math.min(v, 100)}%`, height: '100%', background: color, borderRadius: 4 }} />
    </div>
  )
}

export default function NodesPage() {
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [name, setName]         = useState('')
  const [ip, setIp]             = useState('')
  const [hostname, setHostname] = useState('')
  const [nodeType, setNodeType] = useState('web_server')
  const [location, setLocation] = useState('')
  const [description, setDescription] = useState('')

  const { data: nodesRaw, isLoading } = useQuery({
    queryKey: ['nodes'],
    queryFn: () => nodesApi.list().then((r) => toArray<Node>(r.data)),
    refetchInterval: 30_000,
  })

  // ENSURE ARRAY: This prevents the "n.map is not a function" crash
  const nodes = Array.isArray(nodesRaw) ? nodesRaw : [];

  const createMut = useMutation({
    mutationFn: () => nodesApi.create({ name, ip_address: ip, hostname, node_type: nodeType, location, description }),
    onSuccess: (res: any) => {
      qc.invalidateQueries({ queryKey: ['nodes'] })
      const key = String(res.data?.api_key ?? '')
      toast.success(`Node created! Key: ${key.slice(0, 12)}…`)
      setShowForm(false)
      setName(''); setIp(''); setHostname(''); setLocation(''); setDescription('')
    },
    onError: () => toast.error('Failed to create node'),
  })

  const deleteMut = useMutation({
    mutationFn: (id: number) => nodesApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['nodes'] }); toast.success('Node removed') },
    onError: () => toast.error('Failed to remove node'),
  })

  const s: React.CSSProperties = {
    background: '#141926', border: '1px solid #1e2a3a', color: '#e2e8f0',
    borderRadius: 8, padding: '6px 12px', fontSize: 12, outline: 'none', width: '100%',
  }

  return (
    <div className="space-y-5">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h2 style={{ color: '#fff', fontWeight: 600, fontSize: 15 }}>Monitored Nodes</h2>
          <p style={{ color: '#64748b', fontSize: 12, marginTop: 2 }}>{nodes.length} nodes configured</p>
        </div>
        <button onClick={() => setShowForm(!showForm)}
          style={{ background: '#00d4ff', color: '#0a0d14', border: 'none', borderRadius: 8, padding: '8px 16px', fontSize: 13, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Plus style={{ width: 15, height: 15 }} /> Add Node
        </button>
      </div>

      {showForm && (
        <div style={{ background: '#0f1420', border: '1px solid rgba(0,212,255,.25)', borderRadius: 12, padding: 20 }}>
          <p style={{ color: '#00d4ff', fontSize: 13, fontWeight: 600, marginBottom: 12 }}>Register New Node</p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
             {/* Dynamic fields mapping */}
             {[
               {lbl: 'Node Name', val: name, fn: setName, ph: 'prod-web-01'},
               {lbl: 'IP Address', val: ip, fn: setIp, ph: '192.168.1.100'},
               {lbl: 'Hostname', val: hostname, fn: setHostname, ph: 'web01.example.com'},
               {lbl: 'Location', val: location, fn: setLocation, ph: 'us-east-1'},
             ].map((f) => (
               <div key={f.lbl}>
                 <label style={{ color: '#64748b', fontSize: 10, letterSpacing: 1, textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>{f.lbl}</label>
                 <input style={s} placeholder={f.ph} value={f.val} onChange={e => f.fn(e.target.value)} />
               </div>
             ))}
            <div>
              <label style={{ color: '#64748b', fontSize: 10, letterSpacing: 1, textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>Node Type</label>
              <select style={s} value={nodeType} onChange={e => setNodeType(e.target.value)}>
                {NODE_TYPES.map(t => <option key={t} value={t}>{t.replace(/_/g,' ')}</option>)}
              </select>
            </div>
            <div>
              <label style={{ color: '#64748b', fontSize: 10, letterSpacing: 1, textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>Description</label>
              <input style={s} placeholder="Optional" value={description} onChange={e => setDescription(e.target.value)} />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
            <button disabled={!name || !ip || createMut.isPending} onClick={() => createMut.mutate()}
              style={{ background: '#00d4ff', color: '#0a0d14', border: 'none', borderRadius: 8, padding: '7px 16px', fontSize: 12, fontWeight: 600, cursor: 'pointer', opacity: (!name || !ip) ? 0.5 : 1 }}>
              {createMut.isPending ? 'Creating…' : 'Register Node'}
            </button>
            <button onClick={() => setShowForm(false)} style={{ background: 'transparent', border: '1px solid #1e2a3a', color: '#94a3b8', borderRadius: 8, padding: '7px 16px', fontSize: 12, cursor: 'pointer' }}>Cancel</button>
          </div>
        </div>
      )}

      {isLoading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
          <div style={{ width: 36, height: 36, borderRadius: '50%', border: '2px solid rgba(0,212,255,.3)', borderTopColor: '#00d4ff', animation: 'spin 0.8s linear infinite' }} />
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
          {nodes.map((node) => (
            <div key={node.id} style={{ background: '#0f1420', border: '1px solid #1e2a3a', borderRadius: 12, padding: 16 }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 34, height: 34, borderRadius: 8, background: '#141926', border: '1px solid #1e2a3a', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Server style={{ width: 15, height: 15, color: '#64748b' }} />
                  </div>
                  <div>
                    <div style={{ color: '#fff', fontSize: 13, fontWeight: 600 }}>{node.name || 'Unnamed Node'}</div>
                    <div style={{ color: '#64748b', fontSize: 10, fontFamily: 'monospace', marginTop: 1 }}>{node.ip_address}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button onClick={() => { navigator.clipboard.writeText(node.api_key || ''); toast.success('Copied!') }} style={{ padding: 5, color: '#64748b', cursor: 'pointer', background: 'none', border: 'none' }}>
                    <Copy style={{ width: 11, height: 11 }} />
                  </button>
                  <button onClick={() => { if(window.confirm('Remove node?')) deleteMut.mutate(node.id) }} style={{ padding: 5, color: '#64748b', cursor: 'pointer', background: 'none', border: 'none' }}>
                    <Trash2 style={{ width: 11, height: 11 }} />
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: STATUS_BG[node.status] ?? '#64748b' }} />
                  <span style={{ color: '#64748b', fontSize: 11 }}>{node.status}</span>
                </span>
                <span style={{ color: '#64748b', fontSize: 10 }}>{node.node_type?.replace(/_/g,' ')}</span>
              </div>

              {([['CPU', node.cpu_usage],['MEM', node.memory_usage],['DISK', node.disk_usage]] as const).map(([lbl, val]) => (
                <div key={lbl} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5 }}>
                  <span style={{ color: '#64748b', fontSize: 10, fontFamily: 'monospace', width: 30 }}>{lbl}</span>
                  <MiniBar pct={val} warn={(val ?? 0) > 70} />
                  <span style={{ color: '#94a3b8', fontSize: 10, fontFamily: 'monospace', width: 30, textAlign: 'right' }}>
                    {val != null ? `${Math.round(val)}%` : 'N/A'}
                  </span>
                </div>
              ))}

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid #1e2a3a', paddingTop: 8, marginTop: 8 }}>
                <span style={{ color: '#64748b', fontSize: 10 }}>{node.location || 'Unknown'}</span>
                <span style={{ color: '#64748b', fontSize: 10, fontFamily: 'monospace', display: 'flex', alignItems: 'center', gap: 3 }}>
                  <Clock style={{ width: 10, height: 10 }} />
                  {node.last_seen ? formatDistanceToNow(new Date(node.last_seen), { addSuffix: true }) : 'Never'}
                </span>
              </div>
            </div>
          ))}

          {nodes.length === 0 && (
            <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '60px 0', color: '#64748b' }}>
              <Server style={{ width: 36, height: 36, margin: '0 auto 10px', opacity: 0.3 }} />
              <p style={{ fontSize: 13 }}>No nodes found.</p>
            </div>
          )}
        </div>
      )}

      {/* Styles & Installation Code */}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}