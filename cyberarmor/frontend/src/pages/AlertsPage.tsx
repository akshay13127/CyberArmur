import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Bell, Plus, Mail, Trash2, CheckCircle, XCircle, Clock } from 'lucide-react'
import { alertsApi } from '../services/api'
import { SeverityBadge, ThreatTypeBadge, EmptyState, Spinner } from '../components/dashboard/StatCard'
import { formatDistanceToNow } from 'date-fns'
import toast from 'react-hot-toast'

export default function AlertsPage() {
  const qc = useQueryClient()
  const [tab, setTab] = useState<'logs' | 'rules'>('logs')
  const [showRuleForm, setShowRuleForm] = useState(false)
  const [ruleForm, setRuleForm] = useState({
    name: '', condition: 'severity_gte', condition_value: 'high',
    alert_type: 'email', recipients: '', cooldown_minutes: 15,
  })

  const { data: logs, isLoading: logsLoading } = useQuery({
    queryKey: ['alert-logs'],
    queryFn: () => alertsApi.logs().then(r => r.data),
    refetchInterval: 30_000,
    enabled: tab === 'logs',
  })

  const { data: rules, isLoading: rulesLoading } = useQuery({
    queryKey: ['alert-rules'],
    queryFn: () => alertsApi.rules().then(r => r.data),
    enabled: tab === 'rules',
  })

  const createRule = useMutation({
    mutationFn: () => alertsApi.createRule({
      ...ruleForm,
      recipients: ruleForm.recipients.split(',').map(s => s.trim()).filter(Boolean),
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['alert-rules'] })
      toast.success('Alert rule created')
      setShowRuleForm(false)
    },
    onError: () => toast.error('Failed to create rule'),
  })

  const deleteRule = useMutation({
    mutationFn: (id: number) => alertsApi.deleteRule(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['alert-rules'] })
      toast.success('Rule deleted')
    },
  })

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Tabs */}
      <div className="flex gap-1 bg-bg2 p-1 rounded-lg w-fit border border-border">
        {(['logs', 'rules'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-1.5 rounded-md text-xs font-medium transition-all capitalize ${
              tab === t ? 'bg-accent/20 text-accent border border-accent/30' : 'text-muted hover:text-slate-300'
            }`}>
            {t === 'logs' ? 'Alert History' : 'Alert Rules'}
          </button>
        ))}
      </div>

      {tab === 'logs' && (
        <div className="card">
          <h2 className="text-sm font-semibold text-slate-200 mb-4">
            Alert History
            <span className="ml-2 text-[10px] font-mono text-muted">Last 200 alerts</span>
          </h2>
          {logsLoading ? (
            <div className="flex justify-center py-12"><Spinner /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border text-muted uppercase tracking-widest">
                    <th className="text-left py-2 pr-3 font-medium">Status</th>
                    <th className="text-left py-2 pr-3 font-medium">Type</th>
                    <th className="text-left py-2 pr-3 font-medium">Threat</th>
                    <th className="text-left py-2 pr-3 font-medium">Severity</th>
                    <th className="text-left py-2 pr-3 font-medium">Recipients</th>
                    <th className="text-left py-2 font-medium">Sent</th>
                  </tr>
                </thead>
                <tbody>
                  {(logs || []).map((log: any) => (
                    <tr key={log.id} className="border-b border-border/40 hover:bg-bg4/50">
                      <td className="py-2.5 pr-3">
                        <span className={`flex items-center gap-1 ${
                          log.status === 'sent' ? 'text-green-400' : 'text-red-400'
                        }`}>
                          {log.status === 'sent'
                            ? <CheckCircle className="w-3.5 h-3.5" />
                            : <XCircle className="w-3.5 h-3.5" />
                          }
                          {log.status}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3">
                        <span className="flex items-center gap-1 text-muted">
                          <Mail className="w-3 h-3" />
                          {log.alert_type}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 text-muted">{log.threat_type}</td>
                      <td className="py-2.5 pr-3">
                        <SeverityBadge severity={log.threat_severity} />
                      </td>
                      <td className="py-2.5 pr-3 text-muted truncate max-w-[180px]">
                        {(log.recipients || []).join(', ')}
                      </td>
                      <td className="py-2.5 text-muted whitespace-nowrap">
                        {formatDistanceToNow(new Date(log.sent_at), { addSuffix: true })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!logs?.length && <EmptyState icon={Bell} message="No alerts sent yet" />}
            </div>
          )}
        </div>
      )}

      {tab === 'rules' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => setShowRuleForm(!showRuleForm)} className="btn-primary flex items-center gap-2">
              <Plus className="w-4 h-4" />
              New Rule
            </button>
          </div>

          {showRuleForm && (
            <div className="card border-accent/20 animate-slide-up">
              <h3 className="text-sm font-semibold text-accent mb-4">Create Alert Rule</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] text-muted uppercase tracking-wide mb-1 block">Rule Name</label>
                  <input className="input text-xs py-1.5" placeholder="Critical threat alert"
                    value={ruleForm.name} onChange={e => setRuleForm(f => ({ ...f, name: e.target.value }))} />
                </div>
                <div>
                  <label className="text-[10px] text-muted uppercase tracking-wide mb-1 block">Condition</label>
                  <select className="input text-xs py-1.5" value={ruleForm.condition}
                    onChange={e => setRuleForm(f => ({ ...f, condition: e.target.value }))}>
                    <option value="severity_gte">Severity ≥</option>
                    <option value="threat_type">Threat Type Is</option>
                    <option value="rate">Attack Rate Exceeds</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-muted uppercase tracking-wide mb-1 block">Condition Value</label>
                  <input className="input text-xs py-1.5" placeholder="high"
                    value={ruleForm.condition_value}
                    onChange={e => setRuleForm(f => ({ ...f, condition_value: e.target.value }))} />
                </div>
                <div>
                  <label className="text-[10px] text-muted uppercase tracking-wide mb-1 block">Cooldown (minutes)</label>
                  <input type="number" className="input text-xs py-1.5" value={ruleForm.cooldown_minutes}
                    onChange={e => setRuleForm(f => ({ ...f, cooldown_minutes: +e.target.value }))} />
                </div>
                <div className="md:col-span-2">
                  <label className="text-[10px] text-muted uppercase tracking-wide mb-1 block">Recipients (comma separated)</label>
                  <input className="input text-xs py-1.5" placeholder="admin@example.com, sec@example.com"
                    value={ruleForm.recipients}
                    onChange={e => setRuleForm(f => ({ ...f, recipients: e.target.value }))} />
                </div>
              </div>
              <div className="flex gap-2 mt-4">
                <button onClick={() => createRule.mutate()} disabled={!ruleForm.name || createRule.isPending}
                  className="btn-primary disabled:opacity-50">
                  {createRule.isPending ? 'Creating...' : 'Create Rule'}
                </button>
                <button onClick={() => setShowRuleForm(false)} className="btn-ghost">Cancel</button>
              </div>
            </div>
          )}

          {rulesLoading ? (
            <div className="flex justify-center py-12"><Spinner /></div>
          ) : (
            <div className="grid gap-3">
              {(rules || []).map((rule: any) => (
                <div key={rule.id} className="card-sm flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-accent/10 border border-accent/20 flex items-center justify-center mt-0.5">
                      <Bell className="w-3.5 h-3.5 text-accent" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-white">{rule.name}</div>
                      <div className="text-xs text-muted mt-0.5">
                        {rule.condition.replace('_', ' ')}: <span className="text-slate-300">{rule.condition_value}</span>
                        <span className="mx-2">·</span>
                        <span className="flex items-center gap-1 inline-flex">
                          <Clock className="w-3 h-3" /> {rule.cooldown_minutes}min cooldown
                        </span>
                      </div>
                      <div className="text-[10px] text-muted mt-1 font-mono">
                        → {(rule.recipients || []).join(', ')}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`w-1.5 h-1.5 rounded-full ${rule.is_active ? 'dot-online' : 'bg-muted'}`} />
                    <button onClick={() => { if (confirm('Delete this rule?')) deleteRule.mutate(rule.id) }}
                      className="p-1.5 rounded hover:bg-red-500/10 text-muted hover:text-red-400 transition-all">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
              {!rules?.length && <EmptyState icon={Bell} message="No alert rules configured" />}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
