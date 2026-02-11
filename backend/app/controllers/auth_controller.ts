import type { HttpContext } from '@adonisjs/core/http'
import { DateTime } from 'luxon'
import jwt from 'jsonwebtoken'
import env from '#start/env'
import User from '#models/user'
import GoogleAuthService from '#services/google_auth_service'

export default class AuthController {
  async redirect({ response }: HttpContext) {
    const googleAuth = new GoogleAuthService()
    const url = googleAuth.getAuthUrl()
    console.log('here is my URL: ', url)
    return response.redirect(url)
  }

  async callback({ request, response }: HttpContext) {
    const code = request.input('code')
    // console.log('my code:', code)
    if (!code) {
      return response.badRequest({ error: 'Missing authorization code' })
    }

    const googleAuth = new GoogleAuthService()

    const tokens = await googleAuth.getTokens(code)
    if (!tokens.access_token) {
      return response.badRequest({ error: 'Failed to obtain access token' })
    }
    //console.log('access tokens', tokens)
    console.log('token: ', tokens.access_token)

    const profile = await googleAuth.getUserProfile(tokens.access_token)
    if (!profile.id || !profile.email) {
      return response.badRequest({ error: 'Failed to get user profile' })
    }

    const user = await User.updateOrCreate(
      { googleId: profile.id },
      {
        email: profile.email,
        name: profile.name || profile.email,
        avatarUrl: profile.picture || null,
        googleAccessToken: tokens.access_token,
        googleRefreshToken: tokens.refresh_token || null,
        googleTokenExpiry: tokens.expiry_date ? DateTime.fromMillis(tokens.expiry_date) : null,
      }
    )

    const jwtToken = jwt.sign({ userId: user.id }, env.get('JWT_SECRET'), { expiresIn: '7d' })
    console.log('my jwt', jwtToken)
    response.cookie('jwt', jwtToken, {
      httpOnly: true,
      secure: env.get('NODE_ENV') === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    })
    const frontendUrl = env.get('FRONTEND_URL')
    return response.redirect(`${frontendUrl}/auth/callback?token=${jwtToken}`)
  }

  async me({ response, user }: HttpContext) {
    return response.ok({
      id: user.id,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
    })
  }
}
