import type { HttpContext } from '@adonisjs/core/http'
import { DateTime } from 'luxon'
import Stream from '#models/stream'
import GoogleAuthService from '#services/google_auth_service'
import YouTubeService from '#services/youtube_service'
import ffmpegService from '#services/ffmpeg_service'

export default class StreamsController {
  async index({ response, user }: HttpContext) {
    const streams = await Stream.query().where('userId', user.id).orderBy('created_at', 'desc')
    return response.ok(streams)
  }

  async store({ request, response, user }: HttpContext) {
    const { title, description } = request.only(['title', 'description'])

    const stream = await Stream.create({
      userId: user.id,
      title: title || 'My Live Stream',
      description: description || '',
      status: 'created',
    })

    try {
      const googleAuth = new GoogleAuthService()
      const authClient = googleAuth.createAuthenticatedClient(
        user.googleAccessToken,
        user.googleRefreshToken
      )
      const youtubeService = new YouTubeService(authClient)

      const broadcast = await youtubeService.createBroadcast(
        stream.title,
        stream.description || undefined
      )

      const ytStream = await youtubeService.createStream(stream.title)

      await youtubeService.bindBroadcastToStream(broadcast.id!, ytStream.id!)

      const ingestionInfo = ytStream.cdn?.ingestionInfo
      const rtmpUrl = ingestionInfo?.ingestionAddress || ''
      const streamKey = ingestionInfo?.streamName || ''

      stream.merge({
        youtubeBroadcastId: broadcast.id!,
        youtubeStreamId: ytStream.id!,
        rtmpUrl,
        streamKey,
        status: 'ready',
        youtubeVideoUrl: `https://www.youtube.com/watch?v=${broadcast.id}`,
      })
      await stream.save()

      return response.created(stream)
    } catch (error: any) {
      stream.merge({ status: 'error' })
      await stream.save()
      return response.internalServerError({
        error: 'Failed to create YouTube stream',
        details: error.message,
      })
    }
  }

  async show({ params, response, user }: HttpContext) {
    const stream = await Stream.query()
      .where('id', params.id)
      .where('userId', user.id)
      .firstOrFail()
    return response.ok(stream)
  }

  async goLive({ params, response, user }: HttpContext) {
    const stream = await Stream.query()
      .where('id', params.id)
      .where('userId', user.id)
      .firstOrFail()

    if (!stream.youtubeBroadcastId || !stream.youtubeStreamId) {
      return response.badRequest({ error: 'Stream not properly set up' })
    }

    try {
      const googleAuth = new GoogleAuthService()
      const authClient = googleAuth.createAuthenticatedClient(
        user.googleAccessToken,
        user.googleRefreshToken
      )
      const youtubeService = new YouTubeService(authClient)

      const streamStatus = await youtubeService.getStreamStatus(stream.youtubeStreamId)

      if (streamStatus !== 'active') {
        return response.badRequest({
          error: 'YouTube is not receiving stream data yet. Please wait a moment.',
          currentStatus: streamStatus,
        })
      }

      if (stream.status === 'ready') {
        await youtubeService.transitionBroadcast(stream.youtubeBroadcastId, 'testing')
        stream.merge({ status: 'testing' })
        await stream.save()
        await new Promise((resolve) => setTimeout(resolve, 5000))
      }

      await youtubeService.transitionBroadcast(stream.youtubeBroadcastId, 'live')

      stream.merge({
        status: 'live',
        startedAt: DateTime.now(),
      })
      await stream.save()

      return response.ok(stream)
    } catch (error: any) {
      return response.internalServerError({
        error: 'Failed to go live',
        details: error.message,
      })
    }
  }

  async end({ params, response, user }: HttpContext) {
    const stream = await Stream.query()
      .where('id', params.id)
      .where('userId', user.id)
      .firstOrFail()

    try {
      ffmpegService.stop(stream.id)

      if (stream.youtubeBroadcastId) {
        const googleAuth = new GoogleAuthService()
        const authClient = googleAuth.createAuthenticatedClient(
          user.googleAccessToken,
          user.googleRefreshToken
        )
        const youtubeService = new YouTubeService(authClient)
        await youtubeService.transitionBroadcast(stream.youtubeBroadcastId, 'complete')
      }

      stream.merge({
        status: 'complete',
        endedAt: DateTime.now(),
      })
      await stream.save()

      return response.ok(stream)
    } catch (error: any) {
      stream.merge({ status: 'complete', endedAt: DateTime.now() })
      await stream.save()
      return response.ok({
        ...stream.toJSON(),
        warning: 'Stream ended locally but YouTube transition may have failed',
      })
    }
  }

  async status({ params, response, user }: HttpContext) {
    const stream = await Stream.query()
      .where('id', params.id)
      .where('userId', user.id)
      .firstOrFail()

    if (!stream.youtubeStreamId) {
      return response.ok({
        localStatus: stream.status,
        youtubeStreamStatus: null,
        ffmpegRunning: false,
      })
    }

    try {
      const googleAuth = new GoogleAuthService()
      const authClient = googleAuth.createAuthenticatedClient(
        user.googleAccessToken,
        user.googleRefreshToken
      )
      const youtubeService = new YouTubeService(authClient)
      const ytStatus = await youtubeService.getStreamStatus(stream.youtubeStreamId)

      return response.ok({
        localStatus: stream.status,
        youtubeStreamStatus: ytStatus,
        ffmpegRunning: ffmpegService.isRunning(stream.id),
      })
    } catch {
      return response.ok({
        localStatus: stream.status,
        youtubeStreamStatus: 'unknown',
        ffmpegRunning: ffmpegService.isRunning(stream.id),
      })
    }
  }
}
