import { google, youtube_v3 } from 'googleapis'
import type { OAuth2Client } from 'google-auth-library'

export default class YouTubeService {
  private youtube: youtube_v3.Youtube

  constructor(authClient: OAuth2Client) {
    this.youtube = google.youtube({ version: 'v3', auth: authClient })
  }

  async createBroadcast(title: string, description?: string) {
    const response = await this.youtube.liveBroadcasts.insert({
      part: ['snippet', 'contentDetails', 'status'],
      requestBody: {
        snippet: {
          title,
          description: description || '',
          scheduledStartTime: new Date().toISOString(),
        },
        contentDetails: {
          enableAutoStart: false,
          enableAutoStop: true,
        },
        status: {
          privacyStatus: 'unlisted',
          selfDeclaredMadeForKids: false,
        },
      },
    })
    return response.data
  }

  async createStream(title: string) {
    const response = await this.youtube.liveStreams.insert({
      part: ['snippet', 'cdn', 'contentDetails', 'status'],
      requestBody: {
        snippet: {
          title,
        },
        cdn: {
          frameRate: '30fps',
          ingestionType: 'rtmp',
          resolution: '720p',
        },
      },
    })
    return response.data
  }

  async bindBroadcastToStream(broadcastId: string, streamId: string) {
    const response = await this.youtube.liveBroadcasts.bind({
      id: broadcastId,
      part: ['id', 'snippet', 'contentDetails', 'status'],
      streamId: streamId,
    })
    return response.data
  }

  async getStreamStatus(streamId: string) {
    const response = await this.youtube.liveStreams.list({
      id: [streamId],
      part: ['status'],
    })
    return response.data.items?.[0]?.status?.streamStatus
  }

  async transitionBroadcast(
    broadcastId: string,
    status: 'testing' | 'live' | 'complete'
  ) {
    const response = await this.youtube.liveBroadcasts.transition({
      id: broadcastId,
      broadcastStatus: status,
      part: ['id', 'status'],
    })
    return response.data
  }
}
