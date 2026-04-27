import { useEffect, useRef, useCallback, useState } from 'react'

type WSMessage = { type: string; data?: unknown; message?: string }

interface Options {
  onMessage?:    (msg: WSMessage) => void
  onConnect?:    () => void
  onDisconnect?: () => void
  reconnectDelay?: number
  maxRetries?:     number
}

export function useWebSocket(path: string, options: Options = {}) {
  const ws           = useRef<WebSocket | null>(null)
  const timer        = useRef<ReturnType<typeof setTimeout>>()
  const retries      = useRef(0)
  const unmounted    = useRef(false)
  const [connected, setConnected] = useState(false)

  const {
    onMessage, onConnect, onDisconnect,
    reconnectDelay = 4000,
    maxRetries     = 8,
  } = options

  const connect = useCallback(() => {
    if (unmounted.current) return
    if (retries.current >= maxRetries) return          // give up silently

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const url = `${protocol}//${window.location.host}${path}`

    try {
      ws.current = new WebSocket(url)
    } catch {
      return
    }

    ws.current.onopen = () => {
      if (unmounted.current) return
      setConnected(true)
      retries.current = 0
      onConnect?.()
    }

    ws.current.onmessage = (e) => {
      try { onMessage?.(JSON.parse(e.data) as WSMessage) } catch { /* ignore */ }
    }

    ws.current.onclose = () => {
      if (unmounted.current) return
      setConnected(false)
      onDisconnect?.()
      retries.current += 1
      // exponential back-off: 4s, 8s, 16s … capped at 30s
      const delay = Math.min(reconnectDelay * 2 ** (retries.current - 1), 30_000)
      timer.current = setTimeout(connect, delay)
    }

    ws.current.onerror = () => {
      // close triggers reconnect; swallow the error event to avoid console noise
      ws.current?.close()
    }
  }, [path, onMessage, onConnect, onDisconnect, reconnectDelay, maxRetries])

  useEffect(() => {
    unmounted.current = false
    // Small delay so the page renders before the first WS attempt
    timer.current = setTimeout(connect, 1500)
    return () => {
      unmounted.current = true
      clearTimeout(timer.current)
      ws.current?.close()
    }
  }, [connect])

  const send = useCallback((data: unknown) => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify(data))
    }
  }, [])

  return { connected, send }
}
