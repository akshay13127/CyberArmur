import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Shield, Eye, EyeOff, Lock, Mail, ArrowLeft } from 'lucide-react'
import { authApi } from '../services/api'
import { useAuthStore } from '../store/authStore'
import toast from 'react-hot-toast'
import logo from '../images/logo2.png'

export default function LoginPage() {
  const navigate = useNavigate()
  const setAuth = useAuthStore(s => s.setAuth)
  const [email, setEmail]   = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [tab, setTab] = useState<'login'|'register'>('login')

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !password) return
    setLoading(true)
    try {
      const { data } = await authApi.login(email, password)
      setAuth(data.access, data.refresh, data.user)
      toast.success(`Welcome, ${data.user.first_name || data.user.email}!`)
      navigate('/app/dashboard')
    } catch (err: unknown) {
      const e = err as { response?: { data?: { detail?: string } } }
      toast.error(e.response?.data?.detail || 'Invalid credentials')
    } finally {
      setLoading(false)
    }
  }

  const inp: React.CSSProperties = {
    width: '100%', background: '#141926', border: '1px solid #1e2a3a',
    color: '#e2e8f0', borderRadius: 9, padding: '10px 14px', fontSize: 13,
    outline: 'none', transition: 'border-color .15s',
  }

  return (
    <div style={{
      minHeight: '100vh', background: '#0a0d14',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24,
      backgroundImage: 'radial-gradient(ellipse 70% 50% at 50% 0%, rgba(0,212,255,.05) 0%, transparent 70%)',
    }}>
      {/* Back to home */}
      <Link to="/home/" style={{
        position: 'fixed', top: 20, left: 24,
        display: 'flex', alignItems: 'center', gap: 6,
        color: '#64748b', textDecoration: 'none', fontSize: 13,
        transition: 'color .15s',
      }}
        onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = '#e2e8f0'}
        onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = '#64748b'}>
        <ArrowLeft style={{ width: 14, height: 14 }} />
        Back to Home
      </Link>

      <div style={{ width: '100%', maxWidth: 420 }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{
            width: 58, height: 58, borderRadius: 14, margin: '0 auto 14px',
            background: 'linear-gradient(135deg,#00d4ff,#a855f7)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 0 32px rgba(0,212,255,.2)',
          }}>
            <img
        src={logo}
        alt="CyberArmour Logo"
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          borderRadius: 14,
          boxShadow: '0 0 20px rgba(168,85,247,0.5)'
        }}
      />
          </div>
          <h1 style={{ color: '#fff', fontSize: 22, fontWeight: 700 }}>CyberArmour</h1>
          <p style={{ color: '#64748b', fontSize: 13, marginTop: 4 }}>Security Intelligence Platform</p>
        </div>

        {/* Tab switcher */}
        <div style={{ display: 'flex', gap: 3, background: '#0f1420', border: '1px solid #1e2a3a', borderRadius: 10, padding: 3, marginBottom: 20 }}>
          {(['login','register'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              style={{
                flex: 1, padding: '8px', borderRadius: 8, fontSize: 13, fontWeight: 500,
                cursor: 'pointer', border: 'none', transition: 'all .15s',
                background: tab === t ? 'rgba(0,212,255,.15)' : 'transparent',
                color: tab === t ? '#00d4ff' : '#64748b',
                boxShadow: tab === t ? '0 0 0 1px rgba(0,212,255,.3)' : 'none',
              }}>
              {t === 'login' ? 'Sign In' : 'Register'}
            </button>
          ))}
        </div>

        {tab === 'login' ? (
          <form onSubmit={handleLogin}
            style={{ background: '#0f1420', border: '1px solid #1e2a3a', borderRadius: 14, padding: 26 }}>
            <div style={{ marginBottom: 14 }}>
              <label style={{ color: '#64748b', fontSize: 10, letterSpacing: 1, textTransform: 'uppercase', display: 'block', marginBottom: 5 }}>Email</label>
              <div style={{ position: 'relative' }}>
                <Mail style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', width: 14, height: 14, color: '#64748b' }} />
                <input type="email" style={{ ...inp, paddingLeft: 36 }}
                  placeholder="analyst@company.com" value={email}
                  onChange={e => setEmail(e.target.value)} required />
              </div>
            </div>
            <div style={{ marginBottom: 20 }}>
              <label style={{ color: '#64748b', fontSize: 10, letterSpacing: 1, textTransform: 'uppercase', display: 'block', marginBottom: 5 }}>Password</label>
              <div style={{ position: 'relative' }}>
                <Lock style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', width: 14, height: 14, color: '#64748b' }} />
                <input type={showPw ? 'text' : 'password'} style={{ ...inp, paddingLeft: 36, paddingRight: 36 }}
                  placeholder="••••••••" value={password}
                  onChange={e => setPassword(e.target.value)} required />
                <button type="button" onClick={() => setShowPw(!showPw)}
                  style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', padding: 0 }}>
                  {showPw ? <EyeOff style={{ width: 14, height: 14 }} /> : <Eye style={{ width: 14, height: 14 }} />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={loading}
              style={{
                width: '100%', background: '#00d4ff', color: '#0a0d14',
                border: 'none', borderRadius: 9, padding: '11px', fontSize: 14,
                fontWeight: 700, cursor: 'pointer', opacity: loading ? .7 : 1,
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              }}>
              {loading ? (
                <><div style={{ width: 16, height: 16, borderRadius: '50%', border: '2px solid rgba(10,13,20,.3)', borderTopColor: '#0a0d14', animation: 'spin .8s linear infinite' }} /> Authenticating…</>
              ) : 'Sign In'}
            </button>

            <p style={{ textAlign: 'center', marginTop: 14, fontSize: 12, color: '#64748b' }}>
              Demo: <span style={{ fontFamily: 'monospace', color: '#00d4ff' }}>admin@cyberarmor.io</span>{' '}
              / <span style={{ fontFamily: 'monospace', color: '#00d4ff' }}>changeme123</span>
            </p>
          </form>
        ) : (
          <RegisterForm onSuccess={() => setTab('login')} />
        )}
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}

function RegisterForm({ onSuccess }: { onSuccess: () => void }) {
  const [f, setF] = useState({ email:'', username:'', first_name:'', last_name:'', password:'', password2:'', organization:'' })
  const [loading, setLoading] = useState(false)

  const inp: React.CSSProperties = {
    width: '100%', background: '#141926', border: '1px solid #1e2a3a',
    color: '#e2e8f0', borderRadius: 9, padding: '9px 12px', fontSize: 12,
    outline: 'none',
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (f.password !== f.password2) { toast.error('Passwords do not match'); return }
    setLoading(true)
    try {
      await authApi.register(f)
      toast.success('Account created! Please sign in.')
      onSuccess()
    } catch (err: unknown) {
      const e = err as { response?: { data?: Record<string,unknown> } }
      const msgs = Object.values(e.response?.data ?? {}).flat().join(' ')
      toast.error(msgs || 'Registration failed')
    } finally { setLoading(false) }
  }

  return (
    <form onSubmit={handleSubmit}
      style={{ background: '#0f1420', border: '1px solid #1e2a3a', borderRadius: 14, padding: 24 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
        {([['first_name','First Name'],['last_name','Last Name']] as const).map(([k,lbl]) => (
          <div key={k}>
            <label style={{ color: '#64748b', fontSize: 10, letterSpacing: 1, textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>{lbl}</label>
            <input style={inp} value={f[k]} onChange={e => setF(p => ({ ...p, [k]: e.target.value }))} />
          </div>
        ))}
      </div>
      {([['email','Email','email'],['username','Username','text'],['organization','Organization','text'],['password','Password','password'],['password2','Confirm Password','password']] as const).map(([k,lbl,type]) => (
        <div key={k} style={{ marginBottom: 10 }}>
          <label style={{ color: '#64748b', fontSize: 10, letterSpacing: 1, textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>{lbl}</label>
          <input type={type} style={inp} value={f[k]}
            onChange={e => setF(p => ({ ...p, [k]: e.target.value }))}
            required={k !== 'organization'} />
        </div>
      ))}
      <button type="submit" disabled={loading}
        style={{ width: '100%', background: '#00d4ff', color: '#0a0d14', border: 'none', borderRadius: 9, padding: '10px', fontSize: 13, fontWeight: 700, cursor: 'pointer', marginTop: 4, opacity: loading ? .7 : 1 }}>
        {loading ? 'Creating…' : 'Create Account'}
      </button>
    </form>
  )
}