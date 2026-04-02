import { NavLink, useNavigate } from 'react-router-dom'
import {
  Shield, LayoutDashboard, AlertTriangle, Server,
  Bell, FileText, Settings, LogOut, Activity, Wifi
} from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import { authApi } from '../../services/api'
import { useWebSocket } from '../../hooks/useWebSocket'
import { clsx } from 'clsx'

const NAV = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/threats',   icon: AlertTriangle,   label: 'Threats' },
  { to: '/nodes',     icon: Server,          label: 'Nodes' },
  { to: '/alerts',    icon: Bell,            label: 'Alerts' },
  { to: '/logs',      icon: FileText,        label: 'Log Viewer' },
  { to: '/settings',  icon: Settings,        label: 'Settings' },
]

export default function Sidebar() {
  const { user, refreshToken, logout } = useAuthStore()
  const navigate = useNavigate()
  const { connected } = useWebSocket('/ws/dashboard/', {})

  const handleLogout = async () => {
    try { await authApi.logout(refreshToken!) } catch {}
    logout()
    navigate('/login')
  }

  return (
    <aside className="fixed left-0 top-0 w-[220px] h-screen bg-bg2 border-r border-border flex flex-col z-50">
      {/* Logo */}
      <div className="px-5 py-6 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-accent/10 border border-accent/30 flex items-center justify-center">
            <Shield className="w-4 h-4 text-accent" />
          </div>
          <div>
            <div className="font-bold text-sm tracking-wide text-white">CyberArmor</div>
            <div className="text-[10px] text-muted font-mono">v1.0.0</div>
          </div>
        </div>
        {/* WS Status */}
        <div className="flex items-center gap-1.5 mt-3">
          <span className={clsx('w-1.5 h-1.5 rounded-full', connected ? 'dot-online' : 'bg-red-500')} />
          <span className="text-[10px] font-mono text-muted">
            {connected ? 'LIVE' : 'CONNECTING...'}
          </span>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {NAV.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to} to={to}
            className={({ isActive }) => clsx(
              'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all group',
              isActive
                ? 'bg-accent/10 text-accent border border-accent/20'
                : 'text-muted hover:text-slate-200 hover:bg-bg4'
            )}
          >
            {({ isActive }) => (
              <>
                <Icon className={clsx('w-4 h-4 flex-shrink-0', isActive ? 'text-accent' : 'group-hover:text-slate-300')} />
                <span className="font-medium">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* User */}
      <div className="border-t border-border p-4">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-accent/20 border border-accent/30 flex items-center justify-center text-xs font-bold text-accent">
            {user?.email?.[0]?.toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-semibold text-slate-200 truncate">
              {user?.first_name || user?.username}
            </div>
            <div className="text-[10px] text-muted truncate capitalize">{user?.role}</div>
          </div>
        </div>
        <button onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-muted hover:text-red-400 hover:bg-red-500/10 transition-all">
          <LogOut className="w-3.5 h-3.5" />
          Sign out
        </button>
      </div>
    </aside>
  )
}
