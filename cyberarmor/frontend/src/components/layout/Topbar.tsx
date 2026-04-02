import { useLocation } from 'react-router-dom'
import { Bell, Search, RefreshCw } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

const PAGE_TITLES: Record<string, string> = {
  '/dashboard': 'Security Dashboard',
  '/threats':   'Threat Events',
  '/nodes':     'Monitored Nodes',
  '/alerts':    'Alert Center',
  '/logs':      'Log Viewer',
  '/settings':  'Settings',
}

export default function Topbar() {
  const { pathname } = useLocation()
  const queryClient = useQueryClient()
  const [refreshing, setRefreshing] = useState(false)

  const handleRefresh = async () => {
    setRefreshing(true)
    await queryClient.invalidateQueries()
    setTimeout(() => setRefreshing(false), 800)
  }

  const title = PAGE_TITLES[pathname] || 'CyberArmor'
  const now = new Date()
  const ts = now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
    + ' · ' + now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })

  return (
    <header className="h-14 bg-bg2 border-b border-border flex items-center px-6 gap-4 flex-shrink-0">
      <div className="flex-1">
        <h1 className="text-base font-bold text-white">{title}</h1>
        <p className="text-[10px] text-muted font-mono">{ts}</p>
      </div>

      {/* Search */}
      <div className="relative hidden md:block">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted" />
        <input
          placeholder="Search threats, IPs..."
          className="input pl-9 py-1.5 w-56 text-xs"
        />
      </div>

      {/* Refresh */}
      <button onClick={handleRefresh}
        className="p-2 rounded-lg hover:bg-bg4 text-muted hover:text-slate-300 transition-all">
        <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
      </button>

      {/* Alerts bell */}
      <button className="relative p-2 rounded-lg hover:bg-bg4 text-muted hover:text-slate-300 transition-all">
        <Bell className="w-4 h-4" />
        <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-red-500 rounded-full" />
      </button>
    </header>
  )
}
