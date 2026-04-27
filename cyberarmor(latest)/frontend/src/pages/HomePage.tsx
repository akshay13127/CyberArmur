import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import logo from '../images/logo2.png'
import { useAuthStore } from '../store/authStore'
import { authApi } from '../services/api'
import { LogOut, LayoutDashboard, User } from 'lucide-react'



// ── Scanline CSS injected once ────────────────────────────────────
const GLOBAL_CSS = `
@import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Space+Grotesk:wght@400;500;600;700&display=swap');
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth}
body{background:#0a0d14;color:#e2e8f0;font-family:'Space Grotesk',sans-serif;overflow-x:hidden}
body::before{content:'';position:fixed;top:0;left:0;width:100%;height:100%;
  background:repeating-linear-gradient(0deg,transparent,transparent 2px,rgba(0,212,255,.012) 2px,rgba(0,212,255,.012) 4px);
  pointer-events:none;z-index:9999}
@keyframes pulse2{0%,100%{opacity:1}50%{opacity:.4}}
@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
@keyframes scan{0%{top:-40px}100%{top:100%}}
@keyframes glow{0%,100%{text-shadow:0 0 20px rgba(0,212,255,.5)}50%{text-shadow:0 0 40px rgba(0,212,255,.9),0 0 60px rgba(0,212,255,.4)}}
@keyframes slideUp{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}
`

const V = {
  bg:'#0a0d14', bg2:'#0f1420', bg3:'#141926', bg4:'#1a2030',
  border:'#1e2a3a', border2:'#263345',
  text:'#e2e8f0', muted:'#64748b',
  accent:'#00d4ff', green:'#00ff88', red:'#ff4455', orange:'#ffaa00', purple:'#a855f7',
}

const NAV_LINKS = ['Features','Pricing','How It Works','Docs','About']

const FEATURES = [
  { icon:'🛡️', title:'Real-Time Threat Detection', color: V.red,
    desc:'Detect SQL injection, XSS, DDoS, brute force and 40+ attack patterns the moment they hit your servers.' },
  { icon:'📊', title:'Security Dashboard', color: V.accent,
    desc:'Live charts, threat timelines, geo maps and attack breakdowns on a single command-center dashboard.' },
  { icon:'⚡', title:'Instant Alerts', color: V.orange,
    desc:'Email, Slack and webhook alerts within seconds of detection. Configurable thresholds and cooldowns.' },
  { icon:'🌐', title:'Multi-Node Monitoring', color: V.green,
    desc:'Monitor unlimited servers, load balancers, APIs and databases from a single pane of glass.' },
  { icon:'🔍', title:'IP Intelligence', color: V.purple,
    desc:'Geo-block countries, score attacker IPs by risk, view ASN info and one-click block malicious actors.' },
  { icon:'📋', title:'Compliance Reports', color: V.accent,
    desc:'Auto-generated OWASP, PCI-DSS and SOC2 audit reports. Export PDF with one click.' },
]

const PLANS = [
  { name:'Starter', price:29, color: V.accent, popular: false,
    nodes: 3, features:[
      '3 monitored servers','10,000 req/day log ingestion','SQLi, XSS, DDoS detection',
      'Email alerts','7-day log retention','Community support',
    ]},
  { name:'Pro', price:99, color: V.green, popular: true,
    nodes: 25, features:[
      '25 monitored servers','Unlimited log ingestion','All attack detection modules',
      'Email + Slack + Webhook alerts','90-day log retention','IP intelligence & geo-blocking',
      'Custom detection rules','Priority support',
    ]},
  { name:'Enterprise', price:299, color: V.purple, popular: false,
    nodes: -1, features:[
      'Unlimited servers','Unlimited log ingestion','All Pro features',
      'Custom ML models','SIEM integration','SSO / SAML','Dedicated SLA',
      'On-premise deployment option','24/7 phone support',
    ]},
]

const STEPS = [
  { n:'01', title:'Install Agent', color: V.accent,
    desc:'Run one curl command on each server. The agent starts sending logs in under 2 minutes.' },
  { n:'02', title:'Configure Nodes', color: V.green,
    desc:'Register your servers in the dashboard, set alert thresholds and detection rules.' },
  { n:'03', title:'Monitor in Real-Time', color: V.orange,
    desc:'Attacks are detected, blocked and displayed on your dashboard the instant they occur.' },
  { n:'04', title:'Get Alerts & Reports', color: V.purple,
    desc:'Receive instant notifications. Generate compliance reports. Sleep soundly.' },
]

const STATS = [
  { value:'2.4B+', label:'Attacks Blocked' },
  { value:'99.98%', label:'Detection Accuracy' },
  { value:'< 50ms', label:'Detection Latency' },
  { value:'14,000+', label:'Protected Servers' },
]

const TESTIMONIALS = [
  { name:'Priya Sharma', role:'CTO, FinStack', avatar:'PS', color:'#00d4ff',
    text:'CyberArmor caught a SQL injection campaign targeting our payment API within 3 seconds. The attacker had no idea we were watching.' },
  { name:'Marcus Webb', role:'DevOps Lead, Shopflow', avatar:'MW', color:'#00ff88',
    text:'We went from zero security visibility to a full threat dashboard in one afternoon. The agent install is genuinely 2 minutes.' },
  { name:'Anya Kowalski', role:'CISO, MediCloud', avatar:'AK', color:'#a855f7',
    text:'The compliance reports alone justify the cost. Our SOC2 audit prep time dropped from 3 weeks to 2 days.' },
]
const menuItemStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  padding: '10px 14px',
  fontSize: 13,
  color: '#e2e8f0',
  cursor: 'pointer',
  borderBottom: '1px solid #1e2a3a',
  transition: 'background .15s',
}

export default function HomePage() {
  const navigate = useNavigate()
  const [billing, setBilling] = useState<'monthly'|'annual'>('monthly')
  const [nav, setNav] = useState(false) // mobile nav open

  useEffect(() => {
    const style = document.createElement('style')
    style.textContent = GLOBAL_CSS
    document.head.appendChild(style)
    return () => { document.head.removeChild(style) }
  }, [])

  const price = (p: number) => billing === 'annual' ? Math.round(p * 0.8) : p

  // ── Shared style atoms ──────────────────────────────────────────
  const card = (border = V.border): React.CSSProperties => ({
    background: V.bg2,
    border: `1px solid ${border}`,
    borderRadius: 16,
    padding: 28,
  })
  // inside component
    const { user, refreshToken, logout } = useAuthStore()
    const [openMenu, setOpenMenu] = useState(false)

    const handleLogout = async () => {
        try { await authApi.logout(refreshToken!) } catch {}
        logout()
        navigate('/')
    }

  return (
    <div style={{ minHeight: '100vh' }}>

      {/* ── NAV ───────────────────────────────────────────────── */}
      <nav style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 200,
        background: 'rgba(10,13,20,.92)', backdropFilter: 'blur(12px)',
        borderBottom: `1px solid ${V.border}`,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 40px', height: 64,
      }}>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
          <div style={{
            width: 34, height: 34,
            background: 'linear-gradient(135deg,#00d4ff,#a855f7)',
            borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center',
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
          <span style={{ color: '#fff', fontWeight: 700, fontSize: 16 }}>CyberArmour</span>
          <span style={{ color: V.accent, fontFamily: 'IBM Plex Mono, monospace', fontSize: 9, letterSpacing: 2 }}>v2.4.1</span>
        </div>

        {/* Links */}
        <div style={{ display: 'flex', gap: 32 }}>
          {NAV_LINKS.map(l => (
            <a key={l} href={`#${l.toLowerCase().replace(' ','-')}`}
              style={{ color: V.muted, fontSize: 13, textDecoration: 'none', transition: 'color .15s' }}
              onMouseEnter={e => (e.target as HTMLElement).style.color = '#fff'}
              onMouseLeave={e => (e.target as HTMLElement).style.color = V.muted}>
              {l}
            </a>
          ))}
        </div>

        {/* CTA buttons */}
        {/* <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <button onClick={() => navigate('/login')}
            style={{ background: 'transparent', border: `1px solid ${V.border2}`, color: V.text,
              padding: '8px 18px', borderRadius: 8, fontSize: 13, cursor: 'pointer' }}>
            Sign In
          </button>
          <button onClick={() => navigate('/login')}
            style={{ background: V.accent, color: '#0a0d14', border: 'none',
              padding: '8px 18px', borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
            Start Free Trial
          </button>
        </div> */}
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', position: 'relative' }}>
  {user ? (
    <>
      {/* USER BUTTON */}
      <div
        onClick={() => setOpenMenu(!openMenu)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          cursor: 'pointer',
          padding: '6px 10px',
          borderRadius: 8,
          background: '#0f1420',
          border: '1px solid #1e2a3a',
        }}
      >
        {/* Avatar */}
        <div style={{
          width: 32,
          height: 32,
          borderRadius: '50%',
          background: 'rgba(0,212,255,.15)',
          border: '1px solid rgba(0,212,255,.3)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 12,
          fontWeight: 700,
          color: '#00d4ff',
        }}>
          {user?.email?.[0]?.toUpperCase() ?? 'U'}
        </div>

        {/* Name */}
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: 12, color: '#e2e8f0', fontWeight: 600 }}>
            {user?.first_name || user?.username || user?.email}
          </span>
          <span style={{ fontSize: 10, color: '#64748b' }}>
            {user?.role || 'User'}
          </span>
        </div>
      </div>

      {/* DROPDOWN */}
      {openMenu && (
        <div style={{
          position: 'absolute',
          top: 52,
          right: 0,
          width: 200,
          background: '#0f1420',
          border: '1px solid #1e2a3a',
          borderRadius: 10,
          boxShadow: '0 10px 30px rgba(0,0,0,.4)',
          overflow: 'hidden',
          zIndex: 999,
        }}>
          {/* Profile */}
          <div
            onClick={() => { navigate('/settings'); setOpenMenu(false) }}
            style={menuItemStyle}
          >
            <User style={{ width: 14 }} />
            Profile
          </div>

          {/* Dashboard */}
          <div
            onClick={() => { navigate('/dashboard'); setOpenMenu(false) }}
            style={menuItemStyle}
          >
            <LayoutDashboard style={{ width: 14 }} />
            Dashboard
          </div>

          {/* Logout */}
          <div
            onClick={handleLogout}
            style={{ ...menuItemStyle, color: '#ff4455' }}
          >
            <LogOut style={{ width: 14 }} />
            Logout
          </div>
        </div>
      )}
    </>
  ) : (
    <>
      <button onClick={() => navigate('/login')}
        style={{
          background: 'transparent',
          border: '1px solid #263345',
          color: '#e2e8f0',
          padding: '8px 18px',
          borderRadius: 8,
          fontSize: 13,
          cursor: 'pointer',
        }}>
        Sign In
      </button>

      <button onClick={() => navigate('/login')}
        style={{
          background: '#00d4ff',
          color: '#0a0d14',
          border: 'none',
          padding: '8px 18px',
          borderRadius: 8,
          fontSize: 13,
          fontWeight: 700,
          cursor: 'pointer',
        }}>
        Start Free Trial
      </button>
    </>
  )}
</div>

      </nav>

      {/* ── HERO ──────────────────────────────────────────────── */}
      <section style={{
        minHeight: '100vh', display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        padding: '120px 40px 80px', textAlign: 'center',
        background: `radial-gradient(ellipse 80% 60% at 50% 0%, rgba(0,212,255,.06) 0%, transparent 70%)`,
        position: 'relative', overflow: 'hidden',
      }}>
        {/* Grid background */}
        <div style={{
          position: 'absolute', inset: 0, opacity: .04,
          backgroundImage: `linear-gradient(${V.accent} 1px, transparent 1px), linear-gradient(90deg, ${V.accent} 1px, transparent 1px)`,
          backgroundSize: '60px 60px',
        }} />

        {/* Scanning line */}
        <div style={{
          position: 'absolute', left: 0, right: 0, height: 2,
          background: `linear-gradient(90deg, transparent, ${V.accent}, transparent)`,
          animation: 'scan 4s linear infinite', opacity: .3,
        }} />

        {/* Badge */}
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 8,
          background: 'rgba(0,212,255,.08)', border: `1px solid rgba(0,212,255,.2)`,
          borderRadius: 20, padding: '6px 16px', marginBottom: 28,
        }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: V.green, animation: 'pulse2 2s infinite', display: 'inline-block' }} />
          <span style={{ color: V.accent, fontSize: 12, fontFamily: 'IBM Plex Mono, monospace', letterSpacing: 1 }}>
            REAL-TIME THREAT INTELLIGENCE
          </span>
        </div>

        <h1 style={{
          fontSize: 'clamp(36px, 6vw, 72px)', fontWeight: 700,
          letterSpacing: '-2px', lineHeight: 1.1, marginBottom: 20,
          maxWidth: 820,
          animation: 'glow 3s ease-in-out infinite',
          color: '#fff',
        }}>
          Shield Every Server.<br />
          <span style={{ color: V.accent }}>Stop Every Attack.</span>
        </h1>

        <p style={{
          fontSize: 18, color: V.muted, maxWidth: 560,
          lineHeight: 1.7, marginBottom: 40,
        }}>
          CyberArmour detects SQL injection, XSS, DDoS and 40+ attack types the moment they
          hit your infrastructure — with sub-50ms response time.
        </p>

        <div style={{ display: 'flex', gap: 14, marginBottom: 60, flexWrap: 'wrap', justifyContent: 'center' }}>
          <button onClick={() => navigate('/login')}
            style={{
              background: V.accent, color: '#0a0d14', border: 'none',
              padding: '14px 32px', borderRadius: 10, fontSize: 15, fontWeight: 700,
              cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8,
            }}>
            🚀 Start Free Trial — No Credit Card
          </button>
          <button
            style={{
              background: 'transparent', border: `1px solid ${V.border2}`, color: V.text,
              padding: '14px 32px', borderRadius: 10, fontSize: 15, cursor: 'pointer',
            }}>
            ▶ Watch Demo
          </button>
        </div>

        {/* Stats row */}
        <div style={{ display: 'flex', gap: 48, flexWrap: 'wrap', justifyContent: 'center' }}>
          {STATS.map(s => (
            <div key={s.label} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 28, fontWeight: 700, color: V.accent, fontFamily: 'IBM Plex Mono, monospace' }}>
                {s.value}
              </div>
              <div style={{ color: V.muted, fontSize: 12, marginTop: 4 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── FEATURES ──────────────────────────────────────────── */}
      <section id="features" style={{ padding: '100px 40px', maxWidth: 1200, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 64 }}>
          <p style={{ color: V.accent, fontFamily: 'IBM Plex Mono, monospace', fontSize: 11, letterSpacing: 3, marginBottom: 12 }}>CAPABILITIES</p>
          <h2 style={{ fontSize: 40, fontWeight: 700, letterSpacing: -1, color: '#fff' }}>
            Everything you need to stay secure
          </h2>
          <p style={{ color: V.muted, fontSize: 16, marginTop: 12, maxWidth: 500, margin: '12px auto 0' }}>
            Built for engineers who want deep security visibility without the enterprise complexity.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 20 }}>
          {FEATURES.map(f => (
            <div key={f.title} style={{
              ...card(),
              transition: 'border-color .2s, transform .2s',
              cursor: 'default',
            }}
              onMouseEnter={e => {
                const el = e.currentTarget as HTMLElement
                el.style.borderColor = f.color
                el.style.transform = 'translateY(-3px)'
              }}
              onMouseLeave={e => {
                const el = e.currentTarget as HTMLElement
                el.style.borderColor = V.border
                el.style.transform = 'none'
              }}
            >
              <div style={{
                width: 46, height: 46, borderRadius: 10,
                background: `${f.color}18`, border: `1px solid ${f.color}30`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 22, marginBottom: 16,
              }}>
                {f.icon}
              </div>
              <h3 style={{ fontSize: 16, fontWeight: 600, color: '#fff', marginBottom: 10 }}>{f.title}</h3>
              <p style={{ color: V.muted, fontSize: 14, lineHeight: 1.7 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── HOW IT WORKS ──────────────────────────────────────── */}
      <section id="how-it-works" style={{
        padding: '100px 40px',
        background: `linear-gradient(180deg, transparent, rgba(0,212,255,.03) 50%, transparent)`,
      }}>
        <div style={{ maxWidth: 1000, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 64 }}>
            <p style={{ color: V.accent, fontFamily: 'IBM Plex Mono, monospace', fontSize: 11, letterSpacing: 3, marginBottom: 12 }}>SETUP</p>
            <h2 style={{ fontSize: 40, fontWeight: 700, letterSpacing: -1, color: '#fff' }}>
              Up and running in 5 minutes
            </h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 20 }}>
            {STEPS.map((s, i) => (
              <div key={s.n} style={{
                background: V.bg2, border: `1px solid ${V.border}`,
                borderRadius: 14, padding: 24, position: 'relative',
              }}>
                {i < STEPS.length - 1 && (
                  <div style={{
                    position: 'absolute', right: -11, top: 32,
                    width: 22, height: 1, background: V.border2,
                    display: 'none', // hidden on mobile; shown via media query
                  }} />
                )}
                <div style={{
                  fontFamily: 'IBM Plex Mono, monospace', fontSize: 28, fontWeight: 600,
                  color: s.color, marginBottom: 14, opacity: .5,
                }}>{s.n}</div>
                <h3 style={{ fontSize: 15, fontWeight: 600, color: '#fff', marginBottom: 8 }}>{s.title}</h3>
                <p style={{ color: V.muted, fontSize: 13, lineHeight: 1.7 }}>{s.desc}</p>
              </div>
            ))}
          </div>

          {/* Install snippet */}
          <div style={{
            marginTop: 40, background: V.bg3, border: `1px solid ${V.border2}`,
            borderRadius: 12, padding: '16px 20px',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#ff5f57', display: 'inline-block' }} />
              <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#febc2e', display: 'inline-block' }} />
              <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#28c840', display: 'inline-block' }} />
              <span style={{ color: V.muted, fontSize: 11, fontFamily: 'IBM Plex Mono, monospace', marginLeft: 8 }}>bash</span>
            </div>
            <pre style={{ color: V.accent, fontFamily: 'IBM Plex Mono, monospace', fontSize: 13, lineHeight: 1.8, overflow: 'auto' }}>
{`$ curl -fsSL https://cyberarmour.io/install.sh | bash
✔ CyberArmour agent installed (v2.4.1)

$ cyberarmour configure --api-key ca_live_xxxxxxxxxxxx
✔ Connected to CyberArmour cloud
✔ Threat detection engines started
✔ Dashboard: https://app.cyberarmour.io/dashboard`}
            </pre>
          </div>
        </div>
      </section>

      {/* ── PRICING ───────────────────────────────────────────── */}
      <section id="pricing" style={{ padding: '100px 40px', maxWidth: 1100, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 52 }}>
          <p style={{ color: V.accent, fontFamily: 'IBM Plex Mono, monospace', fontSize: 11, letterSpacing: 3, marginBottom: 12 }}>PRICING</p>
          <h2 style={{ fontSize: 40, fontWeight: 700, letterSpacing: -1, color: '#fff', marginBottom: 16 }}>
            Simple, transparent pricing
          </h2>
          {/* Billing toggle */}
          <div style={{ display: 'inline-flex', background: V.bg3, border: `1px solid ${V.border}`, borderRadius: 10, padding: 4 }}>
            {(['monthly','annual'] as const).map(b => (
              <button key={b} onClick={() => setBilling(b)}
                style={{
                  padding: '7px 20px', borderRadius: 7, border: 'none', fontSize: 13,
                  cursor: 'pointer', fontWeight: 500, transition: 'all .15s',
                  background: billing === b ? V.accent : 'transparent',
                  color: billing === b ? '#0a0d14' : V.muted,
                }}>
                {b === 'annual' ? 'Annual (20% off)' : 'Monthly'}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20 }}>
          {PLANS.map(plan => (
            <div key={plan.name}
              style={{
                background: V.bg2,
                border: `${plan.popular ? 2 : 1}px solid ${plan.popular ? plan.color : V.border}`,
                borderRadius: 18, padding: 32, position: 'relative',
                transform: plan.popular ? 'scale(1.02)' : 'none',
                boxShadow: plan.popular ? `0 0 40px ${plan.color}20` : 'none',
              }}>
              {plan.popular && (
                <div style={{
                  position: 'absolute', top: -14, left: '50%', transform: 'translateX(-50%)',
                  background: plan.color, color: '#0a0d14', padding: '4px 16px',
                  borderRadius: 20, fontSize: 11, fontWeight: 700,
                }}>
                  MOST POPULAR
                </div>
              )}

              <h3 style={{ fontSize: 20, fontWeight: 700, color: '#fff', marginBottom: 6 }}>{plan.name}</h3>
              <p style={{ color: V.muted, fontSize: 13, marginBottom: 20 }}>
                {plan.nodes === -1 ? 'Unlimited servers' : `Up to ${plan.nodes} servers`}
              </p>

              <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginBottom: 28 }}>
                <span style={{ fontSize: 42, fontWeight: 700, color: plan.color, fontFamily: 'IBM Plex Mono, monospace' }}>
                  ${price(plan.price)}
                </span>
                <span style={{ color: V.muted, fontSize: 14 }}>/mo</span>
                {billing === 'annual' && (
                  <span style={{ color: V.green, fontSize: 11, fontFamily: 'IBM Plex Mono, monospace', marginLeft: 6 }}>
                    -20%
                  </span>
                )}
              </div>

              <button onClick={() => navigate('/login')}
                style={{
                  width: '100%', padding: '12px', borderRadius: 9, fontSize: 14, fontWeight: 700,
                  cursor: 'pointer', marginBottom: 28, border: 'none',
                  background: plan.popular ? plan.color : 'transparent',
                  color: plan.popular ? '#0a0d14' : plan.color,
                  border: `1px solid ${plan.color}${plan.popular ? '' : '60'}`,
                  transition: 'all .15s',
                }}>
                {plan.name === 'Enterprise' ? 'Contact Sales' : 'Get Started'}
              </button>

              <div style={{ borderTop: `1px solid ${V.border}`, paddingTop: 24 }}>
                {plan.features.map(f => (
                  <div key={f} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 10 }}>
                    <span style={{ color: plan.color, fontSize: 14, flexShrink: 0, marginTop: 1 }}>✓</span>
                    <span style={{ color: V.muted, fontSize: 13, lineHeight: 1.5 }}>{f}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── TESTIMONIALS ──────────────────────────────────────── */}
      <section style={{ padding: '80px 40px', maxWidth: 1100, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 52 }}>
          <p style={{ color: V.accent, fontFamily: 'IBM Plex Mono, monospace', fontSize: 11, letterSpacing: 3, marginBottom: 12 }}>TESTIMONIALS</p>
          <h2 style={{ fontSize: 36, fontWeight: 700, letterSpacing: -1, color: '#fff' }}>
            Trusted by security-conscious teams
          </h2>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }}>
          {TESTIMONIALS.map(t => (
            <div key={t.name} style={{ ...card(), display: 'flex', flexDirection: 'column', gap: 16 }}>
              <p style={{ color: V.text, fontSize: 14, lineHeight: 1.8, fontStyle: 'italic' }}>"{t.text}"</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 'auto' }}>
                <div style={{
                  width: 40, height: 40, borderRadius: '50%',
                  background: `${t.color}20`, border: `1px solid ${t.color}40`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: t.color, fontWeight: 700, fontSize: 13,
                }}>{t.avatar}</div>
                <div>
                  <p style={{ color: '#fff', fontSize: 13, fontWeight: 600 }}>{t.name}</p>
                  <p style={{ color: V.muted, fontSize: 11 }}>{t.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── CTA BANNER ────────────────────────────────────────── */}
      <section style={{
        margin: '0 40px 80px', borderRadius: 20,
        background: `linear-gradient(135deg, rgba(0,212,255,.08) 0%, rgba(168,85,247,.08) 100%)`,
        border: `1px solid rgba(0,212,255,.2)`,
        padding: '60px 40px', textAlign: 'center',
      }}>
        <h2 style={{ fontSize: 36, fontWeight: 700, color: '#fff', marginBottom: 14 }}>
          Start protecting your infrastructure today
        </h2>
        <p style={{ color: V.muted, fontSize: 16, marginBottom: 32, maxWidth: 480, margin: '0 auto 32px' }}>
          14-day free trial. No credit card required. Cancel anytime.
        </p>
        <button onClick={() => navigate('/login')}
          style={{
            background: V.accent, color: '#0a0d14', border: 'none',
            padding: '14px 36px', borderRadius: 10, fontSize: 16, fontWeight: 700, cursor: 'pointer',
          }}>
          Get Started Free →
        </button>
      </section>

      {/* ── FOOTER ────────────────────────────────────────────── */}
      <footer style={{
        borderTop: `1px solid ${V.border}`, padding: '40px',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        flexWrap: 'wrap', gap: 16,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 28, height: 28, background: 'linear-gradient(135deg,#00d4ff,#a855f7)',
            borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <svg width="14" height="14" viewBox="0 0 20 20" fill="none">
              <path d="M10 2L18 6V10C18 14.4 14.5 18.6 10 19C5.5 18.6 2 14.4 2 10V6L10 2Z"
                stroke="#fff" strokeWidth="1.5" strokeLinejoin="round"/>
            </svg>
          </div>
          <span style={{ color: '#fff', fontWeight: 700 }}>CyberArmour</span>
          <span style={{ color: V.muted, fontSize: 12 }}>© 2026. All rights reserved.</span>
        </div>
        <div style={{ display: 'flex', gap: 24 }}>
          {['Privacy','Terms','Security','Docs','Status'].map(l => (
            <a key={l} href="#" style={{ color: V.muted, fontSize: 12, textDecoration: 'none' }}>{l}</a>
          ))}
        </div>
      </footer>

    </div>
  )
}