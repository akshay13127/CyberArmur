import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Server, Cpu, HardDrive, Wifi, Copy, Trash2, Clock } from 'lucide-react'
import { nodesApi } from '../services/api'
import { StatusDot, Spinner, EmptyState } from '../components/dashboard/StatCard'
import { formatDistanceToNow } from 'date-fns'
import toast from 'react-hot-toast'

const NODE_TYPES = ['web_server', 'database', 'api_gateway', 'firewall', 'load_balancer', 'microservice', 'other']

function MiniBar({ value, color }: { value: number | null; color: string }) {
  const v = value ?? 0
  const bg = v > 90 ? 'bg-red-500' : v > 70 ? 'bg-orange-500' : color
  return (
    <div className="w-full bg-bg4 rounded-full h-1.5 mt-0.5">
      <div className={`h-1.5 rounded-full transition-all ${bg}`} style={{ width: `${Math.min(v, 100)}%` }} />
    </div>
  )
}

export default function NodesPage() {
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', ip_address: '', hostname: '', node_type: 'web_server', location: '', description: '' })

  const { data: nodes, isLoading } = useQuery({
    queryKey: ['nodes'],
    queryFn: () => nodesApi.list().then(r => r.data),
    refetchInterval: 30_000,
  })

  const createMut = useMutation({
    mutationFn: (data: typeof form) => nodesApi.create(data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['nodes'] })
      toast.success(`Node created! API Key: ${res.data.api_key}`)
      setShowForm(false)
      setForm({ name: '', ip_address: '', hostname: '', node_type: 'web_server', location: '', description: '' })
    },
    onError: () => toast.error('Failed to create node'),
  })

  const deleteMut = useMutation({
    mutationFn: (id: number) => nodesApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['nodes'] })
      toast.success('Node removed')
    },
  })

  const copyKey = (key: string) => {
    navigator.clipboard.writeText(key)
    toast.success('API key copied!')
  }

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-white">Monitored Nodes</h2>
          <p className="text-xs text-muted mt-0.5">
            {nodes?.length ?? 0} nodes configured · Install the agent on each server
          </p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" />
          Add Node
        </button>
      </div>

      {/* Add node form */}
      {showForm && (
        <div className="card border-accent/20 animate-slide-up">
          <h3 className="text-sm font-semibold text-accent mb-4">Register New Node</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[
              { key: 'name',        label: 'Node Name',   placeholder: 'prod-web-01' },
              { key: 'ip_address',  label: 'IP Address',  placeholder: '192.168.1.100' },
              { key: 'hostname',    label: 'Hostname',    placeholder: 'web01.example.com' },
              { key: 'location',    label: 'Location',    placeholder: 'us-east-1' },
            ].map(({ key, label, placeholder }) => (
              <div key={key}>
                <label className="text-[10px] text-muted uppercase tracking-wide mb-1 block">{label}</label>
                <input
                  className="input text-xs py-1.5"
                  placeholder={placeholder}
                  value={(form as any)[key]}
                  onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                />
              </div>
            ))}
            <div>
              <label className="text-[10px] text-muted uppercase tracking-wide mb-1 block">Node Type</label>
              <select className="input text-xs py-1.5" value={form.node_type}
                onChange={e => setForm(f => ({ ...f, node_type: e.target.value }))}>
                {NODE_TYPES.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="text-[10px] text-muted uppercase tracking-wide mb-1 block">Description</label>
              <input className="input text-xs py-1.5" placeholder="Optional description..."
                value={form.description}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              />
            </div>
          </div>
          <div className="flex gap-2 mt-4">
            <button onClick={() => createMut.mutate(form)} disabled={!form.name || !form.ip_address || createMut.isPending}
              className="btn-primary disabled:opacity-50">
              {createMut.isPending ? 'Creating...' : 'Register Node'}
            </button>
            <button onClick={() => setShowForm(false)} className="btn-ghost">Cancel</button>
          </div>
        </div>
      )}

      {/* Nodes grid */}
      {isLoading ? (
        <div className="flex justify-center py-20"><Spinner size="lg" /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {(nodes || []).map((node: any) => (
            <div key={node.id} className="card hover:border-border2 transition-all group">
              {/* Header */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-bg3 border border-border flex items-center justify-center">
                    <Server className="w-4 h-4 text-muted" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white leading-tight">{node.name}</div>
                    <div className="text-[10px] font-mono text-muted">{node.ip_address}</div>
                  </div>
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => copyKey(node.api_key)}
                    className="p-1.5 rounded hover:bg-bg4 text-muted hover:text-accent transition-all"
                    title="Copy API Key">
                    <Copy className="w-3 h-3" />
                  </button>
                  <button onClick={() => { if (confirm('Remove this node?')) deleteMut.mutate(node.id) }}
                    className="p-1.5 rounded hover:bg-red-500/10 text-muted hover:text-red-400 transition-all">
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Status */}
              <div className="flex items-center justify-between mb-3">
                <StatusDot status={node.status} />
                <span className="text-[10px] font-mono text-muted capitalize">{node.node_type?.replace('_', ' ')}</span>
              </div>

              {/* Metrics */}
              <div className="space-y-2">
                {[
                  { label: 'CPU', value: node.cpu_usage, color: 'bg-accent' },
                  { label: 'MEM', value: node.memory_usage, color: 'bg-purple-500' },
                  { label: 'DISK', value: node.disk_usage, color: 'bg-green-500' },
                ].map(({ label, value, color }) => (
                  <div key={label} className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-muted w-8">{label}</span>
                    <div className="flex-1"><MiniBar value={value} color={color} /></div>
                    <span className="text-[10px] font-mono text-slate-400 w-8 text-right">
                      {value != null ? `${value.toFixed(0)}%` : 'N/A'}
                    </span>
                  </div>
                ))}
              </div>

              {/* Footer */}
              <div className="mt-3 pt-3 border-t border-border/50 flex items-center justify-between">
                <span className="text-[10px] text-muted">{node.location || 'Unknown location'}</span>
                <div className="flex items-center gap-1 text-[10px] text-muted font-mono">
                  <Clock className="w-3 h-3" />
                  {node.last_seen
                    ? formatDistanceToNow(new Date(node.last_seen), { addSuffix: true })
                    : 'Never'}
                </div>
              </div>
            </div>
          ))}

          {(!nodes || nodes.length === 0) && (
            <div className="col-span-3">
              <EmptyState icon={Server} message="No nodes configured. Add your first server to start monitoring." />
            </div>
          )}
        </div>
      )}

      {/* Agent install snippet */}
      {nodes?.length > 0 && (
        <div className="card border-border2">
          <h3 className="text-xs font-semibold text-slate-200 mb-3">Agent Installation</h3>
          <p className="text-xs text-muted mb-3">
            Run this on each server to start sending logs and heartbeats to CyberArmor:
          </p>
          <pre className="bg-bg text-xs font-mono text-accent p-4 rounded-lg border border-border overflow-x-auto">
{`# Install CyberArmor agent
curl -fsSL https://cyberarmor.io/install.sh | bash

# Configure with your node API key
cyberarmor-agent configure --api-key YOUR_NODE_API_KEY \\
  --server https://your-cyberarmor-instance.com

# Start agent
systemctl enable --now cyberarmor-agent`}
          </pre>
        </div>
      )}
    </div>
  )
}
