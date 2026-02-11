export interface User {
  id: number
  email: string
  name: string
  avatarUrl: string | null
}

export interface Stream {
  id: number
  userId: number
  title: string
  description: string | null
  youtubeBroadcastId: string | null
  youtubeStreamId: string | null
  rtmpUrl: string | null
  streamKey: string | null
  status: 'created' | 'ready' | 'testing' | 'live' | 'complete' | 'error'
  youtubeVideoUrl: string | null
  startedAt: string | null
  endedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface StreamStatus {
  localStatus: string
  youtubeStreamStatus: string | null
  ffmpegRunning: boolean
}
