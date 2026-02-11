'use client'

import { useState, useRef, useCallback } from 'react'

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:3333/ws'

export function useWebSocket() {
  const [connected, setConnected] = useState(false)
  const [streaming, setStreaming] = useState(false)
  const wsRef = useRef<WebSocket | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)

  const connect = useCallback(
    async (token: string, streamId: number): Promise<boolean> => {
      return new Promise((resolve) => {
        const ws = new WebSocket(WS_URL)
        wsRef.current = ws

        ws.onopen = () => {
          ws.send(JSON.stringify({ type: 'auth', token, streamId }))
        }

        ws.onmessage = (event) => {
          const data = JSON.parse(event.data)
          if (data.type === 'authenticated') {
            setConnected(true)
            resolve(true)
          }
        }

        ws.onerror = () => {
          resolve(false)
        }

        ws.onclose = () => {
          setConnected(false)
          setStreaming(false)
        }
      })
    },
    []
  )

  const startStreaming = useCallback((mediaStream: MediaStream) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      return
    }

    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
      ? 'video/webm;codecs=vp8,opus'
      : 'video/webm'

    const recorder = new MediaRecorder(mediaStream, {
      mimeType,
      videoBitsPerSecond: 2500000,
    })

    recorder.ondataavailable = (event) => {
      if (event.data.size > 0 && wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(event.data)
      }
    }

    recorder.start(1000)
    recorderRef.current = recorder
    setStreaming(true)
  }, [])

  const stopStreaming = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop()
      recorderRef.current = null
    }

    if (wsRef.current) {
      wsRef.current.send(JSON.stringify({ type: 'stop' }))
      wsRef.current.close()
      wsRef.current = null
    }

    setStreaming(false)
    setConnected(false)
  }, [])

  return { connected, streaming, connect, startStreaming, stopStreaming }
}
