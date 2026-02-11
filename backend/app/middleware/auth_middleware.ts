import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import jwt from 'jsonwebtoken'
import env from '#start/env'
import User from '#models/user'

declare module '@adonisjs/core/http' {
  interface HttpContext {
    user: User
  }
}

export default class AuthMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    const token =
      ctx.request.cookie('jwt') || ctx.request.header('authorization')?.replace('Bearer ', '')

    if (!token) {
      return ctx.response.unauthorized({ error: 'Missing or invalid token' })
    }

    try {
      const payload = jwt.verify(token, env.get('JWT_SECRET')) as { userId: number }
      const user = await User.find(payload.userId)
      if (!user) {
        return ctx.response.unauthorized({ error: 'User not found' })
      }

      ctx.user = user
      return next()
    } catch {
      return ctx.response.unauthorized({ error: 'Invalid or expired token' })
    }
  }
}
