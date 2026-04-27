import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Bell, Plus, Trash2, CheckCircle, XCircle, Clock } from 'lucide-react'
import { alertsApi, toArray } from '../services/api'
import toast from 'react-hot-toast'
import { formatDistanceToNow } from 'date-fns'

interface AlertLog {
  id: number
  alert_type: string
  recipients: unknown          // could be anything from API
  status: string
  sent_at: string
  threat_type: string
  threat_severity: string
  source_ip: string
}

interface AlertRule {
  id: number
  name: string
  condition: string
  condition_value: string
  alert_type: string
  recipients: unknown          // could be anything from API
  is_active: boolean
  cooldown_minutes: number
  last_triggered: string | null
  created_at: string
}

/** Always returns a string from whatever recipients looks like */
function recipientsStr(r: unknown): string {
  if (Array.isArray(r)) return r.filter(Boolean).join(', ')
  if (typeof r === 'string') return r
  return '—'
}

const SEV: Record<string, { bg: string; color: string }> = {
  critical: { bg: 'rgba(255,68,85,.15)',   color: '#ff4455' },
  high:     { bg: 'rgba(255,170,0,.12)',   color: '#ffaa00' },
  medium:   { bg: 'rgba(168,85,247,.12)',  color: '#a855f7' },
  low:      { bg: 'rgba(0,212,255,.1)',    color: '#00d4ff' },
  info:     { bg: 'rgba(100,116,139,.15)', color: '#94a3b8' },
}

function SevBadge({ sev }: { sev: string }) {
  const st = SEV[sev] ?? SEV.info
  return (
    <span style={{ ...st, border: `1px solid ${st.color}40`, borderRadius: 20, padding: '2px 8px', fontSize: 10, fontFamily: 'monospace', fontWeight: 600, textTransform: 'uppercase' }}>
      {sev || '—'}
    </span>
  )
}

export default function AlertsPage() {
  const qc = useQueryClient()
  const [tab, setTab] = useState<'logs' | 'rules'>('logs')
  const [showForm, setShowForm] = useState(false)
  const [name, setName]   = useState('')
  const [cond, setCond]   = useState('severity_gte')
  const [condVal, setCondVal] = useState('high')
  const [alertType, setAlertType] = useState('email')
  const [recip, setRecip] = useState('')
  const [cooldown, setCooldown] = useState(15)

  // ── Queries — toArray handles ANY shape from Django ──────────
  const { data: logs = [], isLoading: logsLoading } = useQuery<AlertLog[]>({
    queryKey: ['alert-logs'],
    queryFn:  () => alertsApi.logs().then(r => toArray<AlertLog>(r.data)),
    refetchInterval: 30_000,
    enabled: tab === 'logs',
  })

  const { data: rules = [], isLoading: rulesLoading } = useQuery<AlertRule[]>({
    queryKey: ['alert-rules'],
    queryFn:  () => alertsApi.rules().then(r => toArray<AlertRule>(r.data)),
    enabled: tab === 'rules',
  })

  const createRule = useMutation({
    mutationFn: () => alertsApi.createRule({
      name, condition: cond, condition_value: condVal,
      alert_type: alertType,
      recipients: recip.split(',').map(s => s.trim()).filter(Boolean),
      cooldown_minutes: cooldown,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['alert-rules'] })
      toast.success('Alert rule created')
      setShowForm(false)
      setName(''); setCond('severity_gte'); setCondVal('high')
      setRecip(''); setCooldown(15)
    },
    onError: () => toast.error('Failed to create rule'),
  })

  const deleteRule = useMutation({
    mutationFn: (id: number) => alertsApi.deleteRule(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['alert-rules'] }); toast.success('Rule deleted') },
    onError:   () => toast.error('Failed to delete rule'),
  })

  const inp: React.CSSProperties = {
    background: '#141926', border: '1px solid #1e2a3a', color: '#e2e8f0',
    borderRadius: 8, padding: '6px 10px', fontSize: 12, outline: 'none', width: '100%',
  }

  const card: React.CSSProperties = { background: '#0f1420', border: '1px solid #1e2a3a', borderRadius: 12 }

  return (
    <div className="space-y-5">
      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, background: '#0f1420', border: '1px solid #1e2a3a', borderRadius: 10, padding: 4, width: 'fit-content' }}>
        {(['logs','rules'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            style={{
              padding: '5px 16px', borderRadius: 7, fontSize: 12, fontWeight: 500, cursor: 'pointer',
              border: tab === t ? '1px solid rgba(0,212,255,.3)' : '1px solid transparent',
              background: tab === t ? 'rgba(0,212,255,.12)' : 'transparent',
              color: tab === t ? '#00d4ff' : '#64748b',
            }}>
            {t === 'logs' ? 'Alert History' : 'Alert Rules'}
          </button>
        ))}
      </div>

      {/* ── LOGS TAB ── */}
      {tab === 'logs' && (
        <div style={card}>
          <div style={{ padding: '14px 18px', borderBottom: '1px solid #1e2a3a', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ color: '#fff', fontWeight: 600, fontSize: 14 }}>Alert History</h2>
            <span style={{ color: '#64748b', fontSize: 11, fontFamily: 'monospace' }}>last 200</span>
          </div>

          {logsLoading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
              <div style={{ width: 30, height: 30, borderRadius: '50%', border: '2px solid rgba(0,212,255,.3)', borderTopColor: '#00d4ff', animation: 'spin .8s linear infinite' }} />
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                <thead>
                  <tr style={{ background: '#141926', borderBottom: '1px solid #1e2a3a' }}>
                    {['Status','Type','Threat','Severity','Recipients','Sent'].map(h => (
                      <th key={h} style={{ padding: '8px 14px', textAlign: 'left', color: '#64748b', fontSize: 10, fontWeight: 500, letterSpacing: 1, textTransform: 'uppercase' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {logs.map(log => (
                    <tr key={log.id} style={{ borderBottom: '1px solid rgba(30,42,58,.5)' }}
                      onMouseEnter={e => (e.currentTarget as HTMLTableRowElement).style.background = '#141926'}
                      onMouseLeave={e => (e.currentTarget as HTMLTableRowElement).style.background = 'transparent'}>
                      <td style={{ padding: '10px 14px' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 5, color: log.status === 'sent' ? '#00ff88' : '#ff4455' }}>
                          {log.status === 'sent' ? <CheckCircle style={{ width: 13, height: 13 }} /> : <XCircle style={{ width: 13, height: 13 }} />}
                          {log.status || '—'}
                        </span>
                      </td>
                      <td style={{ padding: '10px 14px', color: '#64748b' }}>{log.alert_type || '—'}</td>
                      <td style={{ padding: '10px 14px', color: '#94a3b8' }}>{log.threat_type || '—'}</td>
                      <td style={{ padding: '10px 14px' }}><SevBadge sev={log.threat_severity} /></td>
                      <td style={{ padding: '10px 14px', color: '#64748b', fontFamily: 'monospace', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {recipientsStr(log.recipients)}
                      </td>
                      <td style={{ padding: '10px 14px', color: '#64748b', whiteSpace: 'nowrap' }}>
                        {log.sent_at ? formatDistanceToNow(new Date(log.sent_at), { addSuffix: true }) : '—'}
                      </td>
                    </tr>
                  ))}
                  {logs.length === 0 && (
                    <tr><td colSpan={6} style={{ padding: '60px 0', textAlign: 'center' }}>
                      <Bell style={{ width: 32, height: 32, margin: '0 auto 8px', color: 'rgba(100,116,139,.4)' }} />
                      <p style={{ color: '#64748b', fontSize: 13 }}>No alerts sent yet</p>
                    </td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── RULES TAB ── */}
      {tab === 'rules' && (
        <div className="space-y-4">
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button onClick={() => setShowForm(!showForm)}
              style={{ background: '#00d4ff', color: '#0a0d14', border: 'none', borderRadius: 8, padding: '8px 16px', fontSize: 13, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Plus style={{ width: 15, height: 15 }} /> New Rule
            </button>
          </div>

          {/* Create form */}
          {showForm && (
            <div style={{ background: '#0f1420', border: '1px solid rgba(0,212,255,.25)', borderRadius: 12, padding: 18 }}>
              <p style={{ color: '#00d4ff', fontSize: 13, fontWeight: 600, marginBottom: 12 }}>Create Alert Rule</p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ color: '#64748b', fontSize: 10, letterSpacing: 1, textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>Rule Name</label>
                  <input style={inp} placeholder="Critical threat alert" value={name} onChange={e => setName(e.target.value)} />
                </div>
                <div>
                  <label style={{ color: '#64748b', fontSize: 10, letterSpacing: 1, textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>Condition</label>
                  <select style={inp} value={cond} onChange={e => setCond(e.target.value)}>
                    <option value="severity_gte">Severity ≥</option>
                    <option value="threat_type">Threat Type Is</option>
                    <option value="rate">Rate Exceeds</option>
                  </select>
                </div>
                <div>
                  <label style={{ color: '#64748b', fontSize: 10, letterSpacing: 1, textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>Value</label>
                  <input style={inp} placeholder="high" value={condVal} onChange={e => setCondVal(e.target.value)} />
                </div>
                <div>
                  <label style={{ color: '#64748b', fontSize: 10, letterSpacing: 1, textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>Cooldown (min)</label>
                  <input type="number" style={inp} value={cooldown} min={1} onChange={e => setCooldown(Number(e.target.value))} />
                </div>
                <div style={{ gridColumn: '1/-1' }}>
                  <label style={{ color: '#64748b', fontSize: 10, letterSpacing: 1, textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>Recipients (comma-separated)</label>
                  <input style={inp} placeholder="admin@example.com, sec@example.com" value={recip} onChange={e => setRecip(e.target.value)} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
                <button disabled={!name || createRule.isPending} onClick={() => createRule.mutate()}
                  style={{ background: '#00d4ff', color: '#0a0d14', border: 'none', borderRadius: 8, padding: '7px 16px', fontSize: 12, fontWeight: 600, cursor: 'pointer', opacity: !name ? 0.5 : 1 }}>
                  {createRule.isPending ? 'Creating…' : 'Create Rule'}
                </button>
                <button onClick={() => setShowForm(false)}
                  style={{ background: 'transparent', border: '1px solid #1e2a3a', color: '#94a3b8', borderRadius: 8, padding: '7px 16px', fontSize: 12, cursor: 'pointer' }}>
                  Cancel
                </button>
              </div>
            </div>
          )}

          {rulesLoading && (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
              <div style={{ width: 30, height: 30, borderRadius: '50%', border: '2px solid rgba(0,212,255,.3)', borderTopColor: '#00d4ff', animation: 'spin .8s linear infinite' }} />
            </div>
          )}

          {!rulesLoading && (
            <div className="space-y-3">
              {rules.map(rule => (
                <div key={rule.id} style={{ ...card, padding: '14px 16px', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                    <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(0,212,255,.08)', border: '1px solid rgba(0,212,255,.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Bell style={{ width: 14, height: 14, color: '#00d4ff' }} />
                    </div>
                    <div>
                      <p style={{ color: '#fff', fontSize: 13, fontWeight: 600, margin: 0 }}>{rule.name}</p>
                      <p style={{ color: '#64748b', fontSize: 11, margin: '3px 0 0' }}>
                        {String(rule.condition || '').replace(/_/g,' ')}: <span style={{ color: '#cbd5e1' }}>{rule.condition_value}</span>
                        &nbsp;·&nbsp;
                        <Clock style={{ width: 10, height: 10, display: 'inline', verticalAlign: 'middle' }} /> {rule.cooldown_minutes}min
                      </p>
                      <p style={{ color: '#64748b', fontSize: 11, fontFamily: 'monospace', margin: '2px 0 0' }}>
                        → {recipientsStr(rule.recipients)}
                      </p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: rule.is_active ? '#00ff88' : '#64748b', display: 'inline-block' }} />
                    <button onClick={() => { if(window.confirm('Delete rule?')) deleteRule.mutate(rule.id) }}
                      style={{ padding: 5, borderRadius: 5, background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer' }}>
                      <Trash2 style={{ width: 13, height: 13 }} />
                    </button>
                  </div>
                </div>
              ))}

              {rules.length === 0 && (
                <div style={{ textAlign: 'center', padding: '60px 0', color: '#64748b' }}>
                  <Bell style={{ width: 32, height: 32, margin: '0 auto 10px', opacity: 0.3 }} />
                  <p style={{ fontSize: 13 }}>No alert rules configured</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}