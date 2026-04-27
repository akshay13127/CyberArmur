import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Component, Suspense, lazy } from 'react'
import { useAuthStore } from './store/authStore'
import Layout from './components/layout/Layout'
import LoginPage from './pages/LoginPage'

// ── Global Error Boundary ─────────────────────────────────────────
class GlobalErrorBoundary extends Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  state = { error: null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children

    return (
      <div style={{
        minHeight: '100vh',
        background: '#0a0d14',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
      }}>
        <div style={{
          background: '#0f1420',
          border: '1px solid rgba(255,68,85,.3)',
          borderRadius: 12,
          padding: 28,
          maxWidth: 640,
          width: '100%',
        }}>
          <h1 style={{ color: '#ff4455', fontSize: 16, fontWeight: 700, marginBottom: 8 }}>
            ⚠ Page crashed
          </h1>
          <p style={{ color: '#94a3b8', fontSize: 13, marginBottom: 16 }}>
            {error.message}
          </p>
          <pre style={{
            background: '#0a0d14',
            borderRadius: 8,
            padding: 12,
            color: '#64748b',
            fontSize: 11,
            fontFamily: 'monospace',
            overflowX: 'auto',
            whiteSpace: 'pre-wrap',
            marginBottom: 16,
          }}>
            {error.stack?.slice(0, 800)}
          </pre>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={() => this.setState({ error: null })}
              style={{
                background: '#00d4ff',
                color: '#0a0d14',
                border: 'none',
                borderRadius: 8,
                padding: '8px 16px',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Try Again
            </button>
            <button
              onClick={() => { window.location.href = '/debug' }}
              style={{
                background: 'transparent',
                border: '1px solid #1e2a3a',
                color: '#94a3b8',
                borderRadius: 8,
                padding: '8px 16px',
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              Open Diagnostics
            </button>
          </div>
        </div>
      </div>
    )
  }
}

// ── Loading fallback ──────────────────────────────────────────────
function PageLoader() {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: '60vh',
    }}>
      <div style={{
        width: 36,
        height: 36,
        borderRadius: '50%',
        border: '2px solid rgba(0,212,255,.3)',
        borderTopColor: '#00d4ff',
        animation: 'spin .8s linear infinite',
      }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}

// ── Per-page error boundary ───────────────────────────────────────
class PageErrorBoundary extends Component<
  { pageName: string; children: React.ReactNode },
  { error: Error | null }
> {
  state = { error: null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children

    return (
      <div style={{ padding: 24 }}>
        <div style={{
          background: '#0f1420',
          border: '1px solid rgba(255,68,85,.3)',
          borderRadius: 12,
          padding: 20,
        }}>
          <p style={{ color: '#ff4455', fontSize: 14, fontWeight: 600, marginBottom: 6 }}>
            {this.props.pageName} crashed
          </p>
          <p style={{ color: '#94a3b8', fontSize: 13, marginBottom: 10 }}>
            {error.message}
          </p>
          <pre style={{
            color: '#64748b',
            fontSize: 11,
            fontFamily: 'monospace',
            whiteSpace: 'pre-wrap',
            marginBottom: 12,
          }}>
            {error.stack?.slice(0, 600)}
          </pre>
          <button
            onClick={() => this.setState({ error: null })}
            style={{
              background: '#00d4ff',
              color: '#0a0d14',
              border: 'none',
              borderRadius: 8,
              padding: '6px 14px',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Retry
          </button>
        </div>
      </div>
    )
  }
}

// ── Lazy-loaded pages ─────────────────────────────────────────────
const HomePage      = lazy(() => import('./pages/HomePage'))
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const ThreatsPage   = lazy(() => import('./pages/ThreatsPage'))
const NodesPage     = lazy(() => import('./pages/NodesPage'))
const AlertsPage    = lazy(() => import('./pages/AlertsPage'))
const LogsPage      = lazy(() => import('./pages/LogsPage'))
const SettingsPage  = lazy(() => import('./pages/SettingsPage'))
const DiagnosticPage = lazy(() => import('./pages/DiagnosticPage'))

// ── Auth guard ────────────────────────────────────────────────────
function RequireAuth({ children }: { children: React.ReactNode }) {
  const token = useAuthStore((s) => s.token)
  if (!token) return <Navigate to="/login" replace />
  return <>{children}</>
}

function SafePage({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <PageErrorBoundary pageName={name}>
      <Suspense fallback={<PageLoader />}>
        {children}
      </Suspense>
    </PageErrorBoundary>
  )
}

// ── App ───────────────────────────────────────────────────────────
export default function App() {
  return (
    <GlobalErrorBoundary>
      <BrowserRouter>
        <Routes>
        {/* ── Public routes (no auth needed) ── */}
        <Route path="/home" element={<SafePage name="HomePage"><HomePage /></SafePage>} />
        <Route path="/login" element={<SafePage name="LoginPage"><LoginPage /></SafePage>} />
        <Route path="/debug" element={<SafePage name="DiagnosticPage"><DiagnosticPage /></SafePage>} />

          {/* Debug route — always accessible */}
          <Route path="/debug" element={
            <SafePage name="DiagnosticPage">
              <DiagnosticPage />
            </SafePage>
          } />
          
          <Route path="/" element={
            <RequireAuth>
              <Layout />
            </RequireAuth>
          }>
            <Route index element={<Navigate to="/dashboard" replace />} />

            <Route path="dashboard" element={
              <SafePage name="DashboardPage"><DashboardPage /></SafePage>
            } />
            <Route path="threats" element={
              <SafePage name="ThreatsPage"><ThreatsPage /></SafePage>
            } />
            <Route path="nodes" element={
              <SafePage name="NodesPage"><NodesPage /></SafePage>
            } />
            <Route path="alerts" element={
              <SafePage name="AlertsPage"><AlertsPage /></SafePage>
            } />
            <Route path="logs" element={
              <SafePage name="LogsPage"><LogsPage /></SafePage>
            } />
            <Route path="settings" element={
              <SafePage name="SettingsPage"><SettingsPage /></SafePage>
            } />
          </Route>

          <Route path="/dashboard" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/home" replace />} />
        </Routes>
      </BrowserRouter>
    </GlobalErrorBoundary>
  )
}