import { WebSocketServer, WebSocket } from 'ws'
import type { Server as HttpServer } from 'node:http'
import jwt from 'jsonwebtoken'
import env from '#start/env'
import logger from '@adonisjs/core/services/logger'
import ffmpegService from '#services/ffmpeg_service'
import Stream from '#models/stream'

class WebSocketService {
  private wss: WebSocketServer | null = null

  boot(httpServer: HttpServer) {
    this.wss = new WebSocketServer({
      server: httpServer,
      path: '/ws',
    })

    this.wss.on('connection', (ws) => {
      this.handleConnection(ws)
    })

    logger.info('WebSocket server initialized on path /ws')
  }

  private async handleConnection(ws: WebSocket) {
    let authenticated = false
    let streamId: number | null = null

    const authTimeout = setTimeout(() => {
      if (!authenticated) {
        ws.close(4001, 'Authentication timeout')
      }
    }, 30000)

    ws.on('message', async (data, isBinary) => {
      try {
        if (!authenticated) {
          const message = JSON.parse(data.toString())
          if (message.type === 'auth') {
            const payload = jwt.verify(message.token, env.get('JWT_SECRET')) as {
              userId: number
            }
            const userId = payload.userId
            streamId = message.streamId

            const stream = await Stream.query()
              .where('id', streamId!)
              .where('user_id', userId)
              .whereIn('status', ['ready', 'testing', 'live'])
              .first()

            if (!stream) {
              ws.close(4003, 'Stream not found or not ready')
              return
            }

            authenticated = true
            clearTimeout(authTimeout)

            if (!ffmpegService.isRunning(streamId!)) {
              ffmpegService.start(streamId!, stream.rtmpUrl!, stream.streamKey!)
            }

            ws.send(JSON.stringify({ type: 'authenticated', streamId }))
            logger.info(`WebSocket authenticated: user ${userId}, stream ${streamId}`)
          }
          return
        }

        if (isBinary) {
          const buffer = Buffer.isBuffer(data) ? data : Buffer.from(data as ArrayBuffer)
          ffmpegService.write(streamId!, buffer)
        } else {
          const message = JSON.parse(data.toString())
          if (message.type === 'stop') {
            ffmpegService.stop(streamId!)
            ws.send(JSON.stringify({ type: 'stopped' }))
          }
        }
      } catch (error: any) {
        logger.error(`WebSocket error: ${error.message}`)
        ws.close(4000, 'Error processing message')
      }
    })

    ws.on('close', () => {
      clearTimeout(authTimeout)
      if (streamId && ffmpegService.isRunning(streamId)) {
        ffmpegService.stop(streamId)
      }
    })

    ws.on('error', (err) => {
      logger.error(`WebSocket error: ${err.message}`)
    })
  }
}

export default new WebSocketService()
