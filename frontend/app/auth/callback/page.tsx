'use client'

import { Suspense, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'

function AuthCallbackContent() {
  const router = useRouter()
  const searchParams = useSearchParams()

  useEffect(() => {
    const token = searchParams.get('token')
    if (token) {
      localStorage.setItem('token', token)
      router.push('/dashboard')
    } else {
      router.push('/')
    }
  }, [searchParams, router])

  return <p className="text-zinc-400">Authenticating...</p>
}

export default function AuthCallbackPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-white">
      <Suspense fallback={<p className="text-zinc-400">Loading...</p>}>
        <AuthCallbackContent />
      </Suspense>
    </div>
  )
}
