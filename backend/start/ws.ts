import app from '@adonisjs/core/services/app'
import websocketService from '#services/websocket_service'

app.ready(async () => {
  const server = await import('@adonisjs/core/services/server')
  const httpServer = server.default.getNodeServer()

  if (httpServer) {
    websocketService.boot(httpServer)
  }
})
