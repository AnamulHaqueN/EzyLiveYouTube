'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/use-auth'
import { api } from '@/lib/api'
import { Video } from 'lucide-react'

export default function LoginPage() {
  const { user, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading && user) {
      router.push('/dashboard')
    }
  }, [user, loading, router])

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-white">
        <p className="text-zinc-400">Loading...</p>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 bg-zinc-950 text-white">
      <div className="flex items-center gap-3">
        <Video className="h-10 w-10 text-red-500" />
        <h1 className="text-4xl font-bold">EzyLive YouTube</h1>
      </div>
      <p className="text-lg text-zinc-400">Stream directly to YouTube Live from your browser</p>
      <a
        href={api.getGoogleAuthUrl()}
        className="rounded-lg bg-red-600 px-8 py-3 text-lg font-semibold text-white transition-colors hover:bg-red-700"
      >
        Sign in with Google
      </a>
    </div>
  )
}
