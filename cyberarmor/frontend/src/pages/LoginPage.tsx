import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Shield, Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { authApi } from '../services/api'
import { useAuthStore } from '../store/authStore'
import toast from 'react-hot-toast'

export default function LoginPage() {
  const navigate = useNavigate()
  const setAuth = useAuthStore(s => s.setAuth)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [tab, setTab] = useState<'login' | 'register'>('login')

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !password) return
    setLoading(true)
    try {
      const { data } = await authApi.login(email, password)
      setAuth(data.access, data.refresh, data.user)
      toast.success(`Welcome back, ${data.user.first_name || data.user.email}`)
      navigate('/dashboard')
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Invalid credentials')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center p-4">
      {/* Background grid */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(0,212,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(0,212,255,0.03)_1px,transparent_1px)] bg-[size:60px_60px]" />

      <div className="relative w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex w-16 h-16 rounded-2xl bg-accent/10 border border-accent/30 items-center justify-center mb-4 shadow-lg shadow-accent/10">
            <Shield className="w-8 h-8 text-accent" />
          </div>
          <h1 className="text-2xl font-bold text-white">CyberArmor</h1>
          <p className="text-sm text-muted mt-1">Security Intelligence Platform</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-bg2 p-1 rounded-lg border border-border mb-6">
          {(['login', 'register'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`flex-1 py-2 rounded-md text-sm font-medium transition-all capitalize ${
                tab === t ? 'bg-accent/20 text-accent border border-accent/30' : 'text-muted hover:text-slate-300'
              }`}>
              {t === 'login' ? 'Sign In' : 'Register'}
            </button>
          ))}
        </div>

        {tab === 'login' ? (
          <form onSubmit={handleLogin} className="card space-y-4">
            <div>
              <label className="text-[10px] text-muted uppercase tracking-wide mb-1 block">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
                <input
                  type="email" className="input pl-10" placeholder="analyst@company.com"
                  value={email} onChange={e => setEmail(e.target.value)} required
                />
              </div>
            </div>
            <div>
              <label className="text-[10px] text-muted uppercase tracking-wide mb-1 block">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
                <input
                  type={showPw ? 'text' : 'password'} className="input pl-10 pr-10"
                  placeholder="••••••••"
                  value={password} onChange={e => setPassword(e.target.value)} required
                />
                <button type="button" onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-slate-300">
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={loading}
              className="btn-primary w-full py-2.5 disabled:opacity-50 flex items-center justify-center gap-2">
              {loading
                ? <><div className="w-4 h-4 border-2 border-bg/30 border-t-bg rounded-full animate-spin" /> Authenticating...</>
                : 'Sign In'
              }
            </button>
          </form>
        ) : (
          <RegisterForm onSuccess={() => setTab('login')} />
        )}

        {/* Demo credentials hint */}
        <p className="text-center text-xs text-muted mt-4">
          Demo: <span className="font-mono text-accent">admin@cyberarmor.io</span> /
          <span className="font-mono text-accent"> changeme123</span>
        </p>
      </div>
    </div>
  )
}

function RegisterForm({ onSuccess }: { onSuccess: () => void }) {
  const [form, setForm] = useState({
    email: '', username: '', first_name: '', last_name: '',
    password: '', password2: '', organization: '',
  })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (form.password !== form.password2) {
      toast.error('Passwords do not match')
      return
    }
    setLoading(true)
    try {
      await authApi.register(form)
      toast.success('Account created! Please sign in.')
      onSuccess()
    } catch (err: any) {
      const errs = err.response?.data
      const msg = errs ? Object.values(errs).flat().join(' ') : 'Registration failed'
      toast.error(msg as string)
    } finally {
      setLoading(false)
    }
  }

  const setF = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  return (
    <form onSubmit={handleSubmit} className="card space-y-3">
      <div className="grid grid-cols-2 gap-3">
        {[
          { k: 'first_name', label: 'First Name', type: 'text' },
          { k: 'last_name',  label: 'Last Name',  type: 'text' },
        ].map(({ k, label, type }) => (
          <div key={k}>
            <label className="text-[10px] text-muted uppercase tracking-wide mb-1 block">{label}</label>
            <input type={type} className="input text-sm" value={(form as any)[k]}
              onChange={e => setF(k, e.target.value)} />
          </div>
        ))}
      </div>
      {[
        { k: 'email',        label: 'Email',        type: 'email',    ph: 'you@company.com' },
        { k: 'username',     label: 'Username',     type: 'text',     ph: 'analyst01' },
        { k: 'organization', label: 'Organization', type: 'text',     ph: 'Acme Corp' },
        { k: 'password',     label: 'Password',     type: 'password', ph: '••••••••' },
        { k: 'password2',    label: 'Confirm',      type: 'password', ph: '••••••••' },
      ].map(({ k, label, type, ph }) => (
        <div key={k}>
          <label className="text-[10px] text-muted uppercase tracking-wide mb-1 block">{label}</label>
          <input type={type} className="input text-sm" placeholder={ph}
            value={(form as any)[k]} onChange={e => setF(k, e.target.value)} required={k !== 'organization'} />
        </div>
      ))}
      <button type="submit" disabled={loading}
        className="btn-primary w-full py-2.5 disabled:opacity-50">
        {loading ? 'Creating account...' : 'Create Account'}
      </button>
    </form>
  )
}
