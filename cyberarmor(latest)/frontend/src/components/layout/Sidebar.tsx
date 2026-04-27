import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, AlertTriangle, Server,
  Bell, FileText, Settings, LogOut, Activity
} from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import { authApi } from '../../services/api'
import { useWebSocket } from '../../hooks/useWebSocket'
import logo from '../../images/logo2.png'

const NAV_SECTIONS = [
  {
    label: 'Monitor',
    items: [
      { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
      { to: '/threats',   icon: AlertTriangle,   label: 'Threat Feed',     badge: '12' },
      { to: '/nodes',     icon: Server,          label: 'Server Nodes',    badge: '1'  },
    ],
  },
  {
    label: 'Reports',
    items: [
      { to: '/alerts',   icon: Bell,     label: 'Alert History' },
      { to: '/logs',     icon: FileText, label: 'Log Viewer'    },
      { to: '/settings', icon: Settings, label: 'Settings'      },
    ],
  },
]

export default function Sidebar() {
  const { user, refreshToken, logout } = useAuthStore()
  const navigate = useNavigate()
  const { connected } = useWebSocket('/ws/threats/', {})

  const handleLogout = async () => {
    try { await authApi.logout(refreshToken!) } catch {}
    logout()
    navigate('/')
  }

  return (
    <aside style={{
      position: 'fixed', left: 0, top: 0, width: 220, height: '100vh',
      background: '#0f1420', borderRight: '1px solid #1e2a3a',
      display: 'flex', flexDirection: 'column', zIndex: 100, overflow: 'hidden',
    }}>
      {/* Logo */}
      <div style={{ padding: '22px 20px 18px', borderBottom: '1px solid #1e2a3a' }}>
        <div style={{
          width: 36, height: 36,
          background: 'linear-gradient(135deg,#00d4ff,#a855f7)',
          borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 10,
        }}>
         <img
        src={logo}
        alt="CyberArmour Logo"
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          borderRadius: 14
        }}
      />
        </div>
        <div style={{ fontSize: 16, fontWeight: 700, color: '#fff', letterSpacing: -.3 }}>CyberArmour</div>
        <div style={{ fontSize: 10, fontFamily: 'IBM Plex Mono,monospace', color: '#00d4ff', letterSpacing: 2, marginTop: 2 }}>
          v2.4.1 · ACTIVE
        </div>
        {/* WS status */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 8 }}>
          <span style={{ width: 5, height: 5, borderRadius: '50%', background: connected ? '#00ff88' : '#ff4455', display: 'inline-block' }} />
          <span style={{ fontSize: 9, fontFamily: 'IBM Plex Mono,monospace', color: '#64748b', letterSpacing: 1 }}>
            {connected ? 'LIVE' : 'CONNECTING'}
          </span>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '10px 0', overflowY: 'auto' }}>
        {NAV_SECTIONS.map(sec => (
          <div key={sec.label}>
            <div style={{ padding: '8px 20px 3px', fontSize: 10, fontFamily: 'IBM Plex Mono,monospace', color: '#64748b', letterSpacing: 2, textTransform: 'uppercase' }}>
              {sec.label}
            </div>
            {sec.items.map(({ to, icon: Icon, label, badge }) => (
              <NavLink key={to} to={to}
                style={({ isActive }) => ({
                  display: 'flex', alignItems: 'center', gap: 10, padding: '9px 20px',
                  fontSize: 13, textDecoration: 'none', transition: 'all .15s',
                  color: isActive ? '#00d4ff' : '#64748b',
                  background: isActive ? 'rgba(0,212,255,.08)' : 'transparent',
                  borderLeft: isActive ? '2px solid #00d4ff' : '2px solid transparent',
                  position: 'relative',
                })}>
                <Icon style={{ width: 15, height: 15, flexShrink: 0 }} />
                <span style={{ flex: 1 }}>{label}</span>
                {badge && (
                  <span style={{
                    padding: '2px 7px', borderRadius: 20, fontSize: 10,
                    fontFamily: 'IBM Plex Mono,monospace',
                    background: 'rgba(255,68,85,.15)', color: '#ff4455',
                    border: '1px solid rgba(255,68,85,.25)',
                  }}>{badge}</span>
                )}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      {/* User + logout */}
      <div style={{ borderTop: '1px solid #1e2a3a', padding: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <div style={{
            width: 32, height: 32, borderRadius: '50%',
            background: 'rgba(0,212,255,.15)', border: '1px solid rgba(0,212,255,.3)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 12, fontWeight: 700, color: '#00d4ff', flexShrink: 0,
          }}>
            {user?.email?.[0]?.toUpperCase() ?? 'U'}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#e2e8f0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user?.first_name || user?.username || user?.email}
            </div>
            <div style={{ fontSize: 10, color: '#64748b', textTransform: 'capitalize' }}>{user?.role}</div>
          </div>
        </div>
        <button onClick={handleLogout}
          style={{
            width: '100%', display: 'flex', alignItems: 'center', gap: 8,
            padding: '7px 10px', borderRadius: 7, fontSize: 12,
            background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer',
            transition: 'all .15s',
          }}
          onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.color = '#ff4455'; (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,68,85,.08)' }}
          onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = '#64748b'; (e.currentTarget as HTMLButtonElement).style.background = 'transparent' }}>
          <LogOut style={{ width: 13, height: 13 }} />
          Sign out
        </button>
      </div>
    </aside>
  )
}