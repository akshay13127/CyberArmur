import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { User, Bell, Shield, Key, Save } from 'lucide-react'
import { authApi } from '../services/api'
import { useAuthStore } from '../store/authStore'
import toast from 'react-hot-toast'

const SEVERITIES = ['info', 'low', 'medium', 'high', 'critical']

export default function SettingsPage() {
  const { user, setUser } = useAuthStore()
  const qc = useQueryClient()
  const [tab, setTab] = useState<'profile' | 'notifications' | 'security'>('profile')

  const [profile, setProfile] = useState({
    first_name: user?.first_name || '',
    last_name:  user?.last_name  || '',
    organization: (user as any)?.organization || '',
    phone: (user as any)?.phone || '',
  })

  const [notifSettings, setNotifSettings] = useState({
    receive_email_alerts: user?.receive_email_alerts ?? true,
    alert_severity_threshold: user?.alert_severity_threshold || 'high',
  })

  const [passwords, setPasswords] = useState({
    old_password: '', new_password: '', new_password2: '',
  })

  const updateProfile = useMutation({
    mutationFn: () => authApi.updateProfile(profile),
    onSuccess: (res) => {
      setUser(res.data)
      toast.success('Profile updated')
    },
    onError: () => toast.error('Failed to update profile'),
  })

  const updateNotif = useMutation({
    mutationFn: () => authApi.updateProfile(notifSettings),
    onSuccess: (res) => {
      setUser(res.data)
      toast.success('Notification settings saved')
    },
  })

  const changePassword = useMutation({
    mutationFn: () => authApi.changePassword(passwords),
    onSuccess: () => {
      toast.success('Password changed')
      setPasswords({ old_password: '', new_password: '', new_password2: '' })
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.old_password || 'Failed to change password')
    },
  })

  const TABS = [
    { key: 'profile',       icon: User,   label: 'Profile' },
    { key: 'notifications', icon: Bell,   label: 'Notifications' },
    { key: 'security',      icon: Shield, label: 'Security' },
  ] as const

  return (
    <div className="max-w-2xl animate-fade-in">
      {/* Tab row */}
      <div className="flex gap-1 bg-bg2 p-1 rounded-lg w-fit border border-border mb-6">
        {TABS.map(({ key, icon: Icon, label }) => (
          <button key={key} onClick={() => setTab(key)}
            className={`flex items-center gap-2 px-4 py-1.5 rounded-md text-xs font-medium transition-all ${
              tab === key ? 'bg-accent/20 text-accent border border-accent/30' : 'text-muted hover:text-slate-300'
            }`}>
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Profile */}
      {tab === 'profile' && (
        <div className="card space-y-5">
          <h2 className="text-sm font-semibold text-white">Profile Settings</h2>

          {/* Avatar placeholder */}
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-accent/20 border-2 border-accent/30 flex items-center justify-center text-2xl font-bold text-accent">
              {user?.email?.[0]?.toUpperCase()}
            </div>
            <div>
              <p className="text-sm font-medium text-slate-200">{user?.email}</p>
              <p className="text-xs text-muted capitalize">{user?.role} · {(user as any)?.organization || 'No organization'}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { key: 'first_name',    label: 'First Name' },
              { key: 'last_name',     label: 'Last Name' },
              { key: 'organization',  label: 'Organization' },
              { key: 'phone',         label: 'Phone' },
            ].map(({ key, label }) => (
              <div key={key}>
                <label className="text-[10px] text-muted uppercase tracking-wide mb-1 block">{label}</label>
                <input
                  className="input text-xs py-2"
                  value={(profile as any)[key]}
                  onChange={e => setProfile(p => ({ ...p, [key]: e.target.value }))}
                />
              </div>
            ))}
          </div>

          <button
            onClick={() => updateProfile.mutate()}
            disabled={updateProfile.isPending}
            className="btn-primary flex items-center gap-2"
          >
            <Save className="w-3.5 h-3.5" />
            {updateProfile.isPending ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      )}

      {/* Notifications */}
      {tab === 'notifications' && (
        <div className="card space-y-5">
          <h2 className="text-sm font-semibold text-white">Notification Settings</h2>

          <div className="flex items-center justify-between p-3 rounded-lg bg-bg3 border border-border">
            <div>
              <p className="text-sm text-slate-200">Email Alerts</p>
              <p className="text-xs text-muted mt-0.5">Receive email notifications for detected threats</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox"
                checked={notifSettings.receive_email_alerts}
                onChange={e => setNotifSettings(s => ({ ...s, receive_email_alerts: e.target.checked }))}
                className="sr-only peer"
              />
              <div className="w-10 h-5 bg-bg4 peer-focus:ring-2 peer-focus:ring-accent/30 rounded-full peer
                peer-checked:after:translate-x-5 after:content-[''] after:absolute after:top-0.5 after:left-0.5
                after:bg-slate-400 peer-checked:after:bg-accent after:rounded-full after:h-4 after:w-4
                after:transition-all peer-checked:bg-accent/20 border border-border2" />
            </label>
          </div>

          <div>
            <label className="text-[10px] text-muted uppercase tracking-wide mb-2 block">
              Minimum Alert Severity
            </label>
            <p className="text-xs text-muted mb-3">
              Only receive alerts at or above this severity level.
            </p>
            <div className="flex gap-2 flex-wrap">
              {SEVERITIES.map(s => (
                <button key={s}
                  onClick={() => setNotifSettings(n => ({ ...n, alert_severity_threshold: s }))}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all capitalize ${
                    notifSettings.alert_severity_threshold === s
                      ? `badge-${s} border-current`
                      : 'bg-bg3 text-muted border-border hover:border-border2'
                  }`}>
                  {s}
                </button>
              ))}
            </div>
          </div>

          <button onClick={() => updateNotif.mutate()} disabled={updateNotif.isPending}
            className="btn-primary flex items-center gap-2">
            <Save className="w-3.5 h-3.5" />
            {updateNotif.isPending ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      )}

      {/* Security */}
      {tab === 'security' && (
        <div className="card space-y-5">
          <h2 className="text-sm font-semibold text-white">Security Settings</h2>

          <div>
            <h3 className="text-xs font-semibold text-slate-300 mb-3 flex items-center gap-2">
              <Key className="w-3.5 h-3.5 text-accent" />
              Change Password
            </h3>
            <div className="space-y-3">
              {[
                { key: 'old_password',  label: 'Current Password',  type: 'password' },
                { key: 'new_password',  label: 'New Password',      type: 'password' },
                { key: 'new_password2', label: 'Confirm New Password', type: 'password' },
              ].map(({ key, label, type }) => (
                <div key={key}>
                  <label className="text-[10px] text-muted uppercase tracking-wide mb-1 block">{label}</label>
                  <input type={type} className="input text-xs py-2"
                    value={(passwords as any)[key]}
                    onChange={e => setPasswords(p => ({ ...p, [key]: e.target.value }))}
                  />
                </div>
              ))}
            </div>
            <button
              onClick={() => changePassword.mutate()}
              disabled={!passwords.old_password || !passwords.new_password || changePassword.isPending}
              className="btn-primary mt-4 flex items-center gap-2 disabled:opacity-50"
            >
              <Shield className="w-3.5 h-3.5" />
              {changePassword.isPending ? 'Updating...' : 'Update Password'}
            </button>
          </div>

          {/* API info */}
          <div className="p-3 rounded-lg bg-bg3 border border-border">
            <p className="text-xs font-semibold text-slate-300 mb-1">API Documentation</p>
            <p className="text-xs text-muted mb-2">Explore the CyberArmor REST API</p>
            <a href="/api/docs/" target="_blank"
              className="text-xs text-accent hover:underline font-mono">
              /api/docs/ (Swagger UI) →
            </a>
          </div>
        </div>
      )}
    </div>
  )
}
