'use client'

import { useState, useEffect, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/use-auth'
import { useMediaStream } from '@/hooks/use-media-stream'
import { useWebSocket } from '@/hooks/use-websocket'
import { api } from '@/lib/api'
import type { Stream } from '@/lib/types'
import {
  Video,
  ArrowLeft,
  Wifi,
  WifiOff,
  Play,
  Radio,
  Square,
  ExternalLink,
} from 'lucide-react'

export default function StudioPage() {
  const params = useParams()
  const router = useRouter()
  const streamId = Number(params.streamId)
  const { user, loading: authLoading } = useAuth()
  const {
    stream: mediaStream,
    error: mediaError,
    videoRef,
    startCamera,
    stopCamera,
  } = useMediaStream()
  const { connected, streaming, connect, startStreaming, stopStreaming } = useWebSocket()

  const [stream, setStream] = useState<Stream | null>(null)
  const [ytStatus, setYtStatus] = useState<string | null>(null)
  const [isGoingLive, setIsGoingLive] = useState(false)

  useEffect(() => {
    if (!authLoading && !user) router.push('/')
  }, [user, authLoading, router])

  useEffect(() => {
    if (user) {
      api.getStream(streamId).then(setStream).catch(() => router.push('/dashboard'))
    }
  }, [user, streamId, router])

  useEffect(() => {
    startCamera()
    return () => stopCamera()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Poll YouTube stream status when streaming
  useEffect(() => {
    if (!streaming) return
    const interval = setInterval(async () => {
      try {
        const status = await api.getStreamStatus(streamId)
        setYtStatus(status.youtubeStreamStatus)
      } catch {
        /* ignore polling errors */
      }
    }, 3000)
    return () => clearInterval(interval)
  }, [streaming, streamId])

  const handleStartStreaming = useCallback(async () => {
    const token = localStorage.getItem('token')
    if (!token || !mediaStream) return

    const ok = await connect(token, streamId)
    if (ok) {
      startStreaming(mediaStream)
    }
  }, [mediaStream, streamId, connect, startStreaming])

  const handleGoLive = useCallback(async () => {
    setIsGoingLive(true)
    try {
      const updated = await api.goLive(streamId)
      setStream(updated)
    } catch (err) {
      console.error(err)
    } finally {
      setIsGoingLive(false)
    }
  }, [streamId])

  const handleEndStream = useCallback(async () => {
    stopStreaming()
    stopCamera()
    try {
      const updated = await api.endStream(streamId)
      setStream(updated)
    } catch (err) {
      console.error(err)
    }
  }, [streamId, stopStreaming, stopCamera])

  if (authLoading || !stream) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-white">
        <p className="text-zinc-400">Loading studio...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-white p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Video className="h-6 w-6 text-red-500" />
          <div>
            <h1 className="text-xl font-bold">{stream.title}</h1>
            <p className="text-sm text-zinc-400">
              Status:{' '}
              <span
                className={
                  stream.status === 'live'
                    ? 'text-red-400 font-semibold'
                    : stream.status === 'complete'
                      ? 'text-green-400'
                      : 'text-zinc-300'
                }
              >
                {stream.status.toUpperCase()}
              </span>
            </p>
          </div>
        </div>
        <button
          onClick={() => router.push('/dashboard')}
          className="flex items-center gap-1 text-sm text-zinc-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </button>
      </div>

      {/* Video Preview */}
      <div className="flex flex-col items-center gap-6">
        <div className="relative w-full max-w-4xl aspect-video bg-black rounded-lg overflow-hidden border border-zinc-800">
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className="w-full h-full object-cover"
          />
          {/* Live indicator */}
          {stream.status === 'live' && (
            <div className="absolute top-4 left-4 flex items-center gap-2 bg-red-600 px-3 py-1 rounded text-sm font-bold">
              <Radio className="h-4 w-4 animate-pulse" />
              LIVE
            </div>
          )}
          {/* No camera message */}
          {!mediaStream && !mediaError && (
            <div className="absolute inset-0 flex items-center justify-center">
              <p className="text-zinc-500">Starting camera...</p>
            </div>
          )}
        </div>

        {/* Error display */}
        {mediaError && (
          <div className="rounded-lg border border-red-800 bg-red-950 px-4 py-2">
            <p className="text-red-400 text-sm">{mediaError}</p>
          </div>
        )}

        {/* Status bar */}
        <div className="flex gap-6 text-sm">
          <span className="flex items-center gap-1">
            {connected ? (
              <Wifi className="h-4 w-4 text-green-400" />
            ) : (
              <WifiOff className="h-4 w-4 text-zinc-500" />
            )}
            <span className={connected ? 'text-green-400' : 'text-zinc-500'}>
              {connected ? 'Connected' : 'Disconnected'}
            </span>
          </span>
          <span className="text-zinc-500">
            Sending: {streaming ? <span className="text-green-400">Yes</span> : 'No'}
          </span>
          {ytStatus && (
            <span className="text-zinc-500">
              YouTube:{' '}
              <span className={ytStatus === 'active' ? 'text-green-400' : 'text-yellow-400'}>
                {ytStatus}
              </span>
            </span>
          )}
        </div>

        {/* Controls */}
        <div className="flex gap-4">
          {/* Step 1: Start sending data to RTMP via WebSocket */}
          {stream.status === 'ready' && !streaming && (
            <button
              onClick={handleStartStreaming}
              disabled={!mediaStream}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-8 py-3 font-semibold transition-colors hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Play className="h-5 w-5" />
              Start Streaming
            </button>
          )}

          {/* Step 2: Go live (after YouTube receives data) */}
          {streaming && stream.status !== 'live' && stream.status !== 'complete' && (
            <button
              onClick={handleGoLive}
              disabled={isGoingLive || ytStatus !== 'active'}
              className="flex items-center gap-2 rounded-lg bg-red-600 px-8 py-3 font-semibold transition-colors hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Radio className="h-5 w-5" />
              {isGoingLive
                ? 'Going Live...'
                : ytStatus !== 'active'
                  ? 'Waiting for YouTube...'
                  : 'Go Live'}
            </button>
          )}

          {/* Step 3: End stream */}
          {(stream.status === 'live' || streaming) && (
            <button
              onClick={handleEndStream}
              className="flex items-center gap-2 rounded-lg bg-zinc-700 px-8 py-3 font-semibold transition-colors hover:bg-zinc-600"
            >
              <Square className="h-5 w-5" />
              End Stream
            </button>
          )}

          {/* Stream ended */}
          {stream.status === 'complete' && (
            <div className="text-center">
              <p className="text-green-400 mb-3">Stream ended successfully!</p>
              {stream.youtubeVideoUrl && (
                <a
                  href={stream.youtubeVideoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-blue-400 hover:text-blue-300 transition-colors"
                >
                  <ExternalLink className="h-4 w-4" />
                  View on YouTube
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
