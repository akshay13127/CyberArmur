/**
 * DiagnosticPage.tsx
 * Add this as a route: <Route path="/debug" element={<DiagnosticPage />} />
 * Visit http://localhost/debug to see raw API responses and any errors
 */

import { useState, useEffect, Component } from 'react'
import { api, toArray } from '../services/api'

// ── Error Boundary ────────────────────────────────────────────────
class ErrorBoundary extends Component<
  { name: string; children: React.ReactNode },
  { error: string | null }
> {
  state = { error: null }
  componentDidCatch(err: Error) {
    this.setState({ error: err.message + '\n' + err.stack })
  }
  render() {
    if (this.state.error) {
      return (
        <div style={{ background: 'rgba(255,68,85,.1)', border: '1px solid #ff4455', borderRadius: 8, padding: 12, marginBottom: 8 }}>
          <p style={{ color: '#ff4455', fontSize: 12, fontWeight: 600 }}>💥 {this.props.name} crashed:</p>
          <pre style={{ color: '#fca5a5', fontSize: 11, fontFamily: 'monospace', whiteSpace: 'pre-wrap', marginTop: 4 }}>{this.state.error}</pre>
        </div>
      )
    }
    return this.props.children
  }
}

// ── API tester ────────────────────────────────────────────────────
interface Result {
  url: string
  status: number | string
  dataType: string
  isArray: boolean
  length: number | null
  firstItem: unknown
  rawSnippet: string
  error: string | null
}

const ENDPOINTS = [
  '/nodes/',
  '/alerts/',
  '/alerts/rules/',
  '/threats/?page_size=5',
  '/logs/query/?limit=5',
  '/dashboard/summary/',
  '/dashboard/nodes/',
]

export default function DiagnosticPage() {
  const [results, setResults] = useState<Result[]>([])
  const [running, setRunning] = useState(false)

  async function runChecks() {
    setRunning(true)
    const out: Result[] = []

    for (const url of ENDPOINTS) {
      try {
        const r = await api.get(url)
        const raw = r.data
        const isArr = Array.isArray(raw)
        const normalized = toArray(raw)
        out.push({
          url,
          status: r.status,
          dataType: Array.isArray(raw) ? 'array' : typeof raw === 'object' && raw !== null ? `object{${Object.keys(raw as object).join(',')}}` : typeof raw,
          isArray: isArr,
          length: normalized.length,
          firstItem: normalized[0] ?? null,
          rawSnippet: JSON.stringify(raw).slice(0, 200),
          error: null,
        })
      } catch (e: unknown) {
        const err = e as { response?: { status: number; data: unknown }; message?: string }
        out.push({
          url,
          status: err.response?.status ?? 'ERR',
          dataType: '—',
          isArray: false,
          length: null,
          firstItem: null,
          rawSnippet: JSON.stringify(err.response?.data ?? err.message ?? '').slice(0, 200),
          error: err.message ?? 'Unknown error',
        })
      }
    }

    setResults(out)
    setRunning(false)
  }

  useEffect(() => { runChecks() }, [])

  const box: React.CSSProperties = {
    background: '#0f1420', border: '1px solid #1e2a3a', borderRadius: 10,
    padding: 14, marginBottom: 12,
  }

  return (
    <div style={{ padding: 24, maxWidth: 900, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <h1 style={{ color: '#00d4ff', fontSize: 18, fontWeight: 700 }}>API Diagnostic</h1>
        <button onClick={runChecks} disabled={running}
          style={{ background: '#00d4ff', color: '#0a0d14', border: 'none', borderRadius: 8, padding: '7px 16px', fontSize: 12, fontWeight: 600, cursor: 'pointer', opacity: running ? 0.6 : 1 }}>
          {running ? 'Checking…' : 'Re-run Checks'}
        </button>
      </div>

      {results.length === 0 && (
        <p style={{ color: '#64748b', fontSize: 13 }}>Running checks…</p>
      )}

      {results.map((r) => (
        <div key={r.url} style={{ ...box, borderColor: r.error ? '#ff4455' : r.status === 200 ? '#1e2a3a' : '#ffaa00' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <span style={{ fontFamily: 'monospace', fontSize: 13, color: '#e2e8f0', fontWeight: 600 }}>{r.url}</span>
            <span style={{
              padding: '1px 8px', borderRadius: 20, fontSize: 11, fontFamily: 'monospace', fontWeight: 600,
              background: r.status === 200 ? 'rgba(0,255,136,.1)' : 'rgba(255,68,85,.15)',
              color: r.status === 200 ? '#00ff88' : '#ff4455',
            }}>{r.status}</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 8, marginBottom: 8 }}>
            {[
              ['Response type', r.dataType],
              ['Is array?', r.isArray ? '✅ yes' : '❌ no — needs toArray()'],
              ['Items after toArray()', r.length !== null ? String(r.length) : '—'],
              ['Error', r.error || 'none'],
            ].map(([k, v]) => (
              <div key={k} style={{ background: '#141926', borderRadius: 6, padding: '6px 10px' }}>
                <p style={{ color: '#64748b', fontSize: 9, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 2 }}>{k}</p>
                <p style={{ color: r.error && k === 'Error' ? '#ff4455' : '#e2e8f0', fontSize: 12, fontFamily: 'monospace' }}>{v}</p>
              </div>
            ))}
          </div>

          <div>
            <p style={{ color: '#64748b', fontSize: 9, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 3 }}>Raw response (first 200 chars)</p>
            <pre style={{ color: '#94a3b8', fontSize: 10, fontFamily: 'monospace', background: '#0a0d14', borderRadius: 6, padding: '6px 10px', overflowX: 'auto', whiteSpace: 'pre-wrap' }}>
              {r.rawSnippet}
            </pre>
          </div>

          {r.firstItem && (
            <div style={{ marginTop: 6 }}>
              <p style={{ color: '#64748b', fontSize: 9, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 3 }}>First item keys</p>
              <p style={{ color: '#00d4ff', fontSize: 11, fontFamily: 'monospace' }}>
                {Object.keys(r.firstItem as object).join(', ')}
              </p>
            </div>
          )}
        </div>
      ))}

      {/* Render test for each page */}
      <h2 style={{ color: '#e2e8f0', fontSize: 15, fontWeight: 600, marginBottom: 12, marginTop: 24 }}>
        Render Error Check
      </h2>
      <p style={{ color: '#64748b', fontSize: 12, marginBottom: 12 }}>
        Each page component is rendered here inside an error boundary. If a page shows a crash message, that's the render bug.
      </p>

      <ErrorBoundary name="NodesPage">
        <RenderTest name="NodesPage" importFn={() => import('./NodesPage')} />
      </ErrorBoundary>
      <ErrorBoundary name="AlertsPage">
        <RenderTest name="AlertsPage" importFn={() => import('./AlertsPage')} />
      </ErrorBoundary>
      <ErrorBoundary name="LogsPage">
        <RenderTest name="LogsPage" importFn={() => import('./LogsPage')} />
      </ErrorBoundary>
      <ErrorBoundary name="ThreatsPage">
        <RenderTest name="ThreatsPage" importFn={() => import('./ThreatsPage')} />
      </ErrorBoundary>
    </div>
  )
}

// Lazily render each page in an iframe-like container
function RenderTest({ name, importFn }: { name: string; importFn: () => Promise<{ default: React.ComponentType }> }) {
  const [Comp, setComp] = useState<React.ComponentType | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [show, setShow] = useState(false)

  async function load() {
    try {
      const m = await importFn()
      setComp(() => m.default)
      setLoaded(true)
      setShow(true)
    } catch (e) {
      console.error(name, e)
    }
  }

  return (
    <div style={{ background: '#0f1420', border: '1px solid #1e2a3a', borderRadius: 10, padding: 14, marginBottom: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ color: '#e2e8f0', fontSize: 13, fontWeight: 600, fontFamily: 'monospace' }}>{name}</span>
        <button onClick={load}
          style={{ background: 'transparent', border: '1px solid #1e2a3a', color: '#94a3b8', borderRadius: 6, padding: '4px 10px', fontSize: 11, cursor: 'pointer' }}>
          Test Render
        </button>
      </div>
      {show && Comp && (
        <div style={{ marginTop: 12, maxHeight: 300, overflow: 'hidden', opacity: 0.9, pointerEvents: 'none', transform: 'scale(0.85)', transformOrigin: 'top left' }}>
          <ErrorBoundary name={`${name} render`}>
            <Comp />
          </ErrorBoundary>
        </div>
      )}
      {loaded && !show && (
        <p style={{ color: '#00ff88', fontSize: 11, marginTop: 6 }}>✅ Loaded without import error</p>
      )}
    </div>
  )
}
