import router from '@adonisjs/core/services/router'
import { middleware } from '#start/kernel'

const AuthController = () => import('#controllers/auth_controller')
const StreamsController = () => import('#controllers/streams_controller')

router.get('/', async () => {
  return { status: 'ok', service: 'EzyLiveYouTube API' }
})

// Auth routes (no middleware)
router
  .group(() => {
    router.get('/google', [AuthController, 'redirect'])
    router.get('/google/callback', [AuthController, 'callback'])
  })
  .prefix('/api/auth')

// Protected routes (require JWT)
router
  .group(() => {
    router.get('/auth/me', [AuthController, 'me'])

    router.get('/streams', [StreamsController, 'index'])
    router.post('/streams', [StreamsController, 'store'])
    router.get('/streams/:id', [StreamsController, 'show'])
    router.get('/streams/:id/status', [StreamsController, 'status'])
    router.post('/streams/:id/go-live', [StreamsController, 'goLive'])
    router.post('/streams/:id/end', [StreamsController, 'end'])
  })
  .prefix('/api')
  .use(middleware.auth())
