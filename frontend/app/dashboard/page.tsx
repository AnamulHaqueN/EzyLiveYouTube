'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/use-auth'
import { api } from '@/lib/api'
import type { Stream } from '@/lib/types'
import { Video, Plus, ExternalLink, Radio, LogOut } from 'lucide-react'

export default function DashboardPage() {
  const { user, loading, logout } = useAuth()
  const router = useRouter()
  const [streams, setStreams] = useState<Stream[]>([])
  const [title, setTitle] = useState('')
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!loading && !user) router.push('/')
  }, [user, loading, router])

  useEffect(() => {
    if (user) {
      api.getStreams().then(setStreams).catch(console.error)
    }
  }, [user])

  const handleCreateStream = async () => {
    if (!title.trim()) return
    setCreating(true)
    setError(null)
    try {
      const stream = await api.createStream(title)
      router.push(`/studio/${stream.id}`)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to create stream'
      setError(message)
    } finally {
      setCreating(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-white">
        <p className="text-zinc-400">Loading...</p>
      </div>
    )
  }

  const statusColor: Record<string, string> = {
    created: 'text-zinc-400',
    ready: 'text-blue-400',
    testing: 'text-yellow-400',
    live: 'text-red-400',
    complete: 'text-green-400',
    error: 'text-red-600',
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-white p-8">
      {/* Navbar */}
      <nav className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <Video className="h-6 w-6 text-red-500" />
          <h1 className="text-2xl font-bold">EzyLive YouTube</h1>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-zinc-400">{user?.name}</span>
          <button
            onClick={logout}
            className="flex items-center gap-1 text-sm text-zinc-500 hover:text-white transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </nav>

      {/* Create Stream */}
      <div className="mb-8 p-6 border border-zinc-800 rounded-lg bg-zinc-900">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Plus className="h-5 w-5" />
          Create New Stream
        </h2>
        <div className="flex gap-4">
          <input
            type="text"
            placeholder="Stream title..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreateStream()}
            className="flex-1 rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-white placeholder-zinc-500 focus:border-red-500 focus:outline-none"
          />
          <button
            onClick={handleCreateStream}
            disabled={creating || !title.trim()}
            className="rounded-lg bg-red-600 px-6 py-2 font-semibold transition-colors hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {creating ? 'Creating...' : 'Create & Open Studio'}
          </button>
        </div>
        {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
      </div>

      {/* Stream List */}
      <h2 className="text-xl font-semibold mb-4">Your Streams</h2>
      <div className="space-y-3">
        {streams.map((stream) => (
          <div
            key={stream.id}
            className="flex items-center justify-between p-4 border border-zinc-800 rounded-lg bg-zinc-900"
          >
            <div>
              <h3 className="font-medium">{stream.title}</h3>
              <p className="text-sm text-zinc-500">
                <span className={statusColor[stream.status] || 'text-zinc-400'}>
                  {stream.status.toUpperCase()}
                </span>
                {' | '}
                {new Date(stream.createdAt).toLocaleDateString()}
              </p>
            </div>
            <div className="flex gap-3">
              {stream.youtubeVideoUrl && (
                <a
                  href={stream.youtubeVideoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-sm text-blue-400 hover:text-blue-300 transition-colors"
                >
                  <ExternalLink className="h-4 w-4" />
                  YouTube
                </a>
              )}
              {['ready', 'testing', 'live'].includes(stream.status) && (
                <button
                  onClick={() => router.push(`/studio/${stream.id}`)}
                  className="flex items-center gap-1 rounded bg-red-600 px-4 py-1 text-sm font-medium hover:bg-red-700 transition-colors"
                >
                  <Radio className="h-4 w-4" />
                  Open Studio
                </button>
              )}
            </div>
          </div>
        ))}
        {streams.length === 0 && (
          <p className="text-zinc-500 text-center py-8">No streams yet. Create one above!</p>
        )}
      </div>
    </div>
  )
}
