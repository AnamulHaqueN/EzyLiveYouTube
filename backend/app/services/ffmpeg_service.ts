import { spawn, type ChildProcess } from 'node:child_process'
import logger from '@adonisjs/core/services/logger'

class FfmpegService {
  private processes: Map<number, ChildProcess> = new Map()

  start(streamId: number, rtmpUrl: string, streamKey: string): ChildProcess {
    if (this.processes.has(streamId)) {
      this.stop(streamId)
    }

    const rtmpFullUrl = `${rtmpUrl}/${streamKey}`

    const ffmpeg = spawn('ffmpeg', [
      '-i',
      'pipe:0',
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-tune',
      'zerolatency',
      '-g',
      '60',
      '-c:a',
      'aac',
      '-ar',
      '44100',
      '-b:a',
      '128k',
      '-f',
      'flv',
      '-flvflags',
      'no_duration_filesize',
      rtmpFullUrl,
    ], {
      stdio: ['pipe', 'pipe', 'pipe'],
    })

    ffmpeg.stdout?.on('data', (data: Buffer) => {
      logger.debug(`FFmpeg stdout [stream ${streamId}]: ${data.toString()}`)
    })

    ffmpeg.stderr?.on('data', (data: Buffer) => {
      logger.debug(`FFmpeg [stream ${streamId}]: ${data.toString()}`)
    })

    ffmpeg.on('close', (code) => {
      logger.info(`FFmpeg exited [stream ${streamId}] code ${code}`)
      this.processes.delete(streamId)
    })

    ffmpeg.on('error', (err) => {
      logger.error(`FFmpeg error [stream ${streamId}]: ${err.message}`)
      this.processes.delete(streamId)
    })

    this.processes.set(streamId, ffmpeg)
    logger.info(`FFmpeg started [stream ${streamId}] -> ${rtmpFullUrl}`)
    return ffmpeg
  }

  write(streamId: number, chunk: Buffer): boolean {
    const ffmpeg = this.processes.get(streamId)
    if (!ffmpeg || !ffmpeg.stdin || ffmpeg.stdin.destroyed) {
      return false
    }
    return ffmpeg.stdin.write(chunk)
  }

  stop(streamId: number) {
    const ffmpeg = this.processes.get(streamId)
    if (ffmpeg) {
      if (ffmpeg.stdin && !ffmpeg.stdin.destroyed) {
        ffmpeg.stdin.end()
      }
      setTimeout(() => {
        if (!ffmpeg.killed) {
          ffmpeg.kill('SIGKILL')
        }
      }, 5000)
      this.processes.delete(streamId)
      logger.info(`FFmpeg stopped [stream ${streamId}]`)
    }
  }

  isRunning(streamId: number): boolean {
    return this.processes.has(streamId)
  }
}

export default new FfmpegService()
