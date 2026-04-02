import { useEffect, useRef, useCallback, useState } from 'react'
import { useAuthStore } from '../store/authStore'

type WSMessage = { type: string; data: unknown; timestamp?: string }

interface UseWebSocketOptions {
  onMessage?: (msg: WSMessage) => void
  onConnect?: () => void
  onDisconnect?: () => void
  reconnectDelay?: number
}

export function useWebSocket(path: string, options: UseWebSocketOptions = {}) {
  const ws = useRef<WebSocket | null>(null)
  const reconnectTimer = useRef<ReturnType<typeof setTimeout>>()
  const token = useAuthStore(s => s.token)
  const [connected, setConnected] = useState(false)
  const { onMessage, onConnect, onDisconnect, reconnectDelay = 3000 } = options

  const connect = useCallback(() => {
    if (!token) return
    const wsBase = import.meta.env.VITE_WS_URL || `ws://${window.location.host}`
    const url = `${wsBase}${path}`
    ws.current = new WebSocket(url)

    ws.current.onopen = () => {
      setConnected(true)
      onConnect?.()
    }

    ws.current.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data) as WSMessage
        onMessage?.(msg)
      } catch {}
    }

    ws.current.onclose = () => {
      setConnected(false)
      onDisconnect?.()
      reconnectTimer.current = setTimeout(connect, reconnectDelay)
    }

    ws.current.onerror = () => {
      ws.current?.close()
    }
  }, [token, path, onMessage, onConnect, onDisconnect, reconnectDelay])

  useEffect(() => {
    connect()
    return () => {
      clearTimeout(reconnectTimer.current)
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
