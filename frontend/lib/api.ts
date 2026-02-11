import type { User, Stream, StreamStatus } from './types'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3333'

function getToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem('token')
}

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.error || `API error: ${response.status}`)
  }

  return response.json()
}

export const api = {
  getMe: () => apiFetch<User>('/api/auth/me'),
  getStreams: () => apiFetch<Stream[]>('/api/streams'),
  createStream: (title: string, description?: string) =>
    apiFetch<Stream>('/api/streams', {
      method: 'POST',
      body: JSON.stringify({ title, description }),
    }),
  getStream: (id: number) => apiFetch<Stream>(`/api/streams/${id}`),
  getStreamStatus: (id: number) => apiFetch<StreamStatus>(`/api/streams/${id}/status`),
  goLive: (id: number) => apiFetch<Stream>(`/api/streams/${id}/go-live`, { method: 'POST' }),
  endStream: (id: number) => apiFetch<Stream>(`/api/streams/${id}/end`, { method: 'POST' }),
  getGoogleAuthUrl: () => `${API_BASE}/api/auth/google`,
}
