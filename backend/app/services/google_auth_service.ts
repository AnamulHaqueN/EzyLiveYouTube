import { google } from 'googleapis'
import env from '#start/env'

export default class GoogleAuthService {
  createOAuth2Client() {
    return new google.auth.OAuth2(
      env.get('GOOGLE_CLIENT_ID'),
      env.get('GOOGLE_CLIENT_SECRET'),
      env.get('GOOGLE_REDIRECT_URI')
    )
  }

  getAuthUrl() {
    const client = this.createOAuth2Client()
    return client.generateAuthUrl({
      access_type: 'offline',
      prompt: 'consent',
      scope: [
        'https://www.googleapis.com/auth/userinfo.email',
        'https://www.googleapis.com/auth/userinfo.profile',
        'https://www.googleapis.com/auth/youtube',
        'https://www.googleapis.com/auth/youtube.force-ssl',
      ],
    })
  }

  async getTokens(code: string) {
    const client = this.createOAuth2Client()
    const { tokens } = await client.getToken(code)
    return tokens
  }

  async getUserProfile(accessToken: string) {
    const client = this.createOAuth2Client()
    client.setCredentials({ access_token: accessToken })
    const oauth2 = google.oauth2({ version: 'v2', auth: client })
    const { data } = await oauth2.userinfo.get()
    return data
  }

  createAuthenticatedClient(accessToken: string, refreshToken?: string | null) {
    const client = this.createOAuth2Client()
    client.setCredentials({
      access_token: accessToken,
      refresh_token: refreshToken || undefined,
    })
    return client
  }
}
